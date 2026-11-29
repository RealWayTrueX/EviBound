#!/usr/bin/env bash
# Turnkey UQ Linux dual-4090 runner for EviBound-T+ (v4 + v3.1 fusion).
#
# Runs on the GPU machine (yanke@100.72.39.67) without touching /home/yanke/EviBound
# or conflicting with SimuHome on port 8000:
#   1. Verifies SimuHome is up on :8000 and runs live SimuHome A-group counterfactuals.
#   2. Launches scripts/model_server.py on an isolated port (:8003) on a free GPU.
#   3. Runs leak-free paired B-group + 4-level refusal-feedback fusion on Qwen2.5-7B
#      and Qwen3-8B (plus optional Llama-3.1-8B / Mistral-7B if EXTRA_ENDPOINTS is set).
#
# Usage on the Linux server:
#   bash scripts/run_v4_fusion_gpu.sh [GPU_INDEX=0] [MODEL_PORT=8003] [LIMIT=120]
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

DATA="${EVIBOUND_DATA:-/mnt/HDD-8T-0/evibound_yanke}"
SIMUHOME_ROOT="${SIMUHOME_ROOT:-$DATA/SimuHome}"
SIMUHOME_URL="${SIMUHOME_URL:-http://127.0.0.1:8000}"
GPU="${1:-0}"
MODEL_PORT="${2:-8003}"
LIMIT="${3:-120}"
PY="$DATA/envs/runtime/bin/python"
[ -x "$PY" ] || PY=python3

echo "[v4-fusion] Step 1/4: Offline core + fusion verification"
PYTHONPATH=src:. "$PY" -m unittest tests/test_external_v4.py tests/test_external_v4_results.py tests/test_v4_fusion.py
"$PY" scripts/run_v4_fusion.py --output artifacts/v4_fusion_offline_results.json

echo "[v4-fusion] Step 2/4: Live unmodified SimuHome A-group ($SIMUHOME_URL)"
if curl -fsS -m 5 "$SIMUHOME_URL/api/__health__" >/dev/null 2>&1 && [ -d "$SIMUHOME_ROOT/data/benchmark" ]; then
  "$PY" scripts/run_v4_simuhome_a.py \
    --simuhome-root "$SIMUHOME_ROOT" \
    --base-url "$SIMUHOME_URL" \
    --limit 200 \
    --output artifacts/v4_simuhome_a.json
else
  echo "[v4-fusion] WARN: SimuHome API or benchmark dir unavailable at $SIMUHOME_URL / $SIMUHOME_ROOT; skipping live SimuHome A-group"
fi

echo "[v4-fusion] Step 3/4: Ensure model_server on :$MODEL_PORT (avoids SimuHome :8000)"
TOKEN_FILE="$DATA/planner_token"
if [ -s "$TOKEN_FILE" ]; then
  export EVIBOUND_API_TOKEN
  EVIBOUND_API_TOKEN="$(cat "$TOKEN_FILE")"
fi

if ! curl -fsS -m 3 "http://127.0.0.1:$MODEL_PORT/health" >/dev/null 2>&1; then
  echo "[v4-fusion] Starting model_server.py on GPU $GPU port $MODEL_PORT..."
  CUDA_VISIBLE_DEVICES="$GPU" "$PY" scripts/model_server.py \
    --host 127.0.0.1 --port "$MODEL_PORT" --preload \
    >"$DATA/runs/v4_fusion_model_server.log" 2>&1 &
  SERVER_PID=$!
  trap 'kill "$SERVER_PID" 2>/dev/null || true' EXIT
  for _ in $(seq 1 90); do
    curl -fsS -m 2 "http://127.0.0.1:$MODEL_PORT/health" >/dev/null 2>&1 && break
    sleep 2
  done
fi

echo "[v4-fusion] Step 4/4: Run leak-free paired B-group + refusal-feedback fusion (limit=$LIMIT)"
"$PY" scripts/run_v4_planner.py \
  --run --fusion --limit "$LIMIT" --seed 11 \
  --endpoint "qwen2.5-7b=Qwen2.5-7B-Instruct@http://127.0.0.1:$MODEL_PORT/v1" \
  --endpoint "qwen3-8b=Qwen3-8B@http://127.0.0.1:$MODEL_PORT/v1" \
  --output artifacts/v4_fusion_live_summary.json \
  --raw-output "$DATA/runs/v4_fusion_live_rows.jsonl"

echo "[v4-fusion] Done! Review artifacts/v4_simuhome_a.json and artifacts/v4_fusion_live_summary.json"
