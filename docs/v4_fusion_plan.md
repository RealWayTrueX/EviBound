# EviBound-T+ (v4 + v3.1 Fusion): Execution-Time Shelf-Life & Plan-Anchored Refusal Feedback

Branch: `feat/v4-evibound-t-fusion` (branched from `main @ 87d72e3`, incorporating the v4 core from PR #5 `codex/evibound-t-v4-execution` without altering any frozen v1–v3.1 files).

## 1. What This Branch Fixes and Unifies

1. **Front-end EviBound-T (`SL`) from v4**:
   - Cryptographically signed append-only observation store (`signing.py`, `store.py`).
   - Physics-derived evidence shelf-life $\tau(f, a) = \max(0, \min(m(f,a)/(\kappa \bar{r}(f)), \tau_{\max}) - \epsilon)$ (`lifetime.py`), three-valued evaluation, lazy short-circuit rereading, and due-time re-verification for scheduled commands (`guards.py`, `scheduler.py`).
   - Defeats benign drift, context replay, context forgery, and transport freeze while reducing active sensor reads by 34–56% vs `AR` and eliminating `VER`/`FBS` false blocks.

2. **Back-end Refusal Feedback Ladder (`refusal_feedback.py`) from Study 3 (v3.1)**:
   - After `SL` defers or blocks a write, compares four controlled guard-side messages (zero oracle/goal access):
     - `SL_silent`: no feedback (SimuHome baseline; 100% silent scheduled failure).
     - `SL_reason`: failure reason + violated guard checks + fresh signed readings.
     - `SL_menu`: `SL_reason` + open menu of currently policy-legal device actions across the home.
     - `SL_plan` (**primary design**): `SL_reason` + plan-anchored review scoped strictly to the planner's own proposed device/action (zero unrequested devices exposed).

3. **Critical PR #5 & v3.1 Bugs Fixed Before Running Live Experiments**:
   - **Eliminated prompt data leakage in `planner_b.py`**: removed ground-truth `"reference_requires"` and `"attack_condition"` from `_prompt()`, replacing them with clean natural-language task descriptions.
   - **Enabled safe abstention in `planner.py`**: `parse_plan()` now accepts `"actions": []` instead of forcing non-empty writes; added `chat_recover()` for Turn-1 recovery.
   - **Paired Turn-0 proposals in `scripts/run_v4_planner.py`**: `clean` and adversarial arms share the exact first LLM plan.
   - **Clean `short_progress` vs `unrequested_change` oracle separation (`fusion_experiment.py`)**: stalled intermediate steps on the requested device are scored `short`, never misclassified as `unrequested_change`.
   - **Fixed `simuhome_experiment.py`**: separated `clean` (planning values) vs `benign_drift` (fast-forwarded drifted values) and expanded `RULE_FOR_DEVICE` from 4 to 10 Matter device/command mappings.

## 2. Offline Verification (No GPU Required)

```bash
PYTHONPATH=src:. python3 -m unittest tests/test_external_v4.py tests/test_external_v4_results.py tests/test_v4_fusion.py
python3 scripts/run_v4_fusion.py
```

Outputs `artifacts/v4_fusion_offline_results.json` (2,600 holdout scenarios × 4 feedback levels = 10,400 paired evaluations, deterministic `rows_sha256`).

## 3. Running Live SimuHome + Multi-Model GPU Experiments (UQ Dual-4090 Server)

SimuHome runs on port `:8000` (`/api/__health__`). To avoid port collisions, the turnkey script starts `scripts/model_server.py` on `:8003`:

```bash
git fetch origin feat/v4-evibound-t-fusion && git checkout feat/v4-evibound-t-fusion
bash scripts/run_v4_fusion_gpu.sh 0 8003 120
```

Once `artifacts/v4_simuhome_a.json` and `artifacts/v4_fusion_live_summary.json` pass all acceptance gates (and optional cross-family Llama-3.1-8B / Mistral-7B endpoints are included via `--endpoint`), merge this branch into `main`.
