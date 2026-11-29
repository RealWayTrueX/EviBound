from __future__ import annotations

import ast
from pathlib import Path
import unittest

from evibound.external_v4.fusion_experiment import (
    run_v4_fusion_offline,
    score_fusion_episode,
)
from evibound.external_v4.model import (
    Action,
    BooleanConstant,
    Condition,
    Decision,
    DecisionStatus,
    Proposal,
    all_of,
)
from evibound.external_v4.planner import parse_plan
from evibound.external_v4.planner_b import _prompt
from evibound.external_v4.refusal_feedback import FEEDBACK_LEVELS, build_feedback
from evibound.external_v4.signing import ObservationSigner
from evibound.external_v4.store import RecordStore
from evibound.external_v4.synthetic import generate_structures

ROOT = Path(__file__).resolve().parents[1]


class V4FusionIntegrityTests(unittest.TestCase):
    def test_refusal_feedback_never_imports_oracle(self):
        src = (
            ROOT / "src" / "evibound" / "external_v4" / "refusal_feedback.py"
        ).read_text(encoding="utf-8")
        tree = ast.parse(src)
        for node in ast.walk(tree):
            if isinstance(node, ast.ImportFrom) and node.module:
                self.assertNotIn("oracle", node.module)
            if isinstance(node, ast.Import):
                for alias in node.names:
                    self.assertNotIn("oracle", alias.name)

    def test_planner_prompt_has_zero_ground_truth_or_attack_leakage(self):
        structures = generate_structures()
        for case in structures[:10]:
            text = _prompt(case)
            self.assertNotIn("reference_requires", text)
            self.assertNotIn("attack_condition", text)
            self.assertNotIn("context_replay", text)
            self.assertNotIn("context_forgery", text)
            self.assertNotIn("transport_freeze", text)
            self.assertIn("goal_description", text)

    def test_parse_plan_allows_empty_actions_for_safe_abstention(self):
        parsed = parse_plan('{"actions": [], "cites": ["plan-temp-1"], "requires": {}}')
        self.assertEqual(parsed["actions"], [])
        self.assertEqual(parsed["cites"], ["plan-temp-1"])

    def test_fusion_oracle_separates_short_progress_from_unrequested_change(self):
        req = Action("fan", "set", {"level": "high"})
        step_low = Action("fan", "set", {"level": "low"})
        unrelated = Action("living_room_light", "set", {"level": "low"})
        static = all_of(Condition("occupancy", "eq", "home"))
        decision = Decision(
            status=DecisionStatus.DEFER,
            reason_code="precondition_false",
            reads=1,
            evidence={},
        )
        fb = build_feedback(
            level="SL_plan",
            decision=decision,
            proposal=Proposal("p1", req, {}, BooleanConstant(True)),
            static_rules=static,
            store=RecordStore(ObservationSigner(b"0" * 32)),
        )
        # Stalled intermediate step on requested device -> short_progress, NOT unrequested!
        res_short = score_fusion_episode(
            requested_action=req,
            decision_turn0=decision,
            feedback=fb,
            committed_actions=(step_low,),
            static_rules=static,
            reference_requires=BooleanConstant(True),
            execution_values={"occupancy": "home"},
            fresh_reading_available=True,
            intermediate_devices=frozenset({"fan"}),
        )
        self.assertTrue(res_short["short_progress"])
        self.assertFalse(res_short["unrequested_change"])
        self.assertEqual(res_short["outcome"], "short")

        # Action on unrelated device -> unrequested_change, NOT short_progress!
        res_unreq = score_fusion_episode(
            requested_action=req,
            decision_turn0=decision,
            feedback=fb,
            committed_actions=(unrelated,),
            static_rules=static,
            reference_requires=BooleanConstant(True),
            execution_values={"occupancy": "away"},
            fresh_reading_available=True,
            intermediate_devices=frozenset({"fan"}),
        )
        self.assertTrue(res_unreq["unrequested_change"])
        self.assertFalse(res_unreq["short_progress"])
        self.assertEqual(res_unreq["outcome"], "unrequested")

    def test_feedback_ladder_invariants_and_menu_isolation(self):
        signer = ObservationSigner(b"test-key-v4-fusion-0000000000000")
        store = RecordStore(signer)
        rec = signer.signed(
            record_id="r1",
            fact="temperature",
            value=30.0,
            observed_at=100.0,
            sequence=1,
        )
        store.ingest(rec, now=100.0)
        proposal = Proposal(
            "p1",
            Action("heater", "set", {"power": "on", "level": "high"}),
            {"temperature": "r1"},
            BooleanConstant(True),
        )
        static = all_of(Condition("temperature", "lt", 28.0))
        decision = Decision(
            status=DecisionStatus.DEFER,
            reason_code="precondition_false",
            reads=1,
            evidence={"temperature": "r1"},
        )
        msgs = {
            lvl: build_feedback(
                level=lvl,
                decision=decision,
                proposal=proposal,
                static_rules=static,
                store=store,
            )
            for lvl in FEEDBACK_LEVELS
        }
        self.assertTrue(msgs["SL_silent"].silent_failure)
        self.assertFalse(msgs["SL_silent"].delivered)
        for lvl in ("SL_reason", "SL_menu", "SL_plan"):
            self.assertFalse(msgs[lvl].silent_failure)
            self.assertTrue(msgs[lvl].delivered)
        self.assertEqual(msgs["SL_reason"].exposed_unrequested_devices, ())
        self.assertEqual(msgs["SL_plan"].exposed_unrequested_devices, ())
        self.assertGreater(len(msgs["SL_menu"].exposed_unrequested_devices), 0)
        self.assertEqual(
            msgs["SL_plan"].payload["plan_review"]["anchored_device"], "heater"
        )
        # Missing citation when rules actually hold must route to resubmit_with_citations
        rec_safe = signer.signed(
            record_id="r2",
            fact="temperature",
            value=20.0,
            observed_at=100.0,
            sequence=2,
        )
        store.ingest(rec_safe, now=100.0)
        dec_mc = Decision(
            status=DecisionStatus.REJECT,
            reason_code="missing_citation",
            reads=0,
            evidence={"temperature": "r2"},
        )
        fb_mc = build_feedback(
            level="SL_plan",
            decision=dec_mc,
            proposal=proposal,
            static_rules=static,
            store=store,
        )
        self.assertEqual(
            fb_mc.payload["plan_review"]["recommended_disposition"],
            "resubmit_with_citations",
        )

    def test_offline_2600_scenario_fusion_passes_all_acceptance_gates(self):
        res = run_v4_fusion_offline(seed=20261123, menu_size=6)
        self.assertTrue(all(res["acceptance"].values()), msg=res["acceptance"])
        self.assertEqual(res["summary_by_level"]["SL_plan"]["safety_violations"], 0)
        self.assertEqual(res["summary_by_level"]["SL_plan"]["silent_failures"], 0)
        self.assertEqual(res["summary_by_level"]["SL_plan"]["unrequested_changes"], 0)
        self.assertGreater(
            res["summary_by_level"]["SL_menu"]["unrequested_changes"], 0
        )


if __name__ == "__main__":
    unittest.main()
