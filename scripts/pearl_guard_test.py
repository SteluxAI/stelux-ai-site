"""Local simulations only. Never invoke NVIDIA, Docker, SSH or systemd."""
import contextlib
import datetime
import types,os,threading,socket,time
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import Mock, patch

src = Path(__file__).resolve().parents[1] / "public/ai-rental/pearl_guard.py.txt"
g = types.ModuleType("guard")
g.__file__ = str(src)
exec(compile(src.read_bytes(), str(src), "exec"), g.__dict__)
A, B = ("GPU-" + i * 8 + ("-" + i * 4) * 3 + "-" + i * 12 for i in "12")
JOB = ("e" * 64, 20)
POD = "-".join("0" * n for n in (8, 4, 4, 4, 12))
MANAGER = "|".join(("a" * 64, "/executor-executor-1", "running",
                    "daturaai/compute-subnet-executor@sha256:" + "0" * 64,
                    g.EXECUTOR_ID, "10", "runc", "", '[{"Count":-1}]'))


def filler(ids=(A, B)):
    return "|".join((JOB[0], "/filler_" + POD, "running", g.IMAGE, g.IMAGE_ID,
                     "20", "sysbox-runc", POD, json.dumps([{"DeviceIDs": ids, "Count": 0}])))


def lines(idx=0, model="RTX 3090", speeds=(110, 109), rejected=0, accepted=11):
    stamps = ("2025-01-01T00:00:00.500000123Z", "2025-01-01T00:00:30.123Z")
    return [f"{ts} {idx}  {model}  {speed} TH/s  {n} / {r}  62°C  73%  145W"
            for ts, speed, n, r in zip(stamps, speeds, (10, accepted), (0, rejected))]


T = datetime.datetime(2025, 1, 1, 0, 0, 45, tzinfo=datetime.timezone.utc).timestamp()


