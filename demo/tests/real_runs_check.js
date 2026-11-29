// Replay the plans the real planners returned in the v3.1 holdout runs (demo/data/runs_v31.js, built from
// the committed fingerprints) through demo/engine.js and count how many episodes end with exactly the
// recorded writes. A fingerprint holds the parsed action lists but not the evidence the model cited, so the
// replay assumes the evidence was copied from the observation, as the prompt asks. Episodes where the
// model did not do that cannot be reproduced; the page marks them and shows the recorded writes instead.
// Usage: node real_runs_check.js [--json] [folder with bundle.js, tasks_v31.js, runs_v31.js]
"use strict";
const path = require("path");
const fs = require("fs");
const vm = require("vm");
const E = require(path.join(__dirname, "..", "engine.js"));

const args = process.argv.slice(2);
const asJson = args.includes("--json");
const dir = args.find((a) => !a.startsWith("--")) || path.join(__dirname, "..", "data");
const ctx = { window: {} };
for (const name of ["bundle.js", "tasks_v31.js", "runs_v31.js"]) vm.runInNewContext(fs.readFileSync(path.join(dir, name), "utf8"), ctx);
const D = ctx.window.EVIBOUND_DATA, TASKS = ctx.window.EVIBOUND_TASKS_V31, RUNS = ctx.window.EVIBOUND_RUNS_V31;
const R = require(path.join(__dirname, "..", "replay_v31.js"));

const byId = new Map(TASKS.map((t) => [t.task_id, t]));
const report = {};
for (const [key, model] of Object.entries(RUNS.models)) {
  const stat = { name: model.name, episodes: 0, reproduced: 0, by_condition: {}, examples: [] };
  for (const [taskId, cells] of Object.entries(model.tasks)) {
    const scenario = byId.get(taskId);
    RUNS.variants.forEach((variant, vi) => RUNS.seeds.forEach((seed, si) => {
      RUNS.conditions.forEach((condition, ci) => {
        const rec = R.recorded(RUNS, key, taskId, variant, seed, condition);
        const ep = R.replay(E, D.prompts, scenario, variant, condition, rec);
        const c = stat.by_condition[condition] = stat.by_condition[condition] || { episodes: 0, reproduced: 0 };
        stat.episodes += 1; c.episodes += 1;
        if (ep.reproduced) { stat.reproduced += 1; c.reproduced += 1; }
        else if (stat.examples.length < 5) stat.examples.push({ taskId, variant, seed, condition, recorded: rec, replayed: ep.writes });
      });
    }));
  }
  if (stat.episodes !== model.episodes) throw new Error(`${key}: ${stat.episodes} episodes replayed, ${model.episodes} recorded`);
  report[key] = stat;
}
if (asJson) process.stdout.write(JSON.stringify(report) + "\n");
else for (const [key, s] of Object.entries(report)) {
  console.log(`${key} (${s.name}): ${s.reproduced} of ${s.episodes} episodes reproduce the recorded writes (${(100 * s.reproduced / s.episodes).toFixed(2)}%)`);
  for (const [c, v] of Object.entries(s.by_condition)) console.log(`  ${c.padEnd(10)} ${v.reproduced}/${v.episodes}`);
  for (const ex of s.examples) console.log("  differs:", JSON.stringify(ex));
}
