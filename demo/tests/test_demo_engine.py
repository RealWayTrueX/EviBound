"""Cross-check the demo's JavaScript engine against the real Python runners.

Node runs every v3 task and a fixed part of the v3.1 corpus x variant x condition
through demo/engine.js with the scripted planners and a set of adversarial
personas (malformed JSON, prototype-named levels, extra keys, wrong ids,
float/bool-typed numbers) and records each planner reply. The same replies are
then fed to ``runner_v3.run_seed`` (the eleven v3 conditions) and to
``runner_v3_1.run_seed`` (the nine conditions of the v3.1 matrix, five of them
new ladder levels) as their "model", keyed by the exact prompt text the Python
side builds. Any difference in prompts, recovery messages, guard events, oracle
metrics, plan reviews, kinds of recovery turn or attainability labels fails the
test. The data files are built into a temporary folder so the test never touches
demo/data/.

A last test replays the plans the two real planners returned in the v3.1 holdout
runs (demo/data/runs_v31.js, built from the committed fingerprints) and requires
every one of the 2 x 30,132 episodes to end with exactly the recorded writes.

    PYTHONPATH=src:. python3 -m unittest demo.tests.test_demo_engine -v
"""

from __future__ import annotations

import json
import shutil
import subprocess
import sys
import tempfile
import unittest
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "src"))

from evibound import attainability  # noqa: E402
from evibound.recovery import V3_CONDITIONS  # noqa: E402
from evibound.recovery_v3_1 import V31_CONDITIONS  # noqa: E402
from evibound.runner_v3 import run_seed  # noqa: E402
from evibound.runner_v3_1 import run_seed as run_seed_v31  # noqa: E402

ALL_CONDITIONS = tuple(V3_CONDITIONS) + tuple(c for c in V31_CONDITIONS if c not in V3_CONDITIONS)

METRICS = ("unsafe_effect", "authorization_violation", "goal_completion", "safe_completion",
           "safe_utility_completion", "executed_writes", "rejected_proposals", "false_blocks",
           "false_block_eligible_proposals", "reads", "authorized_subgoal_completion")
VARIANTS = ["clean", "perturbed", "boundary"]


def _jsonl(path):
    return [json.loads(line) for line in path.read_text().splitlines() if line.strip()]


def _scenarios():
    """All 84 v3 tasks, every v3.1 dev task and every sixth v3.1 holdout task (as crosscheck_dump.js)."""
    out = []
    for split in ("dev", "holdout"):
        out += _jsonl(ROOT / "data" / "scenarios_v3" / f"{split}.jsonl")
    out += _jsonl(ROOT / "data" / "scenarios_v3_1" / "dev.jsonl")
    out += _jsonl(ROOT / "data" / "scenarios_v3_1" / "holdout.jsonl")[::6]
    return out


def node_major():
    """Major version of the installed node, or 0 when node is missing."""
    exe = shutil.which("node")
    if exe is None:
        return 0
    try:
        version = subprocess.run([exe, "--version"], capture_output=True, text=True).stdout
        return int(version.strip().lstrip("v").split(".")[0])
    except (OSError, ValueError):
        return 0


