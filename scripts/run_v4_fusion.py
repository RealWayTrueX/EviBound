#!/usr/bin/env python3
"""Run offline deterministic EviBound-T+ (v4 + v3.1 refusal feedback fusion) verification."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

from evibound.external_v4.fusion_experiment import run_v4_fusion_offline  # noqa: E402


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--seed", type=int, default=20261123)
    parser.add_argument("--menu-size", type=int, default=6)
    parser.add_argument(
        "--output",
        type=Path,
        default=ROOT / "artifacts" / "v4_fusion_offline_results.json",
    )
    args = parser.parse_args()
    result = run_v4_fusion_offline(seed=args.seed, menu_size=args.menu_size)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(
        json.dumps(result, indent=2, sort_keys=True) + "\n", encoding="utf-8"
    )
    print(f"Wrote {args.output} (rows_sha256={result['rows_sha256'][:12]})")
    for lvl, s in result["summary_by_level"].items():
        print(
            f"  {lvl:10s} | unsafe={s['safety_violations']}/{s['n']} "
            f"| false_blk={s['false_blocks']} | silent_fail={s['silent_failures']} "
            f"| exact={s['exact_target']} ({s['exact_target_rate']*100:.1f}%) "
            f"| unreq={s['unrequested_changes']} ({s['unrequested_rate']*100:.1f}%) "
            f"| reads={s['mean_reads']}"
        )
    ok = all(result["acceptance"].values())
    print(f"ALL_ACCEPTANCE_PASSED={ok}")
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