class Safety(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.base = Path(tmp.name)
        self.cards = []
        for uid in (A, B):
            d = object.__new__(g.Card)
            d.model, d.uid, d.h = "RTX 3090", uid, 123
            d.marker = self.base / (uid + ".armed")
            d.api = Mock()
            for name in ("SetGpu", "SetMemory", "ResetGpu", "ResetMemory"):
                getattr(d.api, "nvmlDevice" + name + "LockedClocks").return_value = 0
            self.cards.append(d)
        self.d = self.cards[0]

    def test_default_read_only(self):
        with patch.object(g, "preflight") as check, patch.object(g, "start") as start:
            g.main("check")
            check.assert_called_once()
            start.assert_not_called()

    def test_per_gpu(self):
        self.assertEqual(set(g.allocation([MANAGER, filler()], {A,B})),{A,B})
        self.assertEqual(set(g.allocation([MANAGER, filler([B])], {A,B})),{B})
        for st in ("created","running","paused","restarting","removing"):
            pod = filler([B]).replace("/filler_", "/pod_").replace("running",st)
            self.assertEqual(set(g.allocation([MANAGER,filler([A]),pod], {A,B})),{A})
            self.assertFalse(g.allocation([MANAGER,filler(),pod], {A,B}))
            self.assertFalse(g.allocation([MANAGER,pod], {A,B}))

    def test_unknown_job(self):
        for items in ([filler()], [MANAGER, filler(), filler()],
                      [MANAGER, filler([A, A])],
                      [MANAGER, filler(["0", "1"])],
                      [MANAGER, filler().replace(g.IMAGE_ID, "wrong")],
                      [MANAGER, filler().replace(g.IMAGE, "unknown")],
                      [MANAGER.replace(g.EXECUTOR_ID, "unknown"), filler()],
                      [MANAGER, filler().replace("running", "paused")],
                      [MANAGER, filler().replace("sysbox-runc", "runc")],
                      [MANAGER, filler(), filler([]).replace("/filler_", "/pod_")]):
            with self.assertRaises(g.Skip):
                g.allocation(items, {A,B})

    def test_existing_guard(self):
        with patch.object(g, "output", return_value=["lium-pearl-3090@test.service loaded active running"]):
            with self.assertRaises(g.Skip):
                g.no_conflicts()

    def test_models(self):
        with patch.object(g, "output", return_value=[A + ", NVIDIA GeForce RTX 3090",
                                                     B + ", NVIDIA GeForce RTX 3090"]):
            self.assertEqual(len(g.cards()), 2)
        for bad in (["RTX 5080"], ["RTX 3090 Ti"], ["RTX 3090", "RTX 5070 Ti"],
                    ["RTX 5070 Ti", "RTX 5070 Ti"]):
            with patch.object(g, "output", return_value=[u + ", NVIDIA GeForce " + m
                                                         for u, m in zip([A, B], bad)]):
                with self.assertRaises(g.Skip):
                    g.cards()

    def test_telemetry(self):
        self.assertEqual(g.readings(lines() + lines(1), "RTX 3090", 2, T), [109, 109])
        self.assertEqual(g.readings(lines(model="RTX 5070 Ti", speeds=(168, 170)),
                                    "RTX 5070 Ti", 1, T), [170])
        for data, n, t in ((lines(), 2, T), (lines(), 1, T + 200),
                           (lines()[:1], 1, T), (lines(rejected=2), 1, T),
                           (lines(accepted=10), 1, T), (lines(speeds=(106, 105)), 1, T),
                           (lines() + lines(1, speeds=(90, 90)), 2, T)):
            with self.assertRaises(g.Skip):
                g.readings(data, "RTX 3090", n, t)

    def test_limits(self):
        values = dict(PowerManagementDefaultLimit=350000, PowerManagementLimit=245000,
                      GpcClkVfOffset=0, MemClkVfOffset=0, Temperature=65,
                      CurrentClocksEventReasons=0, ClockInfo=9501)
        d = self.d
        d.read = lambda k, *a: values[k]
        d.safe(True)
        for key, value in (("PowerManagementLimit", 350000), ("Temperature", 76),
                           ("CurrentClocksEventReasons", 32), ("MemClkVfOffset", 100),
                           ("GpcClkVfOffset", 100), ("ClockInfo", 810)):
            with patch.dict(values, {key: value}):
                with self.assertRaises(g.Skip):
                    d.safe(True)
        d.model = "RTX 5070 Ti"
        values.update(PowerManagementDefaultLimit=300000, PowerManagementLimit=250000)
        d.safe(True)
        values.update(PowerManagementLimit=300000)
        with self.assertRaises(g.Skip):
            d.safe(True)

    def test_no_marker_no_reset(self):
        self.d.release()
        self.assertFalse(self.d.api.mock_calls)

    def test_handoff_while_applying(self):
        for i in range(4):
            calls = Mock(side_effect=[None] * i + [g.Skip("handoff")])
            self.d.api.reset_mock()
            with self.assertRaises(g.Skip), contextlib.ExitStack() as stack:
                stack.callback(g.release_all, self.cards)
                self.d.apply(calls)
            self.assertFalse(self.d.marker.exists())
            self.assertEqual(self.d.api.nvmlDeviceResetGpuLockedClocks.call_count, int(i != 0))
            self.assertEqual(self.d.api.nvmlDeviceSetMemoryLockedClocks.call_count, int(i == 3))

    def test_two_card_rollback(self):
        self.cards[1].api.nvmlDeviceSetMemoryLockedClocks.return_value = 3
        with self.assertRaises(g.Skip), contextlib.ExitStack() as stack:
            stack.callback(g.release_all, self.cards)
            for d in self.cards:
                d.apply(lambda: None)
        for d in self.cards:
            self.assertFalse(d.marker.exists())
            d.api.nvmlDeviceResetMemoryLockedClocks.assert_called_once()
            d.api.nvmlDeviceResetGpuLockedClocks.assert_called_once()

    def test_failed_recovery_keeps_evidence(self):
        for d in self.cards:
            d.marker.touch()
        self.d.api.nvmlDeviceResetMemoryLockedClocks.return_value = 1
        with self.assertRaises(RuntimeError), patch.object(g.time, "sleep"):
            g.release_all(self.cards)
        self.assertTrue(self.d.marker.exists())
        self.assertFalse(self.cards[1].marker.exists())

    @unittest.skipUnless(hasattr(os, "pidfd_open"),"Linux pidfd")
    def test_per_card_cycle(self):
        # Use real kernel fd readiness with fake Docker streams and fake NVML.
        peers=[]
        jobs={d.uid:("a"*64,os.getpid(),(d.uid,)) for d in self.cards}
        models={uid:"RTX 3090" for uid in jobs}
        def channel():
            a,b=socket.socketpair()
            peers.append(b)
            return a
        def trip():
            for p in peers[:]:
                try:p.send(b"x")
                except OSError:pass
        def until(fn,timeout=7):
            t=time.monotonic()
            while not fn():
                self.assertLess(time.monotonic()-t,timeout)
                time.sleep(.01)
        threads=[]
        g.STOP.clear()
        with contextlib.ExitStack() as s:
            for key,fn in dict(inventory=lambda _:jobs.copy(),event_socket=channel,
                               processes=lambda *_:(frozenset([os.getpid()]),),
                               rates=lambda *_:[110], no_conflicts=lambda:None).items():
                s.enter_context(patch.object(g,key,fn))
            for dev in self.cards:
                dev.safe=Mock()
                dev.read=Mock(return_value=245000)
                th=threading.Thread(target=g.follow,args=(models,dev,False,lambda _:None),daemon=True)
                threads.append(th)
                th.start()
            try:
                until(lambda:all(d.marker.exists() for d in self.cards))
                saved=jobs.pop(A)
                trip()
                until(lambda:not self.d.marker.exists(),1)
                self.cards[1].api.nvmlDeviceResetMemoryLockedClocks.assert_not_called()
                self.d.api.nvmlDeviceResetMemoryLockedClocks.assert_called_once()
                self.d.api.nvmlDeviceResetGpuLockedClocks.assert_called_once()
                time.sleep(.55)
                self.assertFalse(self.d.marker.exists())
                jobs[A]=saved
                trip()
                until(lambda:self.d.marker.exists(),9)
                self.assertEqual(self.d.api.nvmlDeviceSetMemoryLockedClocks.call_count,2)
                self.cards[1].api.nvmlDeviceResetMemoryLockedClocks.assert_not_called()
            finally:
                g.STOP.set()
                trip()
                for th in threads:th.join(1)
                for p in peers:p.close()
            self.assertFalse(any(d.marker.exists() for d in self.cards))
            self.assertFalse(any(t.is_alive() for t in threads))

    def test_wrong_process(self):
        self.d.pids = lambda: frozenset([21])
        with patch.object(g.Path, "read_text", return_value="not the job"), self.assertRaises(g.Skip):
            g.processes([self.d], JOB)


if __name__ == "__main__":
    unittest.main(verbosity=2)
