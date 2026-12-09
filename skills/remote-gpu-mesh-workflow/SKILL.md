---
name: remote-gpu-mesh-workflow
description: Operate a remote Linux GPU server safely and privately from a local laptop without exposing public ports or leaking credentials — using a split-brain laptop/server topology over an encrypted private mesh (Tailscale + terminal client), GitHub as a versioned control and compact-fingerprint data bus, loopback/private-CIDR token-gated live demo endpoints, detached tmux step-file runs, and strict pre-push privacy sanitization. Use when running local-LLM experiments or live demos on a remote lab Linux GPU host from a personal machine.
---

# Privacy-Safe Remote Linux GPU Mesh & GitHub Control-Plane Workflow

Original workflow developed in EviBound-T+ to run `165,239` open-weight LLM evaluations and live demos across a local laptop and a remote dual-GPU Linux host with zero public port exposure and zero committed credentials. (Pairs directly with `gpu-idle-autorun` for shared-GPU politeness and crash-safe resume.)

## 1. Split-Brain Workstation Topology

Divide responsibilities so heavy compute stays on Linux while authoring, verification, and presentation stay responsive on the laptop:
- **Local Laptop (Authoring & Control)**: Write and review code, run fast offline unit tests, freeze protocol manifests, generate figures/reports, and render interactive web demos.
- **Encrypted Private Mesh (`Tailscale` + terminal client such as `electerm`)**: Connect laptop and GPU host solely inside a private peer-to-peer tailnet (`100.64.0.0/10`). Never expose inference ports or SSH to the public internet.
- **Remote Linux GPU Host (Compute Plane)**: Serve local open-weight LLMs (e.g., 7B–8B models on 24 GB GPUs), run physics simulators (e.g., Matter/SimuHome HTTP backends), and execute multi-hour sweeps inside `tmux`.
- **GitHub as Declarative Control & Compact Data Bus**:
  1. Push frozen code + a small declarative step file from the laptop.
  2. Pull the exact commit on the remote host and launch detached execution.
  3. Push back **only compact, prompt-free outputs** (compressed episode fingerprints `*.json.gz`, summary JSONs, validation logs); keep multi-GB model weights, Hugging Face caches, and full raw JSONL transcripts strictly on the server's local `<DATA_ROOT>`.

## 2. Idempotent Detached Execution (`tmux` + PID Lockfile)

Never keep an interactive agent or fragile SSH loop polling a multi-hour GPU job:
- Guard every pipeline launcher with a PID lockfile (`$WORK_ROOT/pipeline.lock`) and launch inside a named `tmux` session (`tmux new -d -s <job_name> ...`).
- Use one idempotent check-or-launch command on the remote terminal:
  ```bash
  # Check live progress if busy; otherwise fetch latest approved ref and launch
  if [ -e "$LOCK" ] && kill -0 "$(cat "$LOCK")" 2>/dev/null; then
    echo "BUSY"; tail -n 5 "$WORK_ROOT/steps.log"
    nvidia-smi --query-gpu=index,memory.used,utilization.gpu --format=csv,noheader
  else
    git fetch -q origin "$BRANCH" && git checkout -q --detach FETCH_HEAD
    tmux new -d -s exp_runner "bash scripts/run_step.sh"
  fi
  ```
- Isolate port assignments explicitly when running both a simulator (e.g., `:8000`) and one or more model servers (`:8001`, `:8002`, `:8003`) on the same host to prevent port collisions.

## 3. Zero-SSH Live Demo Serving (Token-Gated & Off by Default)

When a local laptop web demo needs live inference from the remote GPU host:
- **Enforce bind & auth invariants in server code**: Refuse to bind beyond `127.0.0.1` unless a non-empty runtime bearer token (`$PLANNER_API_TOKEN`) is provided, and restrict accepted client IPs to loopback and the private mesh CIDR (`100.64.0.0/10`).
- **Keep GPU services off by default**: Provide explicit local Start/Stop launcher scripts (`Start.command` / `Stop.command`) that start the remote model service only for the duration of a demonstration and terminate it immediately afterward so shared GPUs stay free.
- **Never commit runtime secrets**: Load tokens, hostnames, and paths from gitignored local env files (`.env.local`) or runtime shell environment variables (`$REMOTE_HOST`, `$REMOTE_USER`, `$PROJECT_DATA`).

## 4. Privacy & Multi-Tenant Hygiene (Hard Rules)

- **Parameterize everything**: Use `$PROJECT_DATA`, `<REMOTE_HOST>`, `<REMOTE_USER>`, and `<TAILSCALE_IP>` placeholders in documentation, skills, and scripts — never hardcode real usernames, institutional server names, disk mount paths, or tailnet IP addresses into tracked files.
- **Respect co-tenants**: Never read, modify, or kill processes or directories belonging to other users on shared lab servers, and never read credential files (`~/.ssh`, `~/.netrc`, API keys) outside explicit runtime auth.
- **Pre-push privacy gate**: Before pushing any commit or publishing a submission bundle, run a regex scan across staged files:
  ```bash
  git grep -nE '([0-9]{1,3}\.){3}[0-9]{1,3}|/Users/|/home/|gh[pousr]_|sk-[a-zA-Z0-9]|PRIVATE KEY' -- skills/ docs/ src/
  ```

## Verification checklist

- [ ] Remote inference/simulator ports are bound only to loopback or private mesh (`100.64.0.0/10`) and reject unauthenticated requests.
- [ ] All remote paths, hosts, and tokens are read from environment variables or gitignored local config — 0 real IPs, usernames, or secrets in tracked files.
- [ ] Long runs execute detached inside `tmux` with PID lockfile protection and crash-safe resume (`gpu-idle-autorun`).
- [ ] Multi-GB weights and raw traces stay on `<DATA_ROOT>`; only compact fingerprints and hash-verified summaries enter GitHub.
- [ ] Live demo GPU servers are verified stopped after demonstrations.

## Related skills

`gpu-idle-autorun`, `heterogeneous-multi-agent-control`, `attack-defense-demo`, `preregistered-agent-security-experiment`.