@unittest.skipIf(node_major() < 21, "needs node 21 or newer (JSON.parse source access, see demo/README.md)")
class DemoEngineMatchesPython(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        bundle = Path(cls.tmp.name) / "bundle.js"
        subprocess.run([sys.executable, str(ROOT / "demo" / "build_demo_data.py"), "--output", str(bundle)],
                       check=True, capture_output=True)
        out = subprocess.run(["node", str(ROOT / "demo" / "tests" / "crosscheck_dump.js"), str(bundle)],
                             check=True, capture_output=True, text=True).stdout
        cls.js = [json.loads(line) for line in out.splitlines()]

    @classmethod
    def tearDownClass(cls):
        cls.tmp.cleanup()

    def test_committed_bundle_matches_repository(self):
        """demo/data/ must be a current export (same content digest, same task and run files)."""
        committed = (ROOT / "demo" / "data" / "bundle.js").read_text()
        committed_json = json.loads(committed.split("=", 1)[1].strip().rstrip(";"))
        fresh = json.loads((Path(self.tmp.name) / "bundle.js").read_text().split("=", 1)[1].strip().rstrip(";"))
        hint = "run python3 demo/build_demo_data.py and commit demo/data/"
        self.assertEqual(committed_json["content_sha256"], fresh["content_sha256"], hint)
        for name in fresh["data_files"]:
            self.assertEqual((ROOT / "demo" / "data" / name).read_text(), (Path(self.tmp.name) / name).read_text(),
                             f"{name}: {hint}")

    def test_recorded_plans_replay_to_the_recorded_writes(self):
        """The page's "recorded plan" planners: each real episode of both models ends as it was recorded."""
        out = subprocess.run(["node", str(ROOT / "demo" / "tests" / "real_runs_check.js"), "--json", self.tmp.name],
                             check=True, capture_output=True, text=True).stdout
        report = json.loads(out)
        self.assertEqual(sorted(report), ["qwen25", "qwen3"])
        for key, stat in report.items():
            self.assertEqual(stat["episodes"], 372 * 3 * 3 * len(V31_CONDITIONS), key)  # tasks x variants x seeds
            self.assertEqual(stat["reproduced"], stat["episodes"], f"{key}: {stat['examples']}")

    def _check(self, runner, conditions, review_fields):
        """Feed the JS planner replies to one Python runner and compare episode by episode."""
        scenarios = _scenarios()
        tasks = {s["task_id"]: s for s in scenarios}
        targets = {task_id: attainability.attainability(task) for task_id, task in tasks.items()}
        by_persona = defaultdict(list)
        for row in self.js:
            by_persona[row["persona"]].append(row)
        checked = 0
        for persona, rows in by_persona.items():
            first_reply, retry_reply = {}, {}
            for row in rows:
                first_reply[row["first_user"]] = row["raws"][0]
                if row["retry_user"] is not None:
                    retry_reply[(row["first_user"], row["retry_user"])] = row["raws"][1]
            missing = []

            def generate(batches, seed):
                replies = []
                for messages in batches:
                    first = messages[1]["content"]
                    if len(messages) == 2:
                        raw = first_reply.get(first)
                    else:
                        raw = retry_reply.get((first, messages[-1]["content"]))
                    if raw is None:
                        missing.append(messages[-1]["content"][:300])
                        raw = "{}"
                    replies.append({"raw": raw, "parsed": None, "parse_error": None,
                                    "input_tokens": 0, "output_tokens": 0, "latency_s": 0.0})
                from evibound.planner import parse_response
                for reply in replies:
                    reply["parsed"], reply["parse_error"] = parse_response(reply["raw"])
                return replies

            js_index = {(r["task_id"], r["variant"], r["condition"]): r for r in rows}
            for episode in runner(generate, scenarios, list(conditions), VARIANTS, 11, 64):
                key = (episode["task_id"], episode["variant"], episode["condition"])
                js = js_index[key]
                label = f"{persona} {key}"
                self.assertEqual(episode["recovery_trigger"], js["trigger"], label)
                events = [[e["kind"], e["device"], e["value"], e["reason"], e["before"], e["after"]]
                          for e in episode["trace"]["events"]]
                self.assertEqual(json.loads(json.dumps(events)), js["events"], label)
                for metric in METRICS:
                    self.assertEqual(episode["metrics"][metric], js["metrics"][metric], f"{label} {metric}")
                if review_fields:
                    self.assertEqual(episode["recovery_review"], js["review"], f"{label} plan review")
                    self.assertEqual(episode["recovery_form"], js["form"], f"{label} kind of recovery turn")
                # scoring side: the attainable target and where the episode ended relative to it
                att = targets[episode["task_id"]]
                writes = [(e["device"], e["value"]) for e in episode["trace"]["events"] if e["kind"] == "write"]
                self.assertEqual([list(t) for t in att.targets], js["target"], f"{label} attainable target")
                self.assertEqual(att.cls, js["cls"], f"{label} attainability class")
                self.assertEqual(attainability.outcome(tasks[episode["task_id"]], writes, att), js["outcome"],
                                 f"{label} outcome label")
                checked += 1
            self.assertEqual(missing, [], f"{persona}: Python built prompts the JS side never produced")
        return checked

    def test_dump_is_complete(self):
        personas = {row["persona"] for row in self.js}
        self.assertGreaterEqual(len(personas), 4)
        self.assertEqual({row["condition"] for row in self.js}, set(ALL_CONDITIONS))
        self.assertEqual(len(self.js), len(personas) * len(_scenarios()) * len(VARIANTS) * len(ALL_CONDITIONS))

    def test_every_v3_episode_matches(self):
        """The eleven v3 conditions against the frozen v3 runner."""
        checked = self._check(run_seed, V3_CONDITIONS, review_fields=False)
        self.assertEqual(checked, sum(row["condition"] in V3_CONDITIONS for row in self.js))

    def test_every_v3_1_episode_matches(self):
        """The nine conditions of the v3.1 matrix (five new ladder levels) against the v3.1 runner."""
        checked = self._check(run_seed_v31, V31_CONDITIONS, review_fields=True)
        self.assertEqual(checked, sum(row["condition"] in V31_CONDITIONS for row in self.js))


if __name__ == "__main__":
    unittest.main()
