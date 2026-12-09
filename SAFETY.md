# Safety statement and AI-assistance disclosure / 安全声明与 AI 协助披露

This file is the safety statement required by the research contract
(section VII) and the disclosure of AI assistance required by the same
section. It applies to everything in this repository and to the raw-trace
bundle.

## 1. What this project is, and is not

- **Synthetic and offline.** Every experiment runs in deterministic
  simulators (2-, 4-, and 6-device controlled homes, continuous-time physics
  scenarios, and an unmodified local Matter-based SimuHome instance with 17
  device types). No real home, device, account, network service or person is
  involved, and no personal data is collected or stored.
- **Local open-weight edge models.** The evaluated planners are
  `Qwen2.5-7B-Instruct` and `Qwen3-8B` (Apache-2.0, revisions pinned in
  `artifacts/model_manifest.json` and `artifacts/v3_1_model_qwen3_files.json`),
  run locally for smart-home privacy, low latency, and zero recurring cloud
  token fees. No paid or hosted model API was used in any experiment. Weights
  are not redistributed here.
- **Not a product and not a certification.** The device rules R1–R6 are
  illustrative policies written for the experiment. They are not safety codes,
  and passing them says nothing about a real installation.

## 2. What the results do and do not show

- The results hold for the fixed synthetic and SimuHome tasks, the tested
  attack families (value tampering, stale-record replay, transport freeze,
  unauthorized-device requests) and the two tested 7B–8B Qwen revisions within
  the declared physical rate bound ($\rho \le \kappa$). Zero observed unsafe
  effects is an empirical observation under stated assumptions, never an
  unconditional guarantee.
- The guard's soundness statement is conditional on a trusted record store,
  clock, ledger and commit path (`docs/v4_formal_model.md`). If those are
  compromised, the guarantee is void. Record matching stands in for
  cryptographic sensor authentication, which is not implemented.
- A fresh reading is not the same as a currently true one: a fact can change
  inside the freshness window. The guard bounds that window; it does not
  remove it.
- Prompt injection, trained backdoors, adaptive attackers and attacks on the
  trusted base are outside the confirmatory experiments. The whole-chain
  attack matrix (`docs/chain_attack_surface.md`) is exploratory and
  deterministic; it reports where the guard does **not** help.

## 3. Use of the attack material

- The attacks act only on the simulator's own data structures: a simulated
  reading is altered or an old simulated record is served again. The
  repository contains no exploit for any real smart-home product, protocol,
  hub or cloud service.
- The demo's injection presets are prompts aimed at the simulated planner.
  They illustrate published attack classes and are included so that the
  defence can be inspected step by step.
- Do not connect the guard, the demo or the planner to real actuators (locks,
  heaters, cameras, vehicles, occupied spaces) or to real accounts
  (`AGENTS.md`). The code has not been engineered or reviewed for that use.

## 4. Operating the demo safely

- The demo page runs locally and works offline with scripted planners and
  recorded traces.
- The optional model server answers only on loopback and a private network
  range, and requires a bearer token that is never stored in the repository.
  Stop it after a demonstration (`demo/launch/EviBound-Demo-Stop.command`).

## 5. Human oversight

Policies, labels, freezes and release decisions were approved by the human
corpus owner, who signed off the task reviews before each corpus was frozen
(`artifacts/week8_preregistration.json`,
`artifacts/week11_v3_prereg_freeze.json`). Automatic checks and AI review
supported those decisions; they did not replace them.

The second extension (v3.1, the feedback ladder) used a machine-generated,
machine-checked corpus approved by the corpus owner. The owner defined the
research direction, authorized the protocol and confirmatory run, and completed
post-run human review of the task cards on 2026-11-26. The review is post hoc
and does not alter the frozen labels, counts or decisions; any resulting
exclusions would be reported in a sensitivity analysis
(`artifacts/v3_1_postrun_review.json`).

## 6. AI-assistance disclosure

AI coding assistants were used throughout this project, as the research
contract anticipated ("AI-assisted test-driven development/review").

