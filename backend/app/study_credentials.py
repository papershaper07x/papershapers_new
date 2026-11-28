"""Write-only Gemini credentials for the optional Study practice pilot."""
import base64
import json
import os
import uuid

from cryptography.exceptions import InvalidTag
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

from .config import Settings
from .database import Database


class PersonalGeminiError(RuntimeError):
    pass


def credential_ciphers(settings: Settings) -> list[AESGCM]:
    try:
        keys = [base64.b64decode(value, validate=True) for value in settings.study_credential_keys]
        if not keys or any(len(key) != 32 for key in keys):
            raise ValueError
        return [AESGCM(key) for key in keys]
    except ValueError:
        raise PersonalGeminiError("Personal Gemini key storage is unavailable.") from None


def _binding(user_id: str, version: str) -> bytes:
    return json.dumps(["study-gemini-v1", user_id, version]).encode()


def _seal(cipher: AESGCM, key: bytes, binding: bytes) -> str:
    nonce = os.urandom(12)
    return base64.b64encode(nonce + cipher.encrypt(nonce, key, binding)).decode("ascii")


def save_credential(database: Database, settings: Settings, user_id: str, api_key: str) -> None:
    cipher = credential_ciphers(settings)[0]
    version = uuid.uuid4().hex
    sealed = _seal(cipher, api_key.encode("ascii"), _binding(user_id, version))
    with database.connect() as db:
        db.execute("""INSERT INTO study_gemini_credentials (user_id, version, ciphertext) VALUES (?, ?, ?)
            ON CONFLICT (user_id) DO UPDATE SET version = excluded.version, ciphertext = excluded.ciphertext""", (user_id, version, sealed))


def remove_credential(database: Database, user_id: str) -> None:
    with database.connect() as db:
        db.execute("DELETE FROM study_gemini_credentials WHERE user_id = ?", (user_id,))


def credential_version(database: Database, user_id: str) -> str | None:
    with database.connect() as db:
        row = db.execute("SELECT version FROM study_gemini_credentials WHERE user_id = ?", (user_id,)).fetchone()
    return row["version"] if row else None


def load_credential(database: Database, settings: Settings, user_id: str, version: str) -> str:
    if not settings.study_personal_gemini_enabled:
        raise PersonalGeminiError("Personal Gemini generation is paused.")
    with database.connect() as db:
        row = db.execute("SELECT ciphertext FROM study_gemini_credentials WHERE user_id = ? AND version = ?", (user_id, version)).fetchone()
    if not row:
        raise PersonalGeminiError("Your saved Gemini key was removed or replaced. Start a new paper to use the current key.")
    try:
        sealed = base64.b64decode(row["ciphertext"], validate=True)
        ciphers = credential_ciphers(settings)
        binding = _binding(user_id, version)
        for index, cipher in enumerate(ciphers):
            try:
                plaintext = cipher.decrypt(sealed[:12], sealed[12:], binding)
            except InvalidTag:
                continue
            key = plaintext.decode("ascii")
            if index:
                with database.connect() as db:
                    changed = db.execute("UPDATE study_gemini_credentials SET ciphertext = ? WHERE user_id = ? AND version = ? AND ciphertext = ?",
                        (_seal(ciphers[0], plaintext, binding), user_id, version, row["ciphertext"])).rowcount
                if not changed and credential_version(database, user_id) != version:
                    raise PersonalGeminiError("Your saved Gemini key was removed or replaced. Start a new paper to use the current key.")
            return key
    except ValueError:
        pass
    raise PersonalGeminiError("Your saved Gemini key could not be opened. Replace it and start a new paper.")
