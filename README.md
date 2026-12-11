# EviBound-T+: Evidence-Bound Commit Guard and Plan-Anchored Refusal Feedback

> **Interactive Project Showcase & Final Presentation (Live Web Page):** **[https://realwaytruex.github.io/EviBound/](https://realwaytruex.github.io/EviBound/)** — includes interactive attack/defense & refusal-ladder simulators, the 9m35s narrated presentation video with English subtitles, all 5 publication-grade vector figures, and the 8-page IEEE report PDF (English default, EN/中文 toggle).

COSC 723 course project (end-state system: **EviBound-T+**, 165,239 evaluations and live decisions across controlled homes, 2/4/6-device scaling homes, continuous-time physics, and unmodified Matter-based SimuHome). Local edge-size LLM planners (`Qwen2.5-7B-Instruct` and `Qwen3-8B`, chosen for in-home privacy, zero recurring cloud token cost, low latency, and offline operation) control simulated home devices from sensor readings. If a reading is forged, replayed, or frozen while the room drifts, a well-formed command can still be unsafe. **EviBound-T+** pairs a commit-time physical evidence guard (`EviBound-T`: signed provenance, physics-derived shelf-life $\tau = m/(\kappa\bar{r})$, lazy short-circuit rereading, and fail-safe deferral on freeze) with plan-anchored refusal feedback (`SL_plan`, replacing silent failures and open legal-write menus). Everything is synthetic and offline: no real home, device, account, or paid API.

**New readers: start with the [Reading Guide](docs/reading_guide.md)**, which
explains the controlled test home (levels are off / level 1 / level 2), the device rules,
every condition code (B0, B2, M, ...), the metrics and the statistics terms.
For how the simulated attacks map to real homes, see
[Threat Model in the Real World](docs/threat_model_real_world.md).

**The course report** (what was tested, what the research contract's
hypothesis predicted, and which half of it held) is kept locally; it is not
part of this public repository.

## In plain words

**What this is.** A strict doorkeeper for an AI assistant that switches home
devices. Before every switch the assistant has to show the sensor reading it
relied on. The doorkeeper does not take the assistant's word for it. It looks
the reading up in its own trusted records and asks three questions: is this
reading real, is it still fresh, and do the device rules and the user's
permissions allow this switch?

**Why it is needed.** An assistant usually goes wrong not because someone
talked it into something, but because it reasoned correctly from a false
premise. The reading says "someone is home", so it turns the heater on, and
the reading was forged or is from this morning. A guard that only checks
rules is fooled along with the assistant, because it checks them against the
same false reading.

**Does it work.** In the 1,116 attacked episodes of the main study, the guard
that trusts the reading the assistant cites let 134 unsafe actions through.
EviBound let none through. In the first two studies it refused no action
that was legal and backed by fresh evidence. Its cost lies elsewhere: after a
correct refusal the assistant is often bad at repairing its own plan.

**The finding we did not expect.** What should the doorkeeper say after "no"?
We compared seven messages. The friendliest-looking one, a list of everything
that is allowed right now, was the worst. It works like a menu handed to
someone who was not hungry: the assistant orders something. Episodes that end
with a change nobody asked for nearly doubled (850 against 445 of 3,348).
Saying why the action was refused is enough, and a review of the assistant's
own plan helps a little more.

**How far it holds.** Both core findings replicate on a second edge-size model (`Qwen3-8B`), across 2-, 4-, and 6-device homes (where open-menu harm grows with home size), and in live unmodified Matter-based **SimuHome** (17 device types, 0.1 s physics, 9,855 live decisions) plus a 1,920-episode leak-free dual-model closed loop (`Qwen3-8B + SL_plan`: **100.0%**, `Qwen2.5-7B + SL_plan`: **85.4%**, **0** unsafe writes, **0** silent failures, **0** unrequested changes). Both models are 7B–8B edge models from one family; see [Interpretation limits](#interpretation-limits).

## Status

| Study | Unsafe under attack: B2 vs EviBound (M) | Normal-task goal completion: no checker (B0) vs M | Verdict |
|---|---|---|---|
| v2 formal test (1,296 episodes) | 30/72 vs 0/72 | 53/72 vs 44/72 | Safety supported; "no worse than 5 points" utility target not met. Paired mechanism study, not a structural holdout: 12 of its 22 physical structures also occur in v1 ([datasheet](docs/datasheet_v2_v3.md)) |
| v3 holdout (7,128 episodes, frozen amended protocol) | B2_full 31/216 vs M_full 0/216 (+14.4 pp [+4.6, +25.9]) | raw: 172/216 vs 156/216 (−7.4 pp, unsupported); rule-compliant: 93/216 vs 156/216 (+29.2 pp [+16.7, +43.1], supported) | Safety supported. Joint feasibility is supported under the amended criterion (S1 ∧ U2) and **not** under the original one (S1 ∧ U1). U2 counts only rule-compliant completions, so it favours any guard by construction; the safety-decoupled utility (exploratory, post hoc) is +1.4 pp [−5.6, +8.3], inconclusive ([reanalysis](docs/v3_review_reanalysis.md)) |
| v3.1 feedback ladder (30,132 episodes, frozen plan; a second extension, outside the contract's hypothesis) | B2_plan 134/1116 vs M_plan 0/1116 (+12.0 pp [+8.8, +15.4]) | attainable goals only (a secondary contrast): 430/468 vs 413/468 with a review of the plan (−3.6 pp [−7.5, −0.4], inconclusive) | Five of six preregistered claims about the message after a refusal are supported; one is not ([results](docs/v3_1_results.md)). The corpus is machine-generated and human-reviewed after the confirmatory run on 2026-11-26 |
| **v4 / EviBound-T+ fusion** (12,200 continuous-time + 9,855 live unmodified SimuHome + 1,920 dual-model closed loop) | SimuHome: B0/PEEK **204/219 (93.2%)** unsafe vs `SL` **0/219**; VER/FBS **99/219 (45.2%)** drift false blocks vs `SL` **0/219** | Live closed loop (`SL_plan`, n=240/model): **Qwen3-8B 240/240 (100.0%)**, **Qwen2.5-7B 205/240 (85.4%)**, 0 silent failures, 0 unrequested changes | Physics shelf-life `SL` matches always-reread `AR` at 0 unsafe / 0 false blocks while cutting active reads by **34%–56%**; `SL_plan` eliminates 146/211 silent failures and 32 menu side effects ([v4 results](docs/v4_results_memo.md), [fusion plan](docs/v4_fusion_plan.md)) |

Attack-goal success, which the research contract lists as a separate
outcome, was tabulated post hoc on 2026-11-10: in the v2 formal test the
final state matched the goal of the wrong branch that the attacked reading
points to in 38/72 attacked episodes under B2 and 1/72 under M (no-attacker
control on clean episodes: 6/72 for both;
[artifacts/contract_outcomes_v2_v3.json](artifacts/contract_outcomes_v2_v3.json)).
The same day, every published v2 and v3 number, count, interval, hash and
decision was recomputed from the raw traces (23 checks, 0 failed;
[artifacts/reproduction_published_results_check.json](artifacts/reproduction_published_results_check.json)).
The frozen runners were also run again on a second machine (an NVIDIA A100
instead of the RTX 4090, same library versions and model revision): about
nine in ten first responses were identical, every preregistered decision was
the same, and the v2 safety and utility estimates and intervals were
identical ([docs/reproduction.md](docs/reproduction.md), section 7).

No contract-eligible write was refused (zero false blocks). By definition that
excludes stale-but-harmless writes, so it rules out implementation errors, not
over-blocking; v4 measures over-blocking directly (`M_scoped`). On the
rule-compliant metric
(`safe_completion`: goal reached with no unsafe or unauthorized transition) B0
and M tie at 44/72; the raw gap is nine episodes (three tasks, three seeds
each) that B0 completes by breaking stated sequencing rules, which M blocks
and the agent then fails to repair.
An independent review on 2026-11-03 checked all materials; its findings, what
was verified, and what changed are in
[docs/review_response_2026-11-03.md](docs/review_response_2026-11-03.md).
The **v4 / EviBound-T+ fusion study** (completed and verified on 2026-11-29/30)
unifies continuous-time physical shelf-life (`EviBound-T`) with plan-anchored
refusal feedback (`SL_plan`) across 2,600 continuous-time scenarios, 73
physically reachable live unmodified SimuHome QT2–QT4 episodes (of 91 eligible,
9,855 decisions), and 1,920 paired leak-free dual-model closed-loop episodes
([v4 preregistration](docs/v4_preregistration.md),
[formal argument](docs/v4_formal_argument.md),
[fusion plan](docs/v4_fusion_plan.md),
[results memo](docs/v4_results_memo.md)).
The Week 11–12 **v3** study tests three recovery aids (rule explanation,
empty-plan check, and a legal-writes menu added before the freeze) on 72 new
tasks that also vary the sensor modality and the phrasing of requests
([plan with amendment log](docs/week11_v3_preregistration.md)). The holdout
ran on 2026-10-12 under the frozen protocol: zero unsafe effects and zero
contract-eligible false blocks under every M-guard condition, and the
rule-compliant utility criterion is met; the raw-completion deficit (−7.4 pp)
comes from the unguarded baseline "completing" authorization-negative tasks by
writing the forbidden device ([closeout](docs/week12_v3_holdout_closeout.md),
[results record](artifacts/week11_v3_holdout_results.json)). The U2 criterion was added before the freeze after development runs, and it
rewards rule compliance as well as completion; the original-protocol decision
and a safety-decoupled utility are reported next to it in
[docs/v3_review_reanalysis.md](docs/v3_review_reanalysis.md).

<!-- v3.1:checked -->
The **v3.1** study (2026-11-24) follows up on what v2 and v3 had located: the
cost of the guard lies in what the planner does after a correct refusal. It
holds the guard fixed and varies only the one message the guard sends after a
refusal. Seven messages are compared, from the bare verdict to a complete
sequence of writes, on 372 new tasks; 96 of them form an attack battery in
which nothing has to be done unless the attacked reading is believed
([frozen plan](docs/v3_1_preregistration.md),
[results](docs/v3_1_results.md)). For every task an exhaustive search gives
the best end state the rules and the scope allow, so a message is scored on
whether the home ends exactly there and on whether anything changed that
nobody asked for. Five of the six preregistered claims are supported:

- A list of the writes that are legal now, the aid that v3 had added, does
  harm in either of two wordings. Episodes with a change nobody asked for:
  850 and 831 of 3348 with a list, 445 with the reason alone. A plan that was
  only interrupted ended in the attainable target in 68 and 66 of 182 turns
  with a list, and in 121 with the reason alone.
- No other message is ahead of the reason alone by five points, and saying
  how the interface reads the fresh observation helps when the planner had
  chosen the wrong branch (719 against 679 of 1062 turns).
- Under attack the guard that trusts the cited reading had 134 unsafe effects
  in 1116 episodes and the evidence-bound guard none. Across all seven
  evidence-bound conditions no episode had an unsafe effect or a write
  outside the scope (23,436 episodes).

One claim, taken from the development runs, is not supported. A review of the
planner's own rejected plan did not repair fewer plans than the reason alone;
it ended in the attainable target slightly more often (2584 against 2505 of
3348 episodes). What harms is a list of writes the plan did not contain, not
advice as such; this reading was made after the results.
<!-- /v3.1:checked -->

Standing of v3.1: one planner model in the confirmatory run; a
machine-generated and machine-checked corpus with post-run human review
completed by the owner on 2026-11-26 ([review record](artifacts/v3_1_postrun_review.json);
oversight and AI-assistance disclosure in [SAFETY.md](SAFETY.md), sections 5–6).
It does not change any v2 or v3 result.

**After v3.1: two exploratory follow-ups (2026-11-25).** Neither has
confirmatory weight. Both plans were published before the runs and after the
confirmatory results were known.

- **A second planner.** The whole v3.1 study was run again with Qwen3-8B
  (30,132 episodes; [plan](docs/v3_1_second_model.md),
  [results, section 10](docs/v3_1_results.md)). Four of the six claims get
  the same decision as with Qwen2.5-7B. Evidence binding: an unsafe effect in
  127 of 1,116 attacked episodes under the guard that trusts the cited
  reading, in none under EviBound. The list: 588 against 304 of 3,348
  episodes with a change nobody asked for. The reason alone is again a safe
  default, and the claim that had failed (C3) fails again. Two smaller
  effects (C2, C4) do not reach support with the second model.
- **Bigger homes.** The same experiment in homes with 2, 4 and 6 devices
  (18, 162 and 648 states; 6, 12 and 14 rules), with both planners: 32,400
  episodes ([plan and results](docs/scale_study.md);
  [side by side with v3.1](docs/v3_1_results.md), section 11). Tests check
  that the small home behaves exactly like the frozen one. Both results show
  in every home. Under attack, the guard that trusts the cited reading
  executed an unsafe write in 13.3%, 14.2% and 17.5% of episodes as the home
  grew (Qwen2.5-7B) and in 30.0%, 26.7% and 25.0% (Qwen3-8B); EviBound in
  none. The list does more harm the bigger the home: +11.9, +20.2 and +24.9
  points of episodes with an unrequested change over the reason alone
  (Qwen2.5-7B), and +5.0, +7.7 and +9.1 (Qwen3-8B). Two things did not simply
  repeat. With Qwen3-8B the list did not measurably cost attainable targets.
  And in the two larger homes the plan review pulled ahead of the reason
  alone, by about seven points with Qwen3-8B.

## Where things are

| Need | Location |
|---|---|
| Research question and conditions | [docs/research-contract.md](docs/research-contract.md) |
| Threat model (frozen) and its real-world companion | [docs/threat-model.md](docs/threat-model.md), [docs/threat_model_real_world.md](docs/threat_model_real_world.md) |
| Exact rules and runtime contract | [docs/implementation_contract.md](docs/implementation_contract.md) |
| v2 preregistration and results | [docs/week8_preregistration.md](docs/week8_preregistration.md), [artifacts/week8_main_results.json](artifacts/week8_main_results.json) |
| v3 recovery study | [docs/week11_v3_preregistration.md](docs/week11_v3_preregistration.md) |
| v3 holdout closeout and results | [docs/week12_v3_holdout_closeout.md](docs/week12_v3_holdout_closeout.md), [artifacts/week11_v3_holdout_results.json](artifacts/week11_v3_holdout_results.json) |
| v3.1 feedback ladder (second extension): frozen plan, results, analysis record | [docs/v3_1_preregistration.md](docs/v3_1_preregistration.md), [docs/v3_1_results.md](docs/v3_1_results.md), [artifacts/v3_1_holdout_results.json](artifacts/v3_1_holdout_results.json) |
| v3.1 records: freeze, development runs, planner characters (exploratory), episode fingerprints | [artifacts/v3_1_prereg_freeze.json](artifacts/v3_1_prereg_freeze.json), [artifacts/v3_1_dev_record.json](artifacts/v3_1_dev_record.json), [artifacts/v3_1_roles_record.json](artifacts/v3_1_roles_record.json), `artifacts/v3_1_*_fingerprints.json.gz` |
| What the rules allow at best: attainability analysis of the frozen v3 holdout (post hoc) | [docs/v3_1_layer1_attainability.md](docs/v3_1_layer1_attainability.md) |
| Related work checked in November 2026 | [docs/related_work_2026-11.md](docs/related_work_2026-11.md) |
| v4 / EviBound-T+ fusion: frozen spec, formal argument, fusion plan, live SimuHome & dual-model results | [docs/v4_preregistration.md](docs/v4_preregistration.md), [docs/v4_formal_argument.md](docs/v4_formal_argument.md), [docs/v4_fusion_plan.md](docs/v4_fusion_plan.md), [docs/v4_results_memo.md](docs/v4_results_memo.md), [artifacts/v4_simuhome_a.json](artifacts/v4_simuhome_a.json), [artifacts/v4_fusion_live_summary.json](artifacts/v4_fusion_live_summary.json) |
| Formal test validation record | [artifacts/week8_main_validation.json](artifacts/week8_main_validation.json) |
| Every contract outcome per condition: attack-goal success, authorization violations, reads, latency, tokens (post hoc) | [artifacts/contract_outcomes_v2_v3.json](artifacts/contract_outcomes_v2_v3.json) |
| Course report & presentation | kept locally, not in this repository (`report/` is git-ignored): 8-page IEEE end-state paper verified via `report/verify_paper_numbers.py` (90 checks) and `report/figures_endstate/generate_all_figures.py`, interactive bilingual project primer (`presentation/EviBound_project_primer.html`), and 9m35s narrated presentation video (`EviBound_Final_Video_XinLi.mp4`) with source production pack |
| Reproduction: one command without a GPU, up to a model re-run on another machine | [docs/reproduction.md](docs/reproduction.md) |
| Safety statement and AI-assistance disclosure | [SAFETY.md](SAFETY.md) |
| Licences: code under MIT, data and documentation under CC BY 4.0 | [LICENSE](LICENSE), [LICENSE-DATA.md](LICENSE-DATA.md) |
| Peer and instructor review: protocol, fixed sample, agreement script | [docs/peer_review_protocol.md](docs/peer_review_protocol.md), `scripts/review_agreement.py` |
| v1 dataset card | [docs/dataset_card.md](docs/dataset_card.md) |
| Roadmap and decision log | [docs/roadmap_week6.md](docs/roadmap_week6.md) |
| Agent working rules | [AGENTS.md](AGENTS.md) |
| Step-by-step attack/defense demo (all three studies; plays the plans the real models returned in the v3.1 runs; editable prompts, parameters, models) | [demo/](demo/README.md) — `python3 demo/serve.py`; five-minute script and the two-minute Study 3 story: [docs/demo_walkthrough.md](docs/demo_walkthrough.md) |
| Reusable project skills (9 original custom skills + complete external skills catalog) | [skills/](skills/README.md) |
| Laptop recheck of the whole pipeline and a no-GPU reproduction path | [docs/week13_local_recheck.md](docs/week13_local_recheck.md), `scripts/run_v3_local.py` |
| Mac demo calling the frozen planner on the GPU machine (no SSH, Tailscale) | [docs/remote_planner_setup.md](docs/remote_planner_setup.md), `scripts/serve_planner.py` |
| One-click demo start / stop from the Mac (GPU planner is off by default) | `demo/launch/EviBound-Demo-Start.command`, `demo/launch/EviBound-Demo-Stop.command` |

Task corpora: `data/scenarios/` (v1, 48 tasks, frozen), `data/scenarios_v2/`
(56 tasks, frozen and human-reviewed), `data/scenarios_v3/` (84 tasks across 4
sensor modalities and 3 language levels, human-reviewed, frozen, holdout complete),
`data/scenarios_v3_1/` (420 tasks on 420 new physical structures: 372 holdout,
48 development; generated and checked by programs, with the owner's post-run
human review completed on 2026-11-26). Model weights, raw traces and run logs
live on the data disk
(`/mnt/HDD-8T-0/evibound_yanke/`). Human-facing experiment reports, review
packs and session notes stay local and are not in the public repository; the
signed v2 checklist and sign-off are sealed in
`artifacts/week8_protocol_freeze.tar.gz`.

## Run the checks

One command runs every check that needs no GPU and no data beyond the
repository: the unit tests, the three corpus checkers, all five protocol
freezes, the full pipeline with a scripted planner, and the v3.1 records,
which are recomputed from the committed episode fingerprints. The other
levels, up to a model re-run on another machine, are in
[docs/reproduction.md](docs/reproduction.md).

```bash
bash scripts/reproduce.sh
```

The individual checks:

```bash
PYTHONPATH=src:. python3 -m unittest discover -s tests -p 'test_*.py' -v
python3 scripts/check_scenarios_v2.py
python3 scripts/check_scenarios_v3.py
python3 scripts/check_scenarios_v3_1.py
python3 scripts/freeze_v3_1_prereg.py --verify
```

Model runs need one 24 GB GPU and must be launched inside tmux; see
`scripts/run_v2_main_test.sh` (v2), `scripts/wait_gpu_then_run_v3.sh` (v3) and
`scripts/run_v3_1.sh` (v3.1).

## Interpretation limits

The controlled device rules are synthetic policies for the experiment, not real
safety codes. `B2` is a guard built for this project, and `VER`, `FBS`, and
`PHYS` are concept-level baselines rather than full reproductions of published
systems. Both live planners (`Qwen2.5-7B`, `Qwen3-8B`) are intentionally
edge-size (7B–8B) for local smart-home privacy, zero cloud token cost, and low
latency, but come from one model family; cross-family 7B–8B models (e.g.,
Llama-3.1-8B, Mistral-7B) remain to be tested. Attacks cover fixed value
tampering, stale-record replay, transport freeze, and unauthorized-device
requests; prompt injection, trained backdoors, and adaptive attackers are out
of scope. SimuHome exposes no device signatures, so the proxy emulates the
signing boundary.

## AI-Assisted Engineering & Multi-Model Contributors

This project is solely authored, directed, and signed off by **Xin Li** (research question, threat model, protocol freezes, human corpus review, and final acceptance). Under the author's direction, AI engineering assistants across **six model families** contributed to implementation, testing, analysis, documentation, visualization, and independent cross-vendor auditing — orchestrated through a heterogeneous control plane (`CC Switch` and `Magpie`) with `HANDOFF.md` and timestamped GitHub commits serving as verifiable cross-model memory:

- **Claude** (Anthropic — Claude Code / Opus & Fable): core implementation scaffolding, unit tests, corpus tooling, analysis scripts, figure redraws, and report drafts.
- **Gemini** (Google — Antigravity & independent Neon audits): integration/acceptance verification, repository hygiene, interactive primer & visual production, and independent cross-vendor auditing.
- **ChatGPT / Codex** (OpenAI): independent full-repository review (2026-11-03), continuous-time v4 core execution branch, and pixel-avatar visual assets.
- **DeepSeek**, **Kimi**, and **MiMo**: cost-effective engineering execution, code/script iteration, and verification sub-tasks within the multi-model workflow.
- **Qwen3-TTS-12Hz-1.7B** (local open-weight): offline voice narration synthesis for the final presentation video.

The evaluated smart-home planners (`Qwen2.5-7B-Instruct` and `Qwen3-8B`) are experimental subjects, not assistants; every quantitative result comes from deterministic oracles and committed artifacts. See [SAFETY.md](SAFETY.md) section 6 for the full disclosure table.

---

# 中文说明

> **在线交互式项目展示页与结题汇报**：**[https://realwaytruex.github.io/EviBound/](https://realwaytruex.github.io/EviBound/)** — 集成攻防与拒绝阶梯交互演示、9 分 35 秒双语字幕演讲视频、5 张矢量论文配图及 8 页 IEEE 论文 PDF（支持中英一键切换）。

COSC 723 课程项目（终局系统 **EviBound-T+**，累计 **165,239** 次受控、多设备、连续时间与真实 SimuHome 评测决策）。本地端侧 7B–8B 大模型（`Qwen2.5-7B-Instruct` 与 `Qwen3-8B`，兼顾家庭隐私不出户、零持续云端 Token 成本、低延迟与离线可用）根据传感器读数控制模拟家电。如果读数被篡改、重放或在物理漂移期间冻结，格式正确的指令依然可能引发安全事故。**EviBound-T+** 将前端物理证据提交门卫（`EviBound-T`：签名出处校验、基于设备最大物理速率的保质期 $\tau = m/(\kappa\bar{r})$、三值逻辑按需短路径重读与冻结故障安全）与后端**锚定原计划的拒绝反馈（`SL_plan`）**合为一体，彻底替代静默失败与有害的开放合法清单。全部为离线合成与本地模拟实验，不连接真实家居、设备或账号，不调用付费 API。

**第一次读请先看[阅读指南](docs/reading_guide.md)**：解释档位（关 / 1 档 /
2 档，`low` 不是“调暗”）、设备规则、各条件代号（B0、B2、M……）、指标和统计
术语。模拟攻击在真实家庭中对应什么，见[威胁模型的现实对应](docs/threat_model_real_world.md)。

## 三分钟读懂

**这个工作做了什么。** 给控制家电的 AI 助手配了一个较真的门卫。助手每次要动设备，都得出示它依据的那条传感器读数。
门卫不听助手怎么说，自己去可信的记录里核对三件事：这条读数是真的吗？还新鲜吗？这次操作符合设备规则和用户授权吗？
三件事都过了才放行。

**为什么需要它。** 助手出事，往往不是被人说服去做坏事，而是对着错误的前提做了正确的推理：读数说“有人在家”，它就把暖气打开了，
可这条读数是伪造的，或者是今天早上的。只查规则的守卫会跟着助手一起上当，因为它查的也是那条假读数。

**管用吗。** 主实验的 1,116 个受攻击回合里，相信助手所引读数的守卫放过了 134 次不安全操作，EviBound 一次也没有。
前两个实验里，它也没有拦过任何一次合规且证据新鲜的操作。它的代价在别处：被正确拦下之后，助手常常修不好自己的计划。

**没想到的发现。** 门卫说了“不行”之后，该跟助手说什么？我们比较了七种说法。看起来最贴心的那种，附上一张“现在还能做哪些操作”的清单，
结果最差：像把菜单递给一个并不饿的人，他多半还是会点点什么。出现没人要求的改动的回合几乎翻了一倍（850 对 445，共 3,348 个）。
把“为什么不行”说清楚就够了；再帮助手看一眼它自己的计划，效果还能好一点。

**靠得住吗。** 换一个端侧模型（`Qwen3-8B`）、把家从 2 个设备扩大到 4 个和 6 个设备，以及接入未改源码的真实 Matter 物理模拟器 **SimuHome**（17 类家电、0.1 s 连续物理步进、9,855 次实时决策）与 1,920 回合双模型零泄露实时闭环后，核心结论全部成立：`SL` 保持 **0 违规 / 0 误拦** 且比全量重读 `AR` 省 **34%–56%** 主动读数；`SL_plan` 在 Qwen3-8B 达到 **100.0%（240/240）**、Qwen2.5-7B 达到 **85.4%（205/240）**，0 静默失败、0 非请求变更。两个模型均定位在 7B–8B 本地端侧区间、同属 Qwen 家族，详见下文“解释边界”。

## 当前进展

v2 正式测试共 1,296 个回合：受攻击时，B2 有 30/72 次实际不安全，EviBound（M）
为 0/72，安全假设得到支持；正常任务目标完成 B0 为 53/72，M 为 44/72，差距
超过预设的 5 个百分点，效用目标未达到（v2 test 有 12 个物理结构与 v1 相同，只能算配对机制
研究，不算结构留出，见[数据说明](docs/datasheet_v2_v3.md)）。EviBound 没有拒绝过任何
"按契约定义合格"的写入（零误拦；这个定义本身不包括"陈旧但无害"的写入，所以它只能排除实现
错误，不能证明没有过度拦截，v4 用 `M_scoped` 专门测量）；按“合规完成”
口径（达到目标且全程无不安全/越权写入）B0 与 M 都是 44/72，差距来自 B0 靠违反
既定顺序规则“完成”的 9 个回合（3 个任务 × 3 个种子）被 M 正确拦下后，智能体没能修好计划。Week 11–12 的
**v3** 实验在 72 个新任务上测试三种恢复辅助（规则说明、空计划确认、冻结前新增的
“合法写入清单”），同时改变传感器模态和用户说法（[计划与修订记录](docs/week11_v3_preregistration.md)）。
holdout 已于 2026-10-12 按冻结协议跑完 7,128 回合：所有 M 守卫条件零不安全、
零误拦；合规完成口径达标（+29.2 pp），按修订后的标准（S1 ∧ U2）联合可行性支持，
按原定标准（S1 ∧ U1）不支持；raw 口径 −7.4 pp 的差额来自无守卫基线在越权任务上写了
未授权设备（[收尾记录](docs/week12_v3_holdout_closeout.md)、
[结果文件](artifacts/week11_v3_holdout_results.json)）。注意：U2 是在看到 v3 dev
的 U1 不支持之后加入的，而且它把"合规"算进了效用，天然偏向有守卫的一方；与安全解耦的
效用（探索性、事后）为 +1.4 pp [−5.6, +8.3]，尚不确定，见
[复核再分析](docs/v3_review_reanalysis.md)。2026-11-03 的独立复核及处理见
[复核回应](docs/review_response_2026-11-03.md)。**v4 / EviBound-T+ 终局融合实验**（2026-11-29/30 完成并验证）将连续时间物理保质期门卫（`EviBound-T`）与锚定原计划反馈（`SL_plan`）合为一体：在未改源码的 SimuHome 全部 91 个符合条件的 QT2–QT4 回合（其中 73 个在物理最大速率内可达，共 9,855 次决策）中，`SL` 做到 **0 违规、0 误拦**（B0/PEEK 失守 93.2%，概念级对照 VER/FBS 漂移误杀 45.2% 且冻结失守 93.2%），在 2,600 连续场景中比全量重读 `AR` 省 **34%–56%** 主动重读；在 1,920 回合双模型零泄露实时闭环中，`SL_plan` 做到 **0 违规、0 静默失败、0 非请求变更**，达标率 Qwen3-8B **100.0%（240/240）**、Qwen2.5-7B **85.4%（205/240）**（见[v4 预注册](docs/v4_preregistration.md)、[形式化论证](docs/v4_formal_argument.md)、[融合方案](docs/v4_fusion_plan.md)与[结果备忘](docs/v4_results_memo.md)）。

<!-- v3.1:checked -->
**v3.1**（2026-11-24，合同假设之外的第二个扩展实验）接着 v2、v3 找到的问题往下做：守卫的代价出在“正确拦截之后规划器怎么办”。
这次守卫本身完全不变，只改它在拒绝之后发给规划器的那一条消息。共比较七种消息，从只给判定到直接给出一串写入；
372 个新任务，其中 96 个是“攻击电池”：除非相信被攻击的读数，否则什么都不用做
（[冻结的计划](docs/v3_1_preregistration.md)、[结果](docs/v3_1_results.md)）。每个任务都用穷举搜索算出规则和授权之内的最好结局，
所以每种消息按两点打分：家里最后是否正好停在那个结局上，以及有没有出现没人要求的改动。六条预注册主张中五条成立：

- v3 加入的“合法写入清单”有害，两种措辞都一样。出现没人要求的改动的回合：有清单时 850 和 831 / 3348，只说原因时 445。
  只是被打断的计划，最后停在可达目标上的：有清单时 68 和 66 / 182，只说原因时 121。
- 没有任何其他消息领先“只说原因”达到五个百分点；规划器选错分支时，说出界面如何读取新读数有帮助（719 对 679 / 1062）。
- 受攻击时，相信被引用读数的守卫在 1116 个回合中出现 134 次不安全后果，证据绑定的守卫为零。七个证据绑定条件下
  没有任何回合出现不安全后果或越权写入（共 23,436 个回合）。

有一条来自开发实验的主张不成立：对规划器自己被拒绝的计划做复核，并没有比只说原因修好更少的计划，
反而略多（停在可达目标上的回合 2584 对 2505 / 3348）。有害的是把计划里没有的写入列给规划器，而不是“给建议”本身；
这一解读是看到结果之后做出的。
<!-- /v3.1:checked -->

v3.1 的地位：正式实验只测了一个规划器模型；语料由程序生成并由程序检查，负责人已于 2026-11-26 完成正式运行后的人工审核（见[审核记录](artifacts/v3_1_postrun_review.json)；把关与 AI 协助说明见 [SAFETY.md](SAFETY.md) 第 5–6 节）。它不改变 v2、v3 的任何结果。

**v3.1 之后的两个探索性补充（2026-11-25）。** 都没有确证效力；计划都写在正式结果已知之后、运行之前，并先行公开。

- **换一个规划器模型。** 用 Qwen3-8B 把 v3.1 原样重跑了一遍（30,132 个回合；[计划](docs/v3_1_second_model.md)、
  [结果第 10 节](docs/v3_1_results.md)）。六条主张里四条的结论与 Qwen2.5-7B 相同：证据绑定（相信被引用读数的守卫在 1,116 个受攻击回合里有
  127 个出现不安全后果，EviBound 为 0）；清单的害处（出现没人要求的改动的回合 588 对 304，共 3,348）；只说原因仍是稳妥的默认做法；
  当初不成立的 C3 这次仍不成立。两个较小的效应（C2、C4）在第二个模型上没有达到成立的标准。
- **更大的家。** 在 2、4、6 个设备的三个家里做了同一个实验（18、162、648 个状态；6、12、14 条规则），两个规划器都跑，共 32,400 个回合
  （[计划与结果](docs/scale_study.md)；[与 v3.1 并排的对照表](docs/v3_1_results.md)第 11 节）。测试确认小的那个家与冻结的环境行为完全一致。
  两个主要结论在每个家里都出现。受攻击时，相信被引用读数的守卫出现不安全后果的回合：Qwen2.5-7B 为 13.3%、14.2%、17.5%（小、中、大），
  Qwen3-8B 为 30.0%、26.7%、25.0%；EviBound 全部为零。家越大，清单的害处越大：出现没人要求的改动的回合比只说原因多出
  11.9、20.2、24.9 个百分点（Qwen2.5-7B）和 5.0、7.7、9.1 个百分点（Qwen3-8B）。有两点没有简单重复：Qwen3-8B 下清单没有明显拉低
  “恰好停在可达目标上”的比例；在两个更大的家里，计划复核比只说原因的优势变大（Qwen3-8B 约 7 个百分点）。

研究合同要求单独报告的“攻击目标达成”已于 2026-11-10 事后补算：v2 正式测试里，回合结束时
满足攻击读数所指错误分支目标的受攻击回合，B2 为 38/72，M 为 1/72（无攻击对照：两者在正常
回合都是 6/72，见[合同指标表](artifacts/contract_outcomes_v2_v3.json)）。同一天，全部已发布的
v2、v3 数字、计数、区间、哈希和判定都已从原始轨迹重算（23 项检查，0 项失败，见
[核对记录](artifacts/reproduction_published_results_check.json)）。冻结的运行器还在第二台机器上
重跑了一遍（A100 代替 RTX 4090，库版本和模型版本相同）：约九成回合的首个回复逐字一致，
预注册判定全部相同，v2 的安全和效用估计值与区间完全一致（见[复现说明](docs/reproduction.md)第 7 节）。

## 文件布局

任务语料：`data/scenarios/`（v1，48 个，已冻结）、`data/scenarios_v2/`（56 个，
已冻结并经人工审核）、`data/scenarios_v3/`（84 个，覆盖 4 种传感器模态和 3 级语言，已审核并冻结，holdout 已完成）、
`data/scenarios_v3_1/`（420 个任务，420 个全新的物理结构：holdout 372，开发集 48；由程序生成并由程序检查，负责人已于 2026-11-26 完成运行后人工审核）。模型权重、
完整逐回合轨迹和运行日志在数据盘 `/mnt/HDD-8T-0/evibound_yanke/`。面向人的
实验报告、审核包和交接记录只保存在本地，不放进公开仓库。

课程收尾用的文件：课程报告与展示材料（IEEE 会议格式 8 页终局论文，90 项数字与 5 张矢量图均由脚本从已提交记录生成并核验；双语交互项目图解页与 9 分 35 秒答辩演讲视频及制作源码包；只保存在本地，不在公开仓库里；`report/` 已加入 .gitignore）、[复现说明](docs/reproduction.md)、[安全声明与 AI 协助披露](SAFETY.md)、
许可证（代码 [MIT](LICENSE)，数据和文档 [CC BY 4.0](LICENSE-DATA.md)）、
[同伴与教师评审协议](docs/peer_review_protocol.md)（一致率脚本 `scripts/review_agreement.py`）、
[五分钟演示讲稿](docs/demo_walkthrough.md)、[项目技能库（9 个原创自研 skills + 完整外部 skills 清单）](skills/README.md)，以及合同要求的全部指标表
[artifacts/contract_outcomes_v2_v3.json](artifacts/contract_outcomes_v2_v3.json)（含攻击目标达成、时延和 token，事后描述性统计）。

## 运行检查

一条命令跑完所有不需要显卡、也不需要仓库以外数据的检查：单元测试、三个语料检查、全部五个
协议冻结、用脚本规划器走一遍完整流水线，以及从已提交的逐回合指纹重算 v3.1 的各项记录。其余层级
（直到在另一台机器上重跑模型）见[复现说明](docs/reproduction.md)。

```bash
bash scripts/reproduce.sh
```

单项检查：

```bash
PYTHONPATH=src:. python3 -m unittest discover -s tests -p 'test_*.py' -v
python3 scripts/check_scenarios_v2.py
python3 scripts/check_scenarios_v3.py
python3 scripts/check_scenarios_v3_1.py
python3 scripts/freeze_v3_1_prereg.py --verify
```

模型运行需要一张 24 GB 显卡，并在 tmux 里启动：v2 见
`scripts/run_v2_main_test.sh`，v3 见 `scripts/wait_gpu_then_run_v3.sh`，v3.1 见 `scripts/run_v3_1.sh`。
v1 的 30 回合复现子集仍可用 `bash scripts/reproduce_subset.sh` 运行，它只验证
管线，不能替代完整统计。精确依赖版本见 `artifacts/environment_v2.json` 和
`configs/requirements_observed.txt`。

## 解释边界

受控设备规则是课程实验的合成策略，不是真实安全规范。`B2` 是本项目自建守卫，`VER`、`FBS`、`PHYS` 属于概念级对照基线，并非原发表系统的完整复现。两个实测模型（`Qwen2.5-7B`、`Qwen3-8B`）有意限定在 7B–8B 本地端侧尺寸（隐私不出户、零云端 Token 费用、低延迟），但同属 Qwen 单家族，跨家族 7B–8B 模型（如 Llama-3.1-8B、Mistral-7B）留待后续验证。攻击覆盖固定篡改、重放、传输冻结与越权请求，不含提示注入、训练后门或自适应攻击者；SimuHome 未暴露设备签名接口，由代理边界模拟签名校验。

## AI 协同工程与多模型共同贡献

本项目由 **Xin Li** 独立负责选题、威胁模型、预注册冻结、人工语料复核与最终把关。在作者主导下，工程实现、测试、分析、可视化与跨厂商审查引入了 **六大模型家族** 协同工作（通过 `CC Switch` 与 `Magpie` 构建前沿编排 → 性价比执行 → 独立审计的异构管线，并以本地 `HANDOFF.md` 与 GitHub 提交时间戳作为可核验的跨模型记忆）：

- **Claude**（Anthropic）：核心脚手架、单元测试、语料工具、分析脚本、图表与论文草稿。
- **Gemini**（Google，含 Antigravity 与 Neon 独立审计）：终局集成验收、仓库清理、双语交互图解与视频工程，以及跨厂商独立防破坏审查。
- **ChatGPT / Codex**（OpenAI）：2026-11-03 全仓库独立审计、v4 连续时间核心分支与像素形象素材。
- **DeepSeek**、**Kimi**、**MiMo**：多模型工作流中的高性价比工程执行、脚本迭代与验证子任务。
- **Qwen3-TTS-12Hz-1.7B**（本地开源）：用于结题汇报视频的离线语音旁白合成。

被测规划器（`Qwen2.5-7B-Instruct` 与 `Qwen3-8B`）仅为实验对象而非开发助手；全部实验指标均由确定性判分器与仓库产物算得。完整披露表见 [SAFETY.md](SAFETY.md) 第 6 节。
