---
name: heterogeneous-multi-agent-control
description: Orchestrate research and software engineering across multiple AI model families and accounts under token limits, policy restrictions, and hallucination risks — separating frontier orchestration, dynamic routing (CC Switch / Magpie), cost-effective execution workers, and independent cross-vendor auditing backed by deterministic scripts, SHA-256 freezes, HANDOFF.md shared memory, and transparent multi-model attribution. Use when running long-horizon technical projects where single-vendor agent workflows hit quota cliffs, safety-filter false positives, or silent degradation.
---

# Heterogeneous Multi-Agent Control Plane & Cross-Vendor Verification

Original engineering methodology developed in EviBound-T+ across six AI model families (`Claude`, `Gemini`, `ChatGPT/Codex`, `DeepSeek`, `Kimi`, `MiMo`) plus local open-weight models under strict human ownership.

## 1. Why Single-Vendor Agent Loops Break

Long-horizon security and systems research exposes three recurring single-vendor failure modes:
1. **Token / quota cliffs**: Campus or subscription quotas can vanish mid-project, stalling progress if every routine edit burns frontier reasoning tokens.
2. **Policy false positives on defensive security work**: Defensive attack-surface evaluations and guard benchmarks occasionally trigger overly broad frontier refusals.
3. **Silent degradation & unverified hallucinations**: A single vendor reviewing its own output misses systematic errors (in EviBound, 11 of 16 assistant-drafted bibliographic entries contained wrong authors, titles, or arXiv IDs until caught by an independent primary-source audit).

## 2. Four-Tier Heterogeneous Control Plane

Split agent responsibilities by cost, reasoning depth, and independence:

| Tier | Role | Typical tools / models | Guardrail |
|---|---|---|---|
| **Tier 1 · Frontier Orchestrator** | Problem framing, formal invariants, threat modeling, root-cause debugging, final architecture review | Frontier reasoning models (e.g., Claude, Gemini, ChatGPT) | Spend frontier tokens on design contracts and tricky bugs, not repetitive boilerplate |
| **Tier 2 · Dynamic Routing Bus** | Multi-vendor, multi-account endpoint switching and failover | Routing tools such as `CC Switch` and `Magpie` | Zero hardcoded API keys in repos; route around quota or policy interruptions cleanly |
| **Tier 3 · Cost-Effective Execution** | Scoped implementation, test writing, refactoring, data-processing scripts | High-value execution models (e.g., `DeepSeek`, `Kimi`, `MiMo`) | Always supply crisp specs and deterministic acceptance tests before delegating |
| **Tier 4 · Cross-Vendor Audit & Deterministic Oracles** | Independent verification of code, citations, metrics, and deliverables | Different vendor reviewer (e.g., `Codex`, `Gemini / Neon`) + deterministic Python/unit-test scripts | **Never let a vendor audit its own work**; quantitative claims must come from scripts, never chat memory |

## 3. Verifiable Cross-Model Memory Protocol

When multiple models and accounts collaborate across dozens of sessions, no single chat export tells the whole story. Replace ephemeral chat logs with three durable, version-controlled memory artifacts:
1. **`AGENTS.md` (Standing Rules)**: Concise, always-loaded scope, red lines, mandatory tests, and privacy boundaries read by every model at session start.
2. **`HANDOFF.md` (Local Cross-Model State)**: Maintained at the end of every working session with:
   - **Section 0**: One-page current status and exact next actions;
   - **Dated Evidence Timeline**: Chronological milestone table linking every decision to a concrete file or commit hash;
   - **Explicit Red Lines**: What assistants must never touch (frozen artifacts, shared hosts, private folders);
   - **Versioned Update Log**: Dating every edition and naming which tool/model made which change.
3. **GitHub Commit History + Multi-Model Attribution**: Tie every milestone to a Git commit hash, record `Co-authored-by:` trailers honestly for contributing model families, and maintain a dedicated `AI_USE_RECORD.md` / `SAFETY.md` disclosure table.

## 4. Executor-Only Mode & Human Sign-Off Gates

- **Human owns every authoritative decision**: Research questions, threat models, label definitions, protocol freezes, corpus reviews, and merge approvals remain strictly human-owned.
- **Executor-only discipline for confirmatory runs**: Once experimental code is reviewed and frozen, switch remote/runner assistants to *executor-only mode*: run only the exact approved commands, make zero silent code edits, and halt immediately to report any error verbatim.
- **Deterministic anti-sabotage checks**: Pair cross-vendor code audits with automated invariant checks (`verify_freezes.py`, `verify_paper_numbers.py`, `reproduce.sh`, privacy regex scans) so silent regressions or metric mismatches fail loudly with non-zero exit codes.

## Verification checklist

- [ ] `AGENTS.md` defines clear scope, freeze rules, and privacy red lines loaded by every assistant.
- [ ] `HANDOFF.md` reflects the exact current commit hash, finished deliverables, and open tasks — with zero passwords, tokens, IPs, or personal identifiers.
- [ ] Every reported metric, table, and citation has been verified against primary sources or committed JSON artifacts by a script or an independent cross-vendor audit.
- [ ] `SAFETY.md` and `AI_USE_RECORD.md` disclose every participating AI model family accurately (including speech/media synthesis tools if used) and distinguish experimental subjects from development assistants.

## Related skills

`preregistered-agent-security-experiment`, `evidence-bound-report-pipeline`, `remote-gpu-mesh-workflow`.
