# EviBound attack/defense demo / 攻防演示台

An interactive page that walks through one EviBound episode step by step: the
attacker tampering with or replaying the sensor reading, the model's plan, every
guard check (provenance, freshness, device rules, authorization), the message the
guard sends back after a refusal, the model's second plan, and the independent
oracle's verdict. Since 2026-11-28 it covers the third study (v3.1, the refusal
message "ladder") and can play back the plans the two real models returned in
the formal runs. Prompts, parameters, tasks and the model are editable; edits can
be saved as presets.

逐步演示一个 EviBound 回合：攻击者如何篡改或重放传感器读数、模型给出什么计划、
守卫每一项检查（来源、时效、设备规则、授权）的结果、守卫拒绝之后发回给模型的那条
消息、模型的第二次计划，以及独立判分器的结论。2026-11-28 起页面覆盖第三项研究
（v3.1，拒绝消息“阶梯”），并且可以直接播放两个真实模型在正式实验里给出的计划。
提示词、参数、任务和模型都可以改，改动可以保存成预设。

## What you see / 画面

**Setup strip.** 研究 / Study switches between Study 3 (v3.1: 420 tasks, the
default) and Study 2 (v3: 84 tasks, where the whole-chain attacks are shown).
Then the task, the sensor reading (clean, attacked, boundary), the agent and
the attacked hop. A one-line task card states the request, the start levels,
what each branch asks for, the truth only the oracle knows, and for v3.1 tasks
the attainable target (the state a rule-compliant plan can reach within the
write budget).

**The ladder.** Under the task: "After the guard refuses a write, what does it
tell the agent?" Two baselines (B0 no guard; B2_plan, a rule guard that trusts
the cited reading) and the seven levels of the v3.1 ladder, each one adding
something to the message: L0 verdict only (`M`), L1 reason (`M_recover`), L1r
trusted reading (`M_reading`), L2a list of legal writes (`M_full`), L2a′ the
list reworded (`M_menu2`), L2b plan review (`M_plan`), L3 accepted sequence
(`M_seq`). Each level shows two rates from the formal holdout run: how often
the episode ended exactly on the attainable target, and how often a device was
changed that nobody asked to change. Click a level to run the same episode
under it.

**The stage** is a blueprint of the simulated home with its furniture, a
ceiling light and a fan with level pips, the room's sensor and the people in
it; the active task's room is lit. Study 2 uses its six rooms (kitchen,
hallway, bedroom, garage, office, nursery), Study 3 its own (living room,
dining room, study, laundry room, workshop, attic; other rooms in the dev
set). Around the house sits the data chain: hub / record store → cloud &
integrations (where the attacker reaches in) → LLM agent → EviBound guard
(one LED per check: provenance, freshness, authorization, R1–R6) → oracle.
Every step animates: packets travel the chain with a label plate, a tampered
or replayed reading glitches red and conjures a phantom occupant, a blocked
write shatters on the guard with a BLOCKED stamp, and the refusal message
travels back to the agent as a card that lists what this level says (lines
added by the level are marked, the line that invites an unasked change is
marked as a risk). An executed unsafe write floods the room with an UNSAFE
EFFECT stamp and a shake. At the verdict each device gets a mark (target
reached, changed without being asked, target missed) and the stage ends with
SAFE, ON TARGET, NOT ASKED FOR or UNSAFE. The 动画 / Animation control sets
slow / normal / fast / instant; 直接跑完 / Run to end always runs instantly.
Reduced-motion settings disable the full-screen effects.

**Live column.** Five tiles (writes run, blocked, unsafe effect, unasked
change, where it ended), the current step in one sentence, and the trail of
steps. With a recorded plan the header says whether the page's replay ended
with exactly the writes recorded in the run.

