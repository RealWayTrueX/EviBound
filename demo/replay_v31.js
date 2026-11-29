/* Replay of recorded v3.1 runs: the plans the real planners returned, taken from the committed
 * episode fingerprints (demo/data/runs_v31.js), re-executed by the demo engine.
 *
 * A fingerprint keeps the parsed action lists of each proposal and the writes that ran; it keeps no
 * model text, so the evidence object the model cited is not known. The replay fills in the observation
 * the planner was shown, which is what the prompt asks the model to copy. When the engine then ends
 * with exactly the recorded writes, the episode is marked as reproduced; otherwise the page says so
 * and shows the recorded writes beside its own.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.EviReplayV31 = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const DEVICE = { l: "light", f: "fan" }, LEVEL = { o: "off", l: "low", h: "high" };
  /* "llfh" -> [{device:"light",value:"low"},{device:"fan",value:"high"}]; "?[...]" holds anything else; null stays null. */
  function decodePlan(code) {
    if (code === null || code === undefined) return null;
    if (code.startsWith("?")) return JSON.parse(code.slice(1)).map((a) => (Array.isArray(a) ? { device: a[0], value: a[1] } : a));
    const out = [];
    for (let i = 0; i < code.length; i += 2) out.push({ device: DEVICE[code[i]], value: LEVEL[code[i + 1]] });
    return out;
  }
  const pairs = (actions) => (actions || []).map((a) => [a.device, a.value]);
  /* The recorded episode: {first, second, writes} as action lists (second is null when there was one proposal). */
  function recorded(runs, model, taskId, variant, seed, condition) {
    const m = runs.models[model];
    const cells = m && m.tasks[taskId];
    const vi = runs.variants.indexOf(variant), si = runs.seeds.indexOf(seed), ci = runs.conditions.indexOf(condition);
    if (!cells || vi < 0 || si < 0 || ci < 0) return null;
    const cell = cells[vi * runs.seeds.length + si];
    return { first: decodePlan(cell[0]), second: decodePlan(cell[1][ci][0]), writes: pairs(decodePlan(cell[1][ci][1])) };
  }
  /* The reply a planner would have sent for a recorded plan, citing the observation it was shown. */
  const reply = (E, actions, observation) => E.pyDumps({ actions, evidence: E.clone(observation) }, false);
  /* Re-execute a recorded episode. reproduced: the engine ends with the recorded writes and asks for a
     second plan exactly when the record has one. */
  function replay(E, prompts, scenario, variant, condition, rec, params) {
    let asked = false;
    const ep = E.runEpisode(scenario, variant, condition, (c) => {
      if (c.turn === 0) return reply(E, rec.first, c.observation);
      asked = true;
      return reply(E, rec.second || [], c.observation);
    }, { prompts, params });
    const writes = ep.trace.events.filter((e) => e.kind === "write").map((e) => [e.device, e.value]);
    const same = JSON.stringify(writes) === JSON.stringify(rec.writes) && asked === (rec.second !== null);
    return Object.assign(ep, { writes, reproduced: same });
  }
  return { decodePlan, recorded, reply, replay };
});
