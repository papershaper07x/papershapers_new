import asyncio
import unittest
from contextlib import suppress
from unittest.mock import patch
from backend.app import study_jobs


class WorkerResourceTests(unittest.IsolatedAsyncioTestCase):
    async def test_thread_enqueue_signal_wakes_an_idle_worker(self):
        called=0
        resumed=asyncio.Event()
        async def next_job(*args):
            nonlocal called
            called+=1
            if called>=2: resumed.set()
            return False
        with patch.object(study_jobs,'run_next',next_job):
            task=asyncio.create_task(study_jobs.worker(None,None))
            try:
                await asyncio.sleep(0)
                self.assertEqual(called,1)
                await asyncio.sleep(.1)
                self.assertEqual(called,1)
                await asyncio.to_thread(study_jobs.wake_worker)
                await asyncio.wait_for(resumed.wait(),1)
                self.assertEqual(called,2)
            finally:
                task.cancel()
                with suppress(asyncio.CancelledError): await task
        self.assertIsNone(study_jobs._worker_event)

    async def test_notification_during_drain_is_not_lost(self):
        started = asyncio.Event()
        release = asyncio.Event()
        resumed = asyncio.Event()
        calls = 0

        async def next_job(*args):
            nonlocal calls
            calls += 1
            if calls == 1:
                started.set()
                await release.wait()
            else:
                resumed.set()
            return False

        with patch.object(study_jobs, 'run_next', next_job):
            task = asyncio.create_task(study_jobs.worker(None, None))
            try:
                await started.wait()
                await asyncio.to_thread(study_jobs.wake_worker)
                release.set()
                await asyncio.wait_for(resumed.wait(), 1)
            finally:
                task.cancel()
                with suppress(asyncio.CancelledError):
                    await task