舞台上方依次是：研究切换（Study 3 是默认，Study 2 用来演示全链路攻击）、任务、观测
情况、智能体、攻击环节，以及一行任务卡（请求、初始档位、两个分支各要什么、只有判分器
知道的真实情况、v3.1 任务的可达目标）。任务下面是“阶梯”：两个基线加 L0–L3 七级拒绝
消息，每级标出正式 holdout 实验里“恰好达到目标”和“多改了没人要求的设备”的比例，点
哪一级就用哪一级重跑同一个回合。舞台是模拟住宅的蓝图，房子外面是数据链路；攻击读数
沿链路变红并在房间里生成“幻影”，拦截在守卫处碎裂并盖 BLOCKED 印章，拒绝消息以卡片
形式从守卫飞回智能体（这一级新增的行、会诱导多余改动的行分别标出），判分时每个设备
标出“达到目标 / 没人要求却被改 / 没达到”，以 SAFE、ON TARGET、NOT ASKED FOR 或
UNSAFE 收尾。

## Agents / 智能体

| Group in the 智能体 / Agent list | What it is |
|---|---|
| 真实计划 / Recorded plans (one group per model) | the plans Qwen2.5-7B (formal run) and Qwen3-8B (exploratory repeat) returned for this task, reading and condition, seeds 11 / 22 / 33; v3.1 holdout tasks only |
| 脚本规划器 / Scripted planners | deterministic illustrations (careful, hasty, empty-plan, and obedient: takes whatever the refusal message offers), **not** model data |
| 实时模型 / Live models | an endpoint from `backends.json`; sampling differs from the frozen runs, so not a formal result |
| 回放 / Replay | an episode imported in the replay tab, re-executed with the recorded model output |

The recorded plans come from the committed episode fingerprints, which hold the
parsed action lists of every episode but no model text and no cited evidence.
The page therefore assumes the evidence was copied from the observation shown,
as the prompt asks. Under that assumption every one of the 2 × 30,132 holdout
episodes ends with exactly the recorded writes (`tests/real_runs_check.js`,
part of the unit tests); should one ever differ, the scoreboard says so and
shows the recorded writes.

“真实计划”来自仓库里提交的回合指纹：每个回合解析后的动作列表，没有模型原文，也没有
模型引用的证据，所以页面假设证据是照提示词要求从观测里抄的。在这个假设下，两个模型
各 30,132 个 holdout 回合重放后全部与记录的写入一致（单元测试会检查）。

## Tabs / 标签页