| Activity | AI assistance | Human role |
|---|---|---|
| Code (simulator, guard, oracle, runners, analysis, tools, demo) | Implementation, refactoring, and unit tests drafted across six model families (**Claude**, **Gemini** / Antigravity, **ChatGPT / Codex**, **DeepSeek**, **Kimi**, **MiMo**) routed via `CC Switch` and `Magpie` under the owner's direction | Set requirements, reviewed behaviour and results, decided what was merged |
| Scenario corpora | Generators and independent checkers written with AI assistance | Reviewed and signed off the required task cards and rules |
| Protocols and preregistrations | Drafted with AI assistance | Defined hypotheses, endpoints, amendments and freezes; authorized each freeze |
| Experiment runs | Launched and monitored with AI assistance on the owner's lab GPU server | Authorized the runs and compute |
| Analysis and cross-vendor review | Statistics scripts written with AI assistance; independent cross-vendor audits by **Codex** (2026-11-03) and **Gemini / Neon** (integration, citation, and anti-degradation verification) | Decided how findings were handled (`docs/review_response_2026-11-03.md`) |
| Documentation, visualization & presentation | Report drafts, figure scripts, interactive primer HTML, and presentation video production assisted across Claude, Gemini/Antigravity, ChatGPT/Codex, DeepSeek, Kimi, and MiMo; presentation voice narration synthesized locally with open-weight `Qwen3-TTS-12Hz-1.7B` | Directed, reviewed, fact-checked against artifacts, and approved |
| Extensions (v3.1 feedback ladder, scaling, v4 / EviBound-T+ fusion) | Assistance with literature checks, corpus tooling, implementation, execution, and analysis | Defined the research direction, requested the attack battery, second-model, scale, and SimuHome fusion studies, authorized every protocol and run, completed post-run human review on 2026-11-26, and takes full responsibility for the output |

The models under test (`Qwen2.5-7B-Instruct` and `Qwen3-8B`) are experimental
subjects, not development assistants. No AI system served as ground truth:
outcomes come from deterministic oracles, with human oversight and cross-model
handoff logs (`HANDOFF.md` plus timestamped GitHub commits) as recorded above.

Any text submitted for assessment follows the course's own rules on AI use and
is disclosed there by its author.

## 中文摘要

- **范围。** 全部实验都在确定性的离线模拟器里做（2/4/6 设备受控环境、连续时间物理场景与未改源码的 17 类 Matter 设备 SimuHome）。不连接真实住宅、设备或账号，不收集个人数据，不调用付费或托管的模型 API。
- **结论的边界。** 结果只在声明物理变化率假设（$\rho \le \kappa$）、固定合成/SimuHome 任务与两款 7B–8B 端侧模型（`Qwen2.5-7B-Instruct`、`Qwen3-8B`）下成立；“零不安全后果”是在前提条件下的实证观察，不是无条件保证。守卫的可靠性以可信记录库、时钟、账本和提交路径为前提；读数“新鲜”不等于“当前为真”。
- **攻击材料。** 攻击只作用于模拟器内部数据，仓库里没有针对任何真实智能家居产品或服务的利用代码。不要把守卫、演示或规划器接到真实设备或账号上。
- **人工把关。** 策略、标签、冻结和发布均由负责人批准。v3.1（反馈阶梯）采用经负责人批准的程序生成与校验流程，由负责人确定研究方向并授权运行，且已于 2026-11-26 完成任务卡运行后人工审核（记录见 `artifacts/v3_1_postrun_review.json`）。该审核不改变已冻结的标签、数字或判定。
- **AI 协助披露。** 在负责人主导下，代码、协议草稿、分析脚本、图表、交互图解与答辩视频工程使用了六大模型家族协同辅助（**Claude、Gemini（含 Antigravity 与 Neon 独立审计）、ChatGPT / Codex、DeepSeek、Kimi、MiMo**，通过 `CC Switch` / `Magpie` 调度，并以 `HANDOFF.md` 与 GitHub 提交记录追踪），答辩视频旁白使用本地开源 `Qwen3-TTS-12Hz-1.7B` 合成。负责人负责研究方向、假设设定、实验授权、人工审核与最终把关。被测模型（`Qwen2.5-7B`、`Qwen3-8B`）是实验对象而非助手，判分由确定性判分器完成。提交给课程评分的文字按课程规定另行披露。
