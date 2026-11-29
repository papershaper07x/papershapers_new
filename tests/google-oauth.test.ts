import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { GET as callback } from "../app/api/auth/google/callback/route";
import { GET as start } from "../app/api/auth/google/start/route";
import { GOOGLE_OAUTH_STATE_COOKIE } from "../lib/google-oauth";
import { SESSION_COOKIE } from "../lib/auth";

test("Google callback recovers from database errors and signs in after repair", async (t) => {
  const db = await PGlite.create();
  const socket = new PGLiteSocketServer({ db, host: "127.0.0.1", port: 0 });
  t.after(async () => {
    await socket.stop();
    await db.close();
  });
  await db.exec(await readFile(new URL("../database/migrations/0001_initial.sql", import.meta.url), "utf8"));
  await socket.start();
  const settings = {
    DATABASE_URL: `postgresql://postgres:postgres@${socket.getServerConn()}/postgres`,
    GOOGLE_CLIENT_ID: "synthetic-client",
    GOOGLE_CLIENT_SECRET: "synthetic-secret",
  };
  const previous = Object.fromEntries(Object.keys(settings).map((key) => [key, process.env[key]]));
  Object.assign(process.env, settings);
  t.after(() => {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });

  const exchange = t.mock.method(globalThis, "fetch", async (url: Parameters<typeof fetch>[0]) => {
    if (url === "https://oauth2.googleapis.com/token") return Response.json({ access_token: "synthetic-access-token" });
    assert.equal(url, "https://openidconnect.googleapis.com/v1/userinfo");
    return Response.json({ sub: "fixture-subject", email: "learner@example.test", email_verified: true, name: "Test Learner" });
  });
  const log = t.mock.method(console, "error", (...messages: unknown[]) => {
    assert.equal(messages.length, 1);
  });

  const origin = "https://study.papershapers.in";
  const destination = "/papershapers/tests/new";
  async function requestForCallback(includeCookie = true) {
    const response = await start(new Request(`${origin}/api/auth/google/start?next=${encodeURIComponent(destination)}`));
    const state = new URL(response.headers.get("location")!).searchParams.get("state")!;
    const url = new URL("/api/auth/google/callback", origin);
    url.searchParams.set("state", state);
    url.searchParams.set("code", "synthetic-single-use-code");
    const cookie = response.headers.getSetCookie()[0].split(";")[0];
    return new Request(url, { headers: includeCookie ? { Cookie: cookie } : {} });
  }
  const cancelled = await callback(await requestForCallback(false));
  assert.equal(new URL(cancelled.headers.get("location")!).searchParams.get("google"), "cancelled");
  assert.equal(exchange.mock.callCount(), 0);

  async function checkFailure(stage: string) {
    const response = await callback(await requestForCallback());
    const fallback = new URL(response.headers.get("location")!);
    const reference = response.headers.get("x-request-id");
    assert.equal(response.status, 302);
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.equal(fallback.pathname, "/auth");
    assert.equal(fallback.searchParams.get("google"), "unavailable");
    assert.equal(fallback.searchParams.get("next"), destination);
    assert.ok(reference);
    assert.equal(fallback.searchParams.get("ref"), reference);
    assert.match(response.headers.getSetCookie()[0], new RegExp(`^${GOOGLE_OAUTH_STATE_COOKIE}=;`));
    assert.equal(response.headers.getSetCookie().length, 1);
    assert.deepEqual(JSON.parse(log.mock.calls.at(-1)!.arguments[0] as string), {
      event: "auth.google-callback.failed", requestId: reference, stage, code: "42P01",
    });
  }

  await db.exec("ALTER TABLE auth_identities RENAME TO offline_identities");
  await checkFailure("identity-lookup");
  await db.exec("ALTER TABLE offline_identities RENAME TO auth_identities");

  const signedIn = await callback(await requestForCallback());
  assert.equal(signedIn.headers.get("location"), origin + destination);
  assert.ok(signedIn.headers.getSetCookie().some((cookie) => cookie.startsWith(SESSION_COOKIE + "=")));
  assert.equal((await db.query("SELECT id FROM auth_identities")).rows.length, 1);
  assert.equal((await db.query("SELECT id FROM sessions")).rows.length, 1);

  await db.exec("ALTER TABLE sessions RENAME TO offline_sessions");
  await checkFailure("session-create");
  await db.exec("ALTER TABLE offline_sessions RENAME TO sessions");
  assert.equal((await callback(await requestForCallback())).headers.get("location"), origin + destination);
  assert.equal((await db.query("SELECT id FROM auth_identities")).rows.length, 1);
  assert.equal((await db.query("SELECT id FROM sessions")).rows.length, 2);
});