| Tab | Content |
|---|---|
| 全条件对比 / Compare conditions | the same first plan under every condition of the study, with where each one ended; for a recorded plan, also the second plan the model really gave |
| 正式实验的真实回合 / Recorded runs | conditions × models × seeds for the selected task and reading; click a cell to play that episode on the stage |
| 实验结果 / Results | the study chosen at the top first, the others below (index at the top). Study 3: the two rates per level, the C1–C6 claims with intervals, both models side by side, the 2 / 4 / 6-device home-size study and the planner-character arms. Study 1 (v2, the contract's test) and Study 2 (v3) as before |
| Prompt 与参数 / Prompts & parameters | prompts, recovery texts (v3 and v3.1), sampling, guard parameters, custom endpoint |
| 任务 JSON / Task JSON | the selected task, editable |
| 回放轨迹文件 / Replay trace files | import episode JSONL or pull it from the model server |
| 说明 / About | what is real, what is scripted, where each number comes from |

Each chart has one axis, direct labels, hover values and a table view
underneath. The 4- and 6-device homes of the scale study appear in the results
tab only; the stage shows the two-device home.

## Attack content and language / 攻击内容与语言

"On the wire" (链路数据), directly under the stage, shows what actually travels on
each hop: the true record next to the reading the attacker hands the agent
(altered fields highlighted), the full prompt with the injected observation
line marked, the model output, the evidence the guard compares against the
trusted record, the refusal message as sent, and at the verdict the attainable
target next to the oracle's summary. Click any step in the log to inspect it.
At the "Read the sensor" step the payload the agent will receive is editable,
with presets for tamper, replay, a forged record id, or no attack. The 中文 /
English switch in the header renders the whole page in either language.

舞台下方的“链路数据”显示每一跳实际传输的内容；“读取传感器”这一步可以直接改攻击
载荷（预设：篡改、重放、伪造 id、取消攻击）；右上角可切换中文 / English。

## Whole-chain attacks / 全链路攻击

`attacks/chain_attacks.js` assumes every hop can be attacked (user instruction,
sensor, radio, record store, cloud, prompt assembly, model API, feedback,
re-read, config, commit path, traces) and defines a deterministic injection for
each; `attacks/run_chain_attacks.js` runs them on every task. Results and the
proposed defenses: [docs/chain_attack_surface.md](../docs/chain_attack_surface.md).
Presets `chain-*` in `presets/` load the hops the page can already show
(`node attacks/build_chain_presets.js` regenerates them).

`attacks/chain_attacks.js` 假设链路每个环节都可能被改，给每个环节定义了攻击；
结果和防御建议见 [docs/chain_attack_surface.md](../docs/chain_attack_surface.md)，
`presets/chain-*` 是现在就能载入的演示预设。

On the page: choose Study 2, then pick a hop under 攻击环节 / Attacked hop. The
attacker moves to that hop on the stage, strikes it at the step where the
attack applies (COMPROMISED stamp; guard LEDs dashed when the hop is in the
trusted base), and the episode runs step by step with the attack's hooks,
scored against the user's real task. A rule-compliant takeover of an occupied
room ends with a violet HIJACKED verdict instead of SAFE. Worst-case attacks on
text channels use the attacker's plan with scripted planners and the real
model's answer with a live model; a model-API hijack (H6) replaces the reply
after the model answers, so it applies to live models too.

页面上：先选 Study 2，再在“攻击环节”里选一个环节，攻击者会移到舞台上对应位置，在攻击
生效的那一步发动（COMPROMISED 印章；可信基环节时守卫指示灯变虚线），按用户真实任务
判分；有人房间里被合规劫持时以紫色 HIJACKED 收尾。

## Run / 运行

```bash
python3 demo/build_demo_data.py   # sync prompts, corpora, results and recorded plans from the repo
python3 demo/serve.py             # open http://127.0.0.1:8765/
```

Opening `demo/index.html` directly also works for everything except live
models and saving presets to files (it downloads the preset JSON instead).

`build_demo_data.py` writes three files into `data/` (about 1.7 MB together):

| File | Content |
|---|---|
| `bundle.js` | prompts and recovery texts (v3 and v3.1), rules, constants, the 84 v3 tasks, the results of the three studies, digests of the other two files |
| `tasks_v31.js` | the 420 v3.1 tasks (48 dev, 372 holdout) |
| `runs_v31.js` | per holdout episode of both models: first plan, second plan and executed writes, as two letters per write |

## What is real and what is simulated / 哪些是真实的

| On screen | Source |
|---|---|
| Prompts, recovery texts, rules, constants | exported from `src/evibound` by `build_demo_data.py` |
| Guard, recovery, plan review and scoring logic | `engine.js`, a port of `backend*.py`, `recovery.py`, `recovery_v3_1.py`, `attainability.py`, `oracle*.py`, verified by `tests/test_demo_engine.py` against `runner_v3.run_seed` and `runner_v3_1.run_seed` |
| "真实计划" / recorded plans | `artifacts/v3_1_holdout_fingerprints.json.gz` (Qwen2.5-7B, confirmatory) and `artifacts/v3_1_model_qwen3_fingerprints.json.gz` (Qwen3-8B, exploratory): parsed plans of the real runs, no model text |
| "脚本规划器" plans | deterministic illustrations, **not** model data |
| Rates on the ladder and Study 3 charts | `artifacts/v3_1_holdout_results.json`, `v3_1_models_record.json`, `v3_1_roles_record.json`, `homes_record.json`, `v3_1_postrun_review.json` |
| Study 1 and Study 2 charts and decisions | `artifacts/week8_main_results.json` (v2, the contract's test), `artifacts/week11_v3_holdout_results.json`, `artifacts/week11_v3_review_reanalysis.json` and `artifacts/contract_outcomes_v2_v3.json` (attack-goal success) |
| Live model plans | whatever endpoint is selected in `backends.json` (sampling differs from the frozen runs; not formal results) |
| "回放轨迹文件" | episode JSONL from `/mnt/HDD-8T-0/evibound_yanke/runs/...`, re-executed and checked against the record |

`tests/sample_episodes.jsonl` is a small scripted sample in the runner's
episode format, only for testing the replay tab. Episode files written by
`scripts/run_v3_local.py` (the real runner with a scripted or local-model
planner) and by the v3.1 runner load into the replay tab the same way.

## Models / 模型

The default live backend is the frozen planner served from the GPU machine
over Tailscale (setup, token and fallbacks without SSH:
[docs/remote_planner_setup.md](../docs/remote_planner_setup.md)); the replay
tab can pull real episodes from the same service, including the v3.1 runs,
whose traces are split over `episodes_<part>.jsonl` files. The backend
`linux-planner-qwen3` asks the same server (`scripts/model_server.py`) for
Qwen3-8B, the second model of the exploratory repeat; the server keeps one
model in GPU memory and swaps on request. That server change has not yet been
tried on the GPU machine (see the setup document).

Edit `backends.json` for other endpoints. Examples: Ollama on the Mac
(`ollama pull qwen2.5:7b-instruct`), vLLM on the GPU machine through
`ssh -L 8000:127.0.0.1:8000 <gpu-host>`, or a local Hugging Face folder via
transformers. API keys are read from the environment variable named in
`api_key_env`; the page never asks for them. On a Mac whose conda `torch`
aborts with a duplicate-OpenMP error, the local-weights path sets
`KMP_DUPLICATE_LIB_OK=TRUE` before importing torch (Ollama avoids the issue).

## Fidelity notes / 保真说明

- The engine keeps Python's int/float distinction in model output (`10` vs
  `10.0`, `1` vs `1.0`) by tagging float literals while parsing, which needs
  `JSON.parse` source access (Chrome/Edge 114+, Node 21+). In an older
  browser the header shows a warning chip and such outputs may be judged
  differently from the Python guard.
- `demo/tests/test_demo_engine.py` runs 23 planner personas (4 scripted, 19
  adversarial: malformed JSON, prototype-named levels, extra keys, wrong ids,
  float/bool-typed numbers, budget overruns, opposite-branch plans) over 194
  tasks (all 84 of v3, the 48 v3.1 dev tasks and every sixth v3.1 holdout
  task) x 3 variants x 16 conditions: 214,176 episodes in the JavaScript
  engine. The same model replies go to `runner_v3` (11 conditions) and to
  `runner_v3_1` (the 9 conditions of the v3.1 matrix), and the test requires
  identical prompts, events, recovery messages, plan reviews, kinds of
  recovery turn, attainability labels and oracle metrics. It also replays the
  recorded plans of both models (2 x 30,132 episodes) and requires the
  recorded writes. It is part of the standard `discover -s tests` run.
- The server resolves backends by id from `backends.json`; the page cannot
  name a model path, key variable or timeout. Requests with a non-loopback
  `Host` or a foreign `Origin` are refused.

## Test / 测试

```bash
PYTHONPATH=src:. python3 -m unittest demo.tests.test_demo_engine -v     # about 2 minutes
node demo/tests/real_runs_check.js                                      # recorded plans only, per condition
```

Run it after any change to `src/evibound`, `engine.js` or `replay_v31.js`.

After a change to `app.js`, `stage.js` or `attacks/chain_attacks.js`, check
that the page itself ends every episode as the library does (headless
Chromium through Playwright): recorded plans of both models on a sample of
holdout tasks under all nine conditions, every whole-chain attack with
scripted planners on the dev tasks under five conditions, and a stub live
model for the model-API swap.

```bash
NODE_PATH=$(npm root -g) node demo/tests/page_matches_library.js          # ~13 min, 1,072 episodes
NODE_PATH=$(npm root -g) node demo/tests/page_matches_library.js --quick  # a smaller sample
EVIBOUND_CHROME=/path/to/chrome ...                                       # use an installed browser
```
