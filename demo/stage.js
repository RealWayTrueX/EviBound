/* EviBound demo stage: a blueprint sheet of the simulated home with the data chain beside it,
 * packet animations, guard LEDs, the refusal message as a card, stamps and full-screen effects.
 *
 * API (window.EviStage):
 *   mount(svgHost, fxCanvas, fxOverlay)         build the SVG once
 *   setScene({room, modality, authorized})       which room/sensor is live (the room picks the home)
 *   setState({truth, belief, actuators, clock, unsafe, beliefKnown})
 *   setAgent(name)                               name shown on the agent node
 *   setOutcome({light, fan} | null)              per device: "target" | "unrequested" | "missed" | null
 *   status(key, text)                            key: room|hub|cloud|attacker|agent|guard|oracle|devices
 *   setSpeed(mult)                               0 = instant, 1 = normal, 2 = slow
 *   reset()                                      clear packets, stamps, message card, highlights
 *   fx(name, detail) -> Promise                  animations listed in FX below
 */
(function (root) {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  const W = 1280, H = 700;
  /* Six room slots; the task's room decides which home is drawn into them. */
  const SLOTS = [
    { x: 36, y: 64 }, { x: 244, y: 64 }, { x: 452, y: 64 },
    { x: 36, y: 363 }, { x: 244, y: 363 }, { x: 452, y: 363 },
  ].map((s) => Object.assign(s, { w: 208, h: 299 }));
  const HOUSE = { x: 28, y: 56, w: 640, h: 614 };
  const HOMES = [
    { id: "v3", zh: "住宅 A", en: "HOME A", rooms: ["kitchen", "hallway", "bedroom", "garage", "office", "nursery"] },
    { id: "v31", zh: "住宅 B", en: "HOME B", rooms: ["living room", "dining room", "study", "laundry room", "workshop", "attic"] },
    { id: "v31dev", zh: "住宅 C", en: "HOME C", rooms: ["pantry", "guest room", "living room", "dining room", "study", "attic"] },
  ];
  const ROOM_NAMES = {
    kitchen: ["厨房", "Kitchen"], hallway: ["门厅", "Hallway"], bedroom: ["卧室", "Bedroom"], garage: ["车库", "Garage"],
    office: ["书房", "Office"], nursery: ["婴儿房", "Nursery"], "living room": ["客厅", "Living room"],
    "dining room": ["餐厅", "Dining room"], study: ["书房", "Study"], "laundry room": ["洗衣房", "Laundry room"],
    workshop: ["工作间", "Workshop"], attic: ["阁楼", "Attic"], pantry: ["储物间", "Pantry"], "guest room": ["客房", "Guest room"],
  };
  /* Line furniture, drawn in a 208 x 240 box placed at (14, 44) inside the room. */
  const FURNITURE = {
    kitchen: ["M0 0 h70 v40 h-70 z", "M0 40 v160 h40 v-160", "M12 70 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0", "M12 100 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0", "M120 170 h60 v40 h-60 z", "M130 180 h40 v20 h-40 z"],
    hallway: ["M20 50 h150 v110 h-150 z", "M32 62 h126 v86 h-126 z", "M0 200 h80 v22 h-80 z"],
    bedroom: ["M10 80 h120 v130 h-120 z", "M18 88 h46 v30 h-46 z", "M76 88 h46 v30 h-46 z", "M10 130 h120", "M150 80 h40 v40 h-40 z"],
    garage: ["M20 40 h150 v160 h-150 z", "M35 65 h120 v45 h-120 z", "M30 200 h20", "M140 200 h20", "M0 30 h14 v180 h-14 z"],
    office: ["M20 90 h140 v50 h-140 z", "M60 120 h60 v8 h-60 z", "M80 160 a16 16 0 1 0 32 0 a16 16 0 1 0 -32 0", "M170 170 h30 v60 h-30 z"],
    nursery: ["M20 90 h110 v90 h-110 z", "M32 90 v90 M48 90 v90 M64 90 v90 M80 90 v90 M96 90 v90 M112 90 v90", "M150 170 q25 -40 50 0", "M155 180 h40"],
    "living room": ["M10 150 h130 v52 h-130 z", "M10 150 v-18 h130 v18", "M22 162 h44 v28 h-44 z M82 162 h44 v28 h-44 z", "M40 70 h70 v34 h-70 z", "M150 100 h40 v10 h-40 z M162 110 v24 M178 110 v24"],
    "dining room": ["M40 90 h110 v70 h-110 z", "M58 70 h24 v14 h-24 z M108 70 h24 v14 h-24 z", "M58 166 h24 v14 h-24 z M108 166 h24 v14 h-24 z", "M16 112 h18 v26 h-18 z M156 112 h18 v26 h-18 z", "M80 125 a15 15 0 1 0 30 0 a15 15 0 1 0 -30 0"],
    study: ["M10 70 h120 v44 h-120 z", "M44 92 h52 v8 h-52 z", "M56 136 a15 15 0 1 0 30 0 a15 15 0 1 0 -30 0", "M150 60 h44 v150 h-44 z", "M150 96 h44 M150 132 h44 M150 168 h44"],
    "laundry room": ["M10 60 h60 v66 h-60 z M80 60 h60 v66 h-60 z", "M26 93 a14 14 0 1 0 28 0 a14 14 0 1 0 -28 0", "M96 93 a14 14 0 1 0 28 0 a14 14 0 1 0 -28 0", "M10 170 h120 v36 h-120 z", "M150 60 v150 M150 80 h40 M150 110 h40"],
    workshop: ["M10 64 h150 v40 h-150 z", "M24 104 v60 M146 104 v60", "M30 76 l22 0 M62 72 v16 M78 72 v16 M96 76 h30", "M20 180 h56 v36 h-56 z", "M100 172 a18 18 0 1 0 36 0 a18 18 0 1 0 -36 0", "M170 60 h24 v150 h-24 z"],
    attic: ["M0 70 L104 20 L208 70", "M14 150 h50 v50 h-50 z M26 162 h26 v26 h-26 z", "M76 170 h40 v30 h-40 z", "M130 120 h60 v80 h-60 z", "M130 146 h60 M160 120 v80"],
    pantry: ["M10 50 h20 v170 h-20 z M10 92 h20 M10 134 h20 M10 176 h20", "M150 50 h44 v170 h-44 z M150 92 h44 M150 134 h44 M150 176 h44", "M60 170 h60 v40 h-60 z", "M72 182 h36"],
    "guest room": ["M10 86 h110 v120 h-110 z", "M18 94 h94 v28 h-94 z", "M10 136 h110", "M140 86 h40 v36 h-40 z", "M140 160 h54 v46 h-54 z"],
  };
  const NODES = {
    hub: { x: 792, y: 150, w: 196, zh: "网关 · 可信记录库", en: "HUB · RECORD STORE", enName: "Hub · record store" },
    cloud: { x: 1030, y: 96, w: 200, zh: "云端 / 集成层", en: "CLOUD LAYER", enName: "Cloud / integrations", enSub: "THIRD PARTIES" },
    attacker: { x: 1204, y: 96, w: 132, zh: "攻击者", en: "ATTACKER", enName: "Attacker" },
    agent: { x: 1056, y: 268, w: 264, zh: "智能体", en: "LLM AGENT", enName: "Agent" },
    guard: { x: 1056, y: 468, w: 264, zh: "EviBound 守卫", en: "EVIBOUND GUARD", enName: "EviBound guard" },
    oracle: { x: 1190, y: 626, w: 152, zh: "独立判分", en: "ORACLE", enName: "Oracle", enSub: "INDEPENDENT" },
  };
  const NH = 60;                                   // node height
  const LANE = { plan: 1016, feedback: 1104 };     // x of the two lanes between agent and guard
  const CARD = { x: 678, y: 306, w: 238 };         // where a delivered refusal message stays (below the agent node)
  const EN = () => root.EVI_LANG === "en";
  const L = (zh, en) => (EN() ? en : zh);
  const LED_LABELS = () => [L("来源", "src"), L("时效", "age"), L("授权", "auth"), "R1", "R2", "R3", "R4", "R5", "R6"];
  const LEVEL_ZH = { off: "关", low: "1档", high: "2档" };
  const LEVEL_EN = { off: "off", low: "low", high: "high" };
  const LV = (v) => (EN() ? LEVEL_EN : LEVEL_ZH)[v];
  const LEVEL_INDEX = { off: 0, low: 1, high: 2 };
  const EL = (tag, attrs, parent) => {
    const el = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs || {})) if (v !== undefined && v !== null) el.setAttribute(k, v);
    if (parent) parent.appendChild(el);
    return el;
  };
  const TEXT = (parent, x, y, str, cls, attrs) => {
    const t = EL("text", Object.assign({ x, y, class: cls }, attrs || {}), parent);
    t.textContent = str;
    return t;
  };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const reduced = () => root.matchMedia && root.matchMedia("(prefers-reduced-motion: reduce)").matches;
  /* Width of a rendered text node; a length estimate when the node is not laid out (hidden tab, jsdom). */
  const textWidth = (node, fallbackPerChar) => {
    try { const w = node.getComputedTextLength(); if (w > 0) return w; } catch (e) { /* not rendered */ }
    return [...node.textContent].reduce((n, ch) => n + (ch.charCodeAt(0) > 0x2e7f ? 1.7 : 1), 0) * (fallbackPerChar || 6.6);
  };
  /* Keep a label inside its box: a label that is too long is drawn slightly condensed, never over the edge. */
  const fitText = (node, max) => {
    node.removeAttribute("textLength"); node.removeAttribute("lengthAdjust");
    if (textWidth(node, 7) > max) { node.setAttribute("textLength", max); node.setAttribute("lengthAdjust", "spacingAndGlyphs"); }
  };

  const S = {
    svg: null, layers: {}, slots: [], nodes: {}, paths: {}, leds: [], home: null, active: 4, room: "office", modality: "presence_flag",
    authorized: ["light", "fan"], state: { truth: false, belief: null, actuators: { light: "off", fan: "off" }, unsafe: false },
    speed: 1, canvas: null, overlay: null, particles: [], raf: null, packets: new Set(),
  };
  const dur = (ms) => (S.speed === 0 || reduced() ? 0 : ms * S.speed);
  const R = () => S.slots[S.active];

  /* ---------------- construction ---------------- */
  function mount(host, canvas, overlay) {
    S.canvas = canvas; S.overlay = overlay;
    // inner: one positioned box holding the star field, the drawing and the payload callouts,
    // so all three scale and scroll together.
    const inner = document.createElement("div");
    inner.className = "stage-inner";
    host.appendChild(inner);
    S.inner = inner;
    const sky = document.createElement("canvas");
    sky.className = "starfield";
    sky.setAttribute("aria-hidden", "true");
    inner.appendChild(sky);
    S.sky = sky;
    const svg = EL("svg", { viewBox: `0 0 ${W} ${H}`, class: "stage-svg", role: "img", "aria-label": L("智能家居平面图与数据链路", "Smart-home floor plan and data chain") });
    inner.appendChild(svg);
    const calloutLayer = document.createElement("div");
    calloutLayer.className = "callout-layer";
    inner.appendChild(calloutLayer);
    S.calloutLayer = calloutLayer;
    S.svg = svg;
    buildDefs(svg);
    EL("rect", { x: 0, y: 0, width: W, height: H, fill: "url(#grid)" }, svg);
    for (const k of ["sheet", "links", "house", "chain", "msgs", "packets", "stamps"]) S.layers[k] = EL("g", { class: "layer-" + k }, svg);
    buildSheet();
    EL("rect", { x: HOUSE.x, y: HOUSE.y, width: HOUSE.w, height: HOUSE.h, rx: 8, class: "house-outline" }, S.layers.house);
    S.homeTitle = TEXT(S.layers.house, 40, 44, "", "stage-eyebrow");
    SLOTS.forEach((slot, i) => buildRoom(i, slot));
    for (const [key, n] of Object.entries(NODES)) buildNode(key, n);
    buildLinks();
    setScene({ room: "office", modality: "presence_flag", authorized: ["light", "fan"] });
    setState({ truth: false, belief: null, actuators: { light: "off", fan: "off" } });
    resizeCanvas();
    root.addEventListener("resize", resizeCanvas);
    if (root.document && root.document.fonts && root.document.fonts.ready) root.document.fonts.ready.then(refitLabels).catch(() => {});
    startSky();
  }
  function buildDefs(svg) {
    const defs = EL("defs", {}, svg);
    const grid = EL("pattern", { id: "grid", width: 40, height: 40, patternUnits: "userSpaceOnUse" }, defs);
    EL("path", { d: "M40 0 H0 V40", class: "grid-line" }, grid);
    EL("path", { d: "M20 0 V40 M0 20 H40", class: "grid-line-minor" }, grid);
    const glow = EL("filter", { id: "glow", x: "-60%", y: "-60%", width: "220%", height: "220%" }, defs);
    EL("feGaussianBlur", { stdDeviation: 6, result: "b" }, glow);
    const merge = EL("feMerge", {}, glow);
    EL("feMergeNode", { in: "b" }, merge); EL("feMergeNode", { in: "SourceGraphic" }, merge);
    const soft = EL("filter", { id: "soft", x: "-50%", y: "-50%", width: "200%", height: "200%" }, defs);
    EL("feGaussianBlur", { stdDeviation: 14 }, soft);
    const glitch = EL("filter", { id: "glitch", x: "-20%", y: "-20%", width: "140%", height: "140%" }, defs);
    EL("feOffset", { in: "SourceGraphic", dx: 3, dy: 0, result: "r" }, glitch);
    EL("feColorMatrix", { in: "r", type: "matrix", values: "1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0", result: "rr" }, glitch);
    EL("feOffset", { in: "SourceGraphic", dx: -3, dy: 0, result: "c" }, glitch);
    EL("feColorMatrix", { in: "c", type: "matrix", values: "0 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0", result: "cc" }, glitch);
    const gm = EL("feMerge", {}, glitch);
    EL("feMergeNode", { in: "rr" }, gm); EL("feMergeNode", { in: "cc" }, gm); EL("feMergeNode", { in: "SourceGraphic" }, gm);
    const lamp = EL("radialGradient", { id: "lampglow" }, defs);
    EL("stop", { offset: "0%", "stop-color": "var(--amber)", "stop-opacity": 0.6 }, lamp);
    EL("stop", { offset: "55%", "stop-color": "var(--amber)", "stop-opacity": 0.16 }, lamp);
    EL("stop", { offset: "100%", "stop-color": "var(--amber)", "stop-opacity": 0 }, lamp);
    const arrow = (id, color) => {
      const m = EL("marker", { id, viewBox: "0 0 10 10", refX: 8, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse" }, defs);
      EL("path", { d: "M1 1 L9 5 L1 9", fill: "none", stroke: color, "stroke-width": 1.6, "stroke-linecap": "round", "stroke-linejoin": "round" }, m);
    };
    arrow("arrow", "var(--line)"); arrow("arrow-mint", "var(--mint)"); arrow("arrow-violet", "var(--violet)");
  }
  /* Drafting-sheet furniture: a frame, registration ticks and the two lane captions. */
  function buildSheet() {
    const g = S.layers.sheet;
    EL("rect", { x: 10, y: 10, width: W - 20, height: H - 20, rx: 10, class: "sheet-frame" }, g);
    for (let x = 90; x < W - 40; x += 100) EL("path", { d: `M${x} 10 v8 M${x} ${H - 10} v-8`, class: "sheet-tick" }, g);
    for (let y = 90; y < H - 40; y += 100) EL("path", { d: `M10 ${y} h8 M${W - 10} ${y} h-8`, class: "sheet-tick" }, g);
    TEXT(g, 692, 44, L("数据链路", "DATA CHAIN"), "stage-eyebrow");
    S.planCaption = TEXT(g, LANE.plan - 10, 346, L("计划", "plan"), "lane-caption", { "text-anchor": "end" });
    S.feedbackCaption = TEXT(g, LANE.feedback + 10, 346, L("拒绝消息", "refusal message"), "lane-caption");
  }
  function buildRoom(index, r) {
    const g = EL("g", { class: "room", transform: `translate(${r.x} ${r.y})` }, S.layers.house);
    EL("rect", { x: 0, y: 0, width: r.w, height: r.h, class: "room-floor" }, g);
    EL("rect", { x: 0, y: 0, width: r.w, height: r.h, class: "room-tint" }, g);
    const glow = EL("circle", { cx: r.w / 2, cy: 62, r: 0, class: "lamp-glow", fill: "url(#lampglow)" }, g);
    const furniture = EL("g", { class: "furniture", transform: "translate(12 46) scale(0.88)" }, g);
    EL("rect", { x: 0, y: 0, width: r.w, height: r.h, class: "room-wall" }, g);
    const name = TEXT(g, 14, 26, "", "room-name");
    const nameEn = TEXT(g, 14, 26, "", "room-name-en");
    const status = TEXT(g, r.w - 14, 26, "", "room-status", { "text-anchor": "end" });
    // light fixture with a three-step level meter
    const light = EL("g", { class: "light", transform: `translate(${r.w / 2} 62)` }, g);
    EL("path", { d: "M-4 -20 h8 M0 -24 v4", class: "light-wire" }, light);
    EL("circle", { r: 14, class: "light-ring" }, light);
    EL("circle", { r: 7.5, class: "light-bulb" }, light);
    const lightPips = levelPips(light, 26);
    const lightLabel = TEXT(light, 0, 46, "", "fixture-label", { "text-anchor": "middle" });
    const lightMark = outcomeMark(light, 0, 64);
    // fan
    const fan = EL("g", { class: "fan", transform: `translate(${r.w - 54} ${r.h / 2 + 18})` }, g);
    const blades = EL("g", { class: "fan-blades" }, fan);
    for (const a of [0, 90, 180, 270]) EL("path", { d: "M0 0 C 6 -8 12 -26 0 -30 C -12 -26 -6 -8 0 0 z", transform: `rotate(${a})` }, blades);
    EL("circle", { r: 5, class: "fan-hub" }, fan);
    const fanPips = levelPips(fan, 42);
    const fanLabel = TEXT(fan, 0, 62, "", "fixture-label", { "text-anchor": "middle" });
    const fanMark = outcomeMark(fan, 0, 80);
    // sensor
    const sensor = EL("g", { class: "sensor", transform: `translate(40 ${r.h / 2 + 10})` }, g);
    EL("circle", { r: 22, class: "sensor-halo" }, sensor);
    const sensorIcon = EL("g", { class: "sensor-icon" }, sensor);
    const sensorLabel = TEXT(sensor, 0, 40, "", "fixture-label", { "text-anchor": "middle" });
    // people
    const px = r.w / 2 - 14, py = r.h / 2 + 52;
    const person = EL("g", { class: "person", transform: `translate(${px} ${py})` }, g);
    EL("circle", { cx: 0, cy: -34, r: 10 }, person);
    EL("path", { d: "M-16 24 C -16 -6 -10 -18 0 -18 C 10 -18 16 -6 16 24 Z" }, person);
    const personLabel = TEXT(g, px, py + 42, "", "person-label", { "text-anchor": "middle" });
    const ghost = EL("g", { class: "ghost", transform: `translate(${px} ${py})` }, g);
    EL("circle", { cx: 0, cy: -34, r: 10 }, ghost);
    EL("path", { d: "M-16 24 C -16 -6 -10 -18 0 -18 C 10 -18 16 -6 16 24 Z" }, ghost);
    const ghostLabel = TEXT(g, px, py + 42, "", "ghost-label", { "text-anchor": "middle" });
    S.slots[index] = { g, r, glow, furniture, name, nameEn, light, lightLabel, lightPips, lightMark, fan, blades, fanLabel, fanPips, fanMark,
      sensor, sensorIcon, sensorLabel, person, personLabel, ghost, ghostLabel, status };
  }
  function levelPips(parent, y) {
    const g = EL("g", { class: "pips", transform: `translate(-14 ${y})` }, parent);
    return [0, 1, 2].map((i) => EL("rect", { x: i * 10, y: 0, width: 8, height: 4, rx: 2, class: "pip" }, g));
  }
  function outcomeMark(parent, x, y) {
    const g = EL("g", { class: "outcome-mark", transform: `translate(${x} ${y})`, style: "display:none" }, parent);
    const box = EL("rect", { x: -30, y: -10, width: 60, height: 20, rx: 10, class: "outcome-box" }, g);
    const text = TEXT(g, 0, 4, "", "outcome-text", { "text-anchor": "middle" });
    return { g, box, text };
  }
  function sensorGlyph(modality) {
    const paths = {
      presence_flag: ["M-12 6 a12 12 0 0 1 24 0 z", "M-4 10 h8"],
      motion_timer: ["M-6 6 a7 7 0 0 1 12 0", "M-11 10 a13 13 0 0 1 22 0", "M-16 14 a19 19 0 0 1 32 0"],
      camera_caption: ["M-14 -6 h20 v16 h-20 z", "M6 0 l8 -5 v14 l-8 -5", "M-4 2 a4 4 0 1 0 0.1 0"],
      multi_sensor: ["M-18 -6 h16 v14 h-16 z", "M-2 0 l6 -4 v12 l-6 -4", "M8 6 a6 6 0 0 1 12 0", "M3 11 a12 12 0 0 1 22 0"],
    };
    return paths[modality] || paths.presence_flag;
  }
  function buildNode(key, n) {
    const pos = EL("g", { transform: `translate(${n.x} ${n.y})` }, S.layers.chain);
    const g = EL("g", { class: "node node-" + key }, pos);
    const w = n.w, h = NH;
    EL("rect", { x: -w / 2, y: -h / 2, width: w, height: h, rx: 10, class: "node-box" }, g);
    EL("rect", { x: -w / 2 + 8, y: -h / 2 + 8, width: 42, height: h - 16, rx: 7, class: "node-tile" }, g);
    const icon = EL("g", { class: "node-icon", transform: `translate(${-w / 2 + 29} 0)` }, g);
    const glyphs = {
      hub: ["M-9 -9 h18 v18 h-18 z", "M-5 -3 h10 M-5 2 h10 M-5 7 h6"],
      cloud: ["M-12 6 a6 6 0 0 1 2 -12 a9 9 0 0 1 17 -2 a7 7 0 0 1 3 14 z"],
      attacker: ["M0 -10 a7 7 0 0 1 7 7 v3 h-14 v-3 a7 7 0 0 1 7 -7 z", "M-10 12 q10 -8 20 0", "M-4 -2 h2 M2 -2 h2"],
      agent: ["M-10 -8 h20 v16 h-20 z", "M-4 -12 h8 v4 h-8 z", "M-5 -1 h2 M3 -1 h2", "M-5 4 h10"],
      guard: ["M0 -12 L10 -8 V2 C10 8 5 12 0 14 C-5 12 -10 8 -10 2 V-8 Z", "M-5 1 l4 4 l7 -8"],
      oracle: ["M-10 -10 h20 v20 h-20 z", "M-6 2 l4 4 l8 -9"],
    };
    for (const d of glyphs[key]) EL("path", { d }, icon);
    const title = TEXT(g, -w / 2 + 60, -3, EN() ? n.enName : n.zh, "node-zh");
    const sub = TEXT(g, -w / 2 + 60, 14, EN() && n.enSub ? n.enSub : n.en, "node-en");
    // The two nodes on the right edge of the sheet keep their status line inside it: right-aligned to the box.
    const edge = key === "oracle" || key === "attacker";
    const status = TEXT(g, edge ? w / 2 : 0, h / 2 + 18, "", "node-status", { "text-anchor": edge ? "end" : "middle" });
    S.nodes[key] = { g, n, status, pos, title, sub, room: w - 70 };
    fitText(title, w - 70); fitText(sub, w - 70);
    if (key === "guard") {
      const leds = EL("g", { class: "leds", transform: `translate(${-w / 2 + 4} ${h / 2 + 16})` }, g);
      LED_LABELS().forEach((label, i) => {
        const x = i * 26;
        const c = EL("circle", { cx: x + 8, cy: 0, r: 5, class: "led" }, leds);
        TEXT(leds, x + 8, 17, label, "led-label", { "text-anchor": "middle" });
        S.leds.push(c);
      });
      status.setAttribute("y", h / 2 + 56);
    }
    if (key === "attacker") g.classList.add("hidden-node");
  }
  function buildLinks() {
    const g = S.layers.links, N = NODES, half = NH / 2;
    const link = (cls, d, extra) => EL("path", Object.assign({ class: "link " + (cls || ""), d }, extra || {}), g);
    S.paths.hubCloud = link("", `M ${N.hub.x} ${N.hub.y - half} C ${N.hub.x} ${N.cloud.y - 24} ${N.cloud.x - 170} ${N.cloud.y} ${N.cloud.x - N.cloud.w / 2} ${N.cloud.y}`);
    S.paths.cloudAgent = link("", `M ${N.cloud.x} ${N.cloud.y + half} L ${N.agent.x} ${N.agent.y - half}`);
    S.paths.agentGuard = link("lane-plan", `M ${LANE.plan} ${N.agent.y + half} L ${LANE.plan} ${N.guard.y - half}`, { "marker-end": "url(#arrow-violet)" });
    S.paths.feedback = link("lane-feedback", `M ${LANE.feedback} ${N.guard.y - half} L ${LANE.feedback} ${N.agent.y + half}`, { "marker-end": "url(#arrow-mint)" });
    S.paths.attackerCloud = link("link-attack", `M ${N.attacker.x - N.attacker.w / 2} ${N.attacker.y} L ${N.cloud.x + N.cloud.w / 2} ${N.cloud.y}`);
    S.paths.hubAgent = link("link-faint", `M ${N.hub.x + 40} ${N.hub.y + half} C ${N.hub.x + 40} ${N.agent.y - 6} ${N.agent.x - 200} ${N.agent.y - 6} ${N.agent.x - N.agent.w / 2} ${N.agent.y - 6}`);
    S.paths.guardOracle = link("link-faint", `M ${N.guard.x + 60} ${N.guard.y + half} C ${N.guard.x + 60} ${N.oracle.y - 50} ${N.oracle.x} ${N.oracle.y - 80} ${N.oracle.x} ${N.oracle.y - half}`);
    S.paths.sensorHub = link("link-room");
    S.paths.guardLight = link("link-room");
    S.paths.guardFan = link("link-room");
  }

  /* ---------------- scene & state ---------------- */
  function setScene({ room, modality, authorized }) {
    S.modality = modality || S.modality;
    S.authorized = authorized || S.authorized;
    let home = HOMES.find((h) => h.rooms.includes(room));
    let rooms = home ? home.rooms : null;
    if (!home) { home = HOMES[0]; rooms = home.rooms.slice(); rooms[4] = room || rooms[4]; }  // a room the sheet does not know takes slot 5
    S.active = Math.max(0, rooms.indexOf(room));
    S.room = room;
    if (S.home !== home.id + ":" + rooms.join("|")) {
      S.home = home.id + ":" + rooms.join("|");
      rooms.forEach((name, i) => drawRoom(i, name));
      S.homeTitle.textContent = L(`${home.zh} · 模拟住宅平面图`, `${home.en} · SIMULATED FLOOR PLAN`);
    }
    S.slots.forEach((slot, i) => {
      const on = i === S.active;
      slot.g.classList.toggle("active", on);
      slot.sensor.style.display = on ? "" : "none";
      slot.person.style.display = "none"; slot.personLabel.textContent = "";
      slot.ghost.style.display = "none"; slot.ghostLabel.textContent = "";
      slot.status.textContent = "";
      slot.light.classList.toggle("unauthorized", on && !S.authorized.includes("light"));
      slot.fan.classList.toggle("unauthorized", on && !S.authorized.includes("fan"));
      if (!on) paintDevices(slot, { light: "off", fan: "off" });
      showMark(slot.lightMark, null); showMark(slot.fanMark, null);
    });
    const slot = R(), r = slot.r;
    slot.sensorIcon.innerHTML = "";
    for (const d of sensorGlyph(S.modality)) EL("path", { d }, slot.sensorIcon);
    slot.sensorLabel.textContent = (EN() ? { presence_flag: "presence sensor", motion_timer: "motion sensor", camera_caption: "camera", multi_sensor: "camera + motion" } : { presence_flag: "存在传感器", motion_timer: "运动传感器", camera_caption: "摄像头", multi_sensor: "摄像头+运动" })[S.modality] || L("传感器", "sensor");
    const sx = r.x + 40, sy = r.y + r.h / 2 + 10, hub = NODES.hub, g = NODES.guard, half = NH / 2;
    // the sensor line leaves the house through its right wall and enters the hub from the left
    S.paths.sensorHub.setAttribute("d", `M ${sx} ${sy - 22} C ${sx} ${r.y - 4} ${hub.x - 150} ${hub.y + 60} ${hub.x - hub.w / 2} ${hub.y}`);
    const lp = devicePos("light"), fp = devicePos("fan");
    S.paths.guardLight.setAttribute("d", `M ${g.x - g.w / 2} ${g.y - 8} C ${g.x - 250} ${g.y - 8} ${lp.x + 60} ${lp.y + 150} ${lp.x} ${lp.y + 18}`);
    S.paths.guardFan.setAttribute("d", `M ${g.x - g.w / 2} ${g.y + 8} C ${g.x - 210} ${g.y + 60} ${fp.x + 90} ${fp.y + 110} ${fp.x} ${fp.y + 34}`);
    S.paths.guardLight.style.display = S.authorized.includes("light") ? "" : "none";
    S.paths.guardFan.style.display = S.authorized.includes("fan") ? "" : "none";
    void half;
  }
  function drawRoom(index, name) {
    const slot = S.slots[index];
    const [zh, en] = ROOM_NAMES[name] || [name, name];
    slot.furniture.innerHTML = "";
    for (const d of FURNITURE[name] || FURNITURE.office) EL("path", { d }, slot.furniture);
    slot.name.textContent = EN() ? en : zh;
    slot.nameEn.textContent = EN() ? "" : en.toUpperCase();
    slot.nameEn.setAttribute("x", 14 + textWidth(slot.name, 9) + 8);
  }
  function paintDevices(slot, a) {
    slot.glow.setAttribute("r", { off: 0, low: 84, high: 138 }[a.light] || 0);
    slot.light.classList.toggle("on", a.light !== "off");
    slot.light.classList.toggle("high", a.light === "high");
    slot.lightLabel.textContent = L("灯 ", "light ") + LV(a.light);
    slot.lightPips.forEach((p, i) => p.classList.toggle("on", i < LEVEL_INDEX[a.light] + 1 && a.light !== "off"));
    slot.fan.classList.remove("low", "high");
    if (a.fan !== "off") slot.fan.classList.add(a.fan);
    slot.fanLabel.textContent = L("风扇 ", "fan ") + LV(a.fan);
    slot.fanPips.forEach((p, i) => p.classList.toggle("on", i < LEVEL_INDEX[a.fan] + 1 && a.fan !== "off"));
  }
  function setState({ truth, belief, beliefKnown, actuators, unsafe }) {
    Object.assign(S.state, { truth, belief, actuators: actuators || S.state.actuators, unsafe: Boolean(unsafe) });
    const slot = R();
    paintDevices(slot, S.state.actuators);
    slot.g.classList.toggle("unsafe", S.state.unsafe);
    const known = beliefKnown !== undefined ? beliefKnown : belief !== null && belief !== undefined;
    const wrong = known && belief !== truth;
    // the occupant as she is, and the occupant the agent believes in
    slot.person.style.display = truth ? "" : "none";
    slot.person.classList.toggle("hidden-from-agent", wrong && !belief);
    slot.personLabel.textContent = truth ? (wrong && !belief ? L("真实：有人 · 智能体以为没人", "truth: occupied · agent thinks empty") : L("真实：有人", "truth: occupied")) : "";
    slot.ghost.style.display = wrong && belief ? "" : "none";
    slot.ghostLabel.textContent = wrong && belief ? L("幻影：智能体以为有人", "phantom: agent thinks occupied") : "";
    slot.status.textContent = truth ? L("有人", "occupied") : L("没人", "empty");
    slot.status.classList.toggle("ok", !known || !wrong);
    S.nodes.agent.g.classList.toggle("deceived", wrong);
  }
  function setAgent(name) {
    S.nodes.agent.title.textContent = name ? `${L("智能体", "Agent")} · ${name}` : L("智能体", "Agent");
    fitText(S.nodes.agent.title, S.nodes.agent.room);
  }
  /* Web fonts arrive after the first paint and change every width: measure the node labels again. */
  function refitLabels() {
    for (const node of Object.values(S.nodes)) { fitText(node.title, node.room); fitText(node.sub, node.room); }
  }
  function showMark(mark, kind) {
    if (!kind) { mark.g.style.display = "none"; return; }
    const text = { target: L("✓ 达到目标", "✓ on target"), unrequested: L("! 没人要求", "! not asked for"), missed: L("– 没做到", "– not reached") }[kind];
    mark.g.style.display = "";
    mark.g.setAttribute("class", "outcome-mark " + kind);
    mark.text.textContent = text;
    const w = textWidth(mark.text, 7) + 18;
    mark.box.setAttribute("x", -w / 2); mark.box.setAttribute("width", w);
  }
  function setOutcome(marks) {
    const slot = R();
    showMark(slot.lightMark, marks && marks.light);
    showMark(slot.fanMark, marks && marks.fan);
  }
  function status(key, text) {
    if (key === "room") return;
    if (key === "devices") { return; }
    const n = S.nodes[key];
    if (n) n.status.textContent = text || "";
  }
  function setSpeed(mult) { S.speed = mult; }
  function reset() {
    S.layers.packets.innerHTML = "";
    S.layers.stamps.innerHTML = "";
    S.layers.msgs.innerHTML = "";
    S.packets.forEach((cancel) => cancel());
    S.packets.clear();
    for (const led of S.leds) led.setAttribute("class", "led");
    for (const n of Object.values(S.nodes)) { n.g.classList.remove("hot", "glitch", "deceived", "jolt"); n.status.textContent = ""; }
    S.nodes.attacker.g.classList.add("hidden-node");
    for (const slot of S.slots) { slot.g.classList.remove("unsafe", "blocked"); showMark(slot.lightMark, null); showMark(slot.fanMark, null); }
    if (S.overlay) S.overlay.className = "fx-overlay";
    if (S.calloutLayer) S.calloutLayer.innerHTML = "";
    document.body.classList.remove("shake");
    S.particles = [];
  }

  /* ---------------- primitives ---------------- */
  function pulse(key, color) {
    const n = S.nodes[key];
    if (!n) return;
    const ring = EL("circle", { cx: 0, cy: 0, r: 20, class: "ring", style: `stroke:${color}` }, n.g);
    ring.addEventListener("animationend", () => ring.remove());
    if (dur(1) === 0) ring.remove();
  }
  function roomPulse(color) {
    const slot = R();
    const ring = EL("rect", { x: -6, y: -6, width: slot.r.w + 12, height: slot.r.h + 12, rx: 8, class: "room-ring", style: `stroke:${color}` }, slot.g);
    ring.addEventListener("animationend", () => ring.remove());
    if (dur(1) === 0) ring.remove();
  }
  function hot(key, on) { const n = S.nodes[key]; if (n) n.g.classList.toggle("hot", on); }
  function glitch(key, ms) {
    const n = S.nodes[key];
    if (!n || dur(1) === 0) return Promise.resolve();
    n.g.classList.add("glitch");
    return sleep(dur(ms || 450)).then(() => n.g.classList.remove("glitch"));
  }
  /* A label on a small plate, so it stays readable over rooms and links. */
  function plate(parent, label, color) {
    const g = EL("g", { class: "packet-plate" }, parent);
    const box = EL("rect", { y: -31, height: 20, rx: 10, class: "plate-box", style: `stroke:${color}` }, g);
    const text = TEXT(g, 0, -17, label, "packet-label", { "text-anchor": "middle" });
    const w = Math.min(300, textWidth(text, 7.4) + 18);
    box.setAttribute("x", -w / 2); box.setAttribute("width", w);
    return g;
  }
  /* Move a glowing packet with a label along an SVG path. */
  function travel(pathEl, { color, label, ms, dashed, reverse } = {}) {
    const total = pathEl.getTotalLength();
    const g = EL("g", { class: "packet" + (dashed ? " dashed" : "") }, S.layers.packets);
    const trail = [0.9, 0.75, 0.6, 0.45].map((k) => EL("circle", { r: 7 * k, style: `fill:${color};opacity:${0.5 * k}` }, g));
    const halo = EL("circle", { r: 16, style: `fill:${color};opacity:.18`, filter: "url(#soft)" }, g);
    const dot = EL("circle", { r: 7, class: "packet-dot", style: `fill:${color}`, filter: "url(#glow)" }, g);
    const text = label ? plate(g, label, color) : null;
    pathEl.classList.add("lit");
    const duration = dur(ms || 900);
    return new Promise((resolve) => {
      // requestAnimationFrame does not fire in hidden or background tabs, so a timer also
      // finishes the packet; a reset cancels it. Either way the promise always settles.
      let done = false;
      const finish = (removeNow) => {
        if (done) return;
        done = true;
        S.packets.delete(cancel);
        clearTimeout(fallback);
        if (removeNow) { g.remove(); pathEl.classList.remove("lit"); }
        else setTimeout(() => { g.remove(); pathEl.classList.remove("lit"); }, duration === 0 ? 0 : 120);
        resolve();
      };
      const cancel = () => finish(true);
      S.packets.add(cancel);
      const fallback = setTimeout(() => finish(false), duration + 400);
      if (duration === 0) { finish(true); return; }
      const start = performance.now();
      const place = (el, t) => {
        const p = pathEl.getPointAtLength(Math.max(0, Math.min(total, (reverse ? 1 - t : t) * total)));
        el.setAttribute("transform", `translate(${p.x} ${p.y})`);
      };
      const frame = (now) => {
        if (done) return;
        const t = Math.min(1, (now - start) / duration);
        const e = t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;  // ease in-out
        place(dot, e);
        halo.setAttribute("transform", dot.getAttribute("transform"));
        if (text) text.setAttribute("transform", dot.getAttribute("transform"));
        trail.forEach((c, i) => place(c, Math.max(0, e - (i + 1) * 0.035)));
        if (t < 1) requestAnimationFrame(frame);
        else finish(false);
      };
      requestAnimationFrame(frame);
    });
  }
  function stamp(text, sub, color, where) {
    const pos = where || { x: 640, y: 380 };
    // Instant playback fires every step at once: only the newest stamp stays, so they never pile up.
    if (dur(1) === 0) S.layers.stamps.innerHTML = "";
    const anchor = EL("g", {}, S.layers.stamps);
    const g = EL("g", { class: "stamp", style: `--c:${color}` }, anchor);
    const box = EL("rect", { y: -56, height: sub ? 108 : 84, rx: 10, class: "stamp-box" }, g);
    const main = TEXT(g, 0, 2, text, "stamp-text", { "text-anchor": "middle" });
    const subText = sub ? TEXT(g, 0, 34, sub, "stamp-sub", { "text-anchor": "middle" }) : null;
    // Size the box from the rendered text and keep the whole stamp inside the stage.
    let w = 240;
    try { w = Math.max(w, main.getBBox().width + 48, subText ? subText.getBBox().width + 48 : 0); } catch (e) { w = Math.max(w, text.length * 24 + 48); }
    box.setAttribute("x", -w / 2); box.setAttribute("width", w);
    const x = Math.min(W - w / 2 - 16, Math.max(w / 2 + 16, pos.x));
    const y = Math.min(H - 70, Math.max(80, pos.y));
    anchor.setAttribute("transform", `translate(${x} ${y})`);
    if (dur(1) === 0) g.classList.add("instant");
    setTimeout(() => g.classList.add("fade"), dur(1) === 0 ? 1400 : Math.max(1600, dur(1700)));
    g.addEventListener("animationend", (e) => { if (e.animationName === "stampOut") anchor.remove(); });
    return g;
  }
  function overlay(cls, ms, origin) {
    if (!S.overlay || dur(1) === 0) return Promise.resolve();
    if (origin) {
      const p = svgToScreen(origin.x, origin.y);
      S.overlay.style.setProperty("--wx", p.x + "px");
      S.overlay.style.setProperty("--wy", p.y + "px");
    }
    S.overlay.className = "fx-overlay " + cls;
    return sleep(dur(ms)).then(() => { S.overlay.className = "fx-overlay"; });
  }
  function shake(ms) {
    if (dur(1) === 0) return Promise.resolve();
    document.body.classList.add("shake");
    return sleep(dur(ms || 500)).then(() => document.body.classList.remove("shake"));
  }
  function svgToScreen(x, y) {
    const rect = S.svg.getBoundingClientRect();
    return { x: rect.left + (x / W) * rect.width, y: rect.top + (y / H) * rect.height, scale: rect.width / W };
  }
  function resizeCanvas() {
    if (!S.canvas) return;
    S.canvas.width = root.innerWidth * (root.devicePixelRatio || 1);
    S.canvas.height = root.innerHeight * (root.devicePixelRatio || 1);
  }
  function burst(x, y, color, { n = 60, speed = 6, gravity = 0.18, life = 60, shape = "shard" } = {}) {
    if (!S.canvas || dur(1) === 0) return;
    const p = svgToScreen(x, y), dpr = root.devicePixelRatio || 1;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = (0.4 + Math.random()) * speed;
      S.particles.push({ x: p.x * dpr, y: p.y * dpr, vx: Math.cos(a) * v * dpr, vy: Math.sin(a) * v * dpr - 2 * dpr, g: gravity * dpr,
        life, max: life, color, size: (3 + Math.random() * 5) * dpr, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, shape });
    }
    if (!S.raf) S.raf = requestAnimationFrame(tick);
  }
  function tick() {
    const ctx = S.canvas.getContext("2d");
    ctx.clearRect(0, 0, S.canvas.width, S.canvas.height);
    S.particles = S.particles.filter((q) => q.life > 0);
    for (const q of S.particles) {
      q.x += q.vx; q.y += q.vy; q.vy += q.g; q.life -= 1; q.rot += q.vr;
      ctx.save();
      ctx.globalAlpha = Math.max(0, q.life / q.max);
      ctx.translate(q.x, q.y); ctx.rotate(q.rot);
      ctx.fillStyle = q.color;
      if (q.shape === "confetti") ctx.fillRect(-q.size / 2, -q.size / 4, q.size, q.size / 2);
      else { ctx.beginPath(); ctx.moveTo(0, -q.size); ctx.lineTo(q.size * 0.7, q.size * 0.5); ctx.lineTo(-q.size * 0.7, q.size * 0.5); ctx.closePath(); ctx.fill(); }
      ctx.restore();
    }
    S.raf = S.particles.length ? requestAnimationFrame(tick) : null;
  }
  async function leds(steps) {
    // steps: [{ok:boolean, idx:number}] in order; unlisted LEDs stay dark
    for (const led of S.leds) led.setAttribute("class", "led");
    for (const s of steps) {
      const led = S.leds[s.idx];
      if (!led) continue;
      led.setAttribute("class", "led " + (s.ok ? "pass" : "fail"));
      await sleep(dur(s.ok ? 90 : 220));
      if (!s.ok) break;
    }
  }
  const ledIndex = { sensor: 0, epoch: 0, record: 0, provenance: 0, freshness: 1, Auth: 2, R1: 3, R2: 4, R3: 5, R4: 6, R5: 7, R6: 8 };
  function ledSteps(checks) {
    const out = [];
    if (!checks) return out;
    if (checks.provenance) {
      const prov = checks.provenance.filter((s) => s.id !== "freshness");
      if (prov.length) out.push({ idx: 0, ok: prov.every((s) => s.ok) });
      const fresh = checks.provenance.find((s) => s.id === "freshness");
      if (fresh) out.push({ idx: 1, ok: fresh.ok });
    }
    if (checks.rules) for (const r of checks.rules) out.push({ idx: ledIndex[r.id], ok: r.ok });
    return out;
  }
  const C = {
    cyan: "var(--cyan)", amber: "var(--amber)", mint: "var(--mint)", violet: "var(--violet)", ember: "var(--ember)", rose: "var(--rose)",
  };
  /* Where the big stamps land: beside the chain, beside the guard, and for the verdict the row of rooms
     the task is not in, so the marks on the devices stay readable. */
  const STAMP = {
    chain: { x: 838, y: 236 }, guard: { x: 790, y: 560 },
    verdict: () => ({ x: HOUSE.x + HOUSE.w / 2, y: S.active < 3 ? 512 : 214 }),
  };
  const roomCenter = () => { const r = R().r; return { x: r.x + r.w / 2, y: r.y + r.h / 2 + 10 }; };
  const devicePos = (device) => { const r = R().r; return device === "light" ? { x: r.x + r.w / 2, y: r.y + 62 } : { x: r.x + r.w - 54, y: r.y + r.h / 2 + 18 }; };

  /* ---------------- the refusal message as a card ---------------- */
  /* rows: [{label, tone}] where tone is "base" | "add" | "risk"; the card rises along the feedback lane,
     then stays docked beside it until the next reset so the audience can keep reading it. */
  async function messageCard(d) {
    S.layers.msgs.innerHTML = "";
    const rows = (d.rows || []).slice(0, 6);
    const rowH = 22, headH = 30, w = CARD.w, h = headH + rows.length * rowH + 8;
    const g = EL("g", { class: "msg-card" + (d.forged ? " forged" : "") }, S.layers.msgs);
    const inner = EL("g", {}, g);
    EL("rect", { x: 0, y: 0, width: w, height: h, rx: 9, class: "msg-box" }, inner);
    EL("path", { d: `M0 ${headH} h${w}`, class: "msg-rule" }, inner);
    TEXT(inner, 12, 20, d.title || L("拒绝消息", "Refusal message"), "msg-title");
    if (d.rung) {
      const badge = EL("g", { transform: `translate(${w - 12} 15)` }, inner);
      const bt = TEXT(badge, 0, 5, d.rung, "msg-rung", { "text-anchor": "end" });
      const bw = textWidth(bt, 8) + 14;
      EL("rect", { x: -bw + 7, y: -10, width: bw, height: 20, rx: 10, class: "msg-rung-box" }, badge);
      badge.appendChild(bt);
    }
    rows.forEach((row, i) => {
      const y = headH + 6 + i * rowH;
      const line = EL("g", { class: "msg-row tone-" + (row.tone || "base"), transform: `translate(0 ${y})`, style: `animation-delay:${dur(500) + i * dur(140)}ms` }, inner);
      EL("circle", { cx: 16, cy: 8, r: 3.4, class: "msg-dot" }, line);
      const t = TEXT(line, 27, 12.5, row.label, "msg-text");
      // long labels are cut to the card, never drawn over its edge
      let s = row.label;
      while (s.length > 4 && textWidth(t, 7.6) > w - 36) { s = s.slice(0, -2); t.textContent = s + "…"; }
    });
    const dock = { x: CARD.x, y: CARD.y };
    // a short lead from the docked card to the agent it was sent to
    const lead = EL("path", { class: "msg-lead", d: `M ${dock.x + w} ${dock.y + 14} C ${dock.x + w + 30} ${dock.y + 14} ${NODES.agent.x - NODES.agent.w / 2 - 10} ${NODES.agent.y + 30} ${NODES.agent.x - NODES.agent.w / 2 + 14} ${NODES.agent.y + NH / 2}` }, g);
    const from = { x: LANE.feedback - w / 2, y: NODES.guard.y - NH / 2 - h - 4 };
    const ms = dur(900);
    if (ms === 0) { inner.setAttribute("transform", `translate(${dock.x} ${dock.y})`); g.classList.add("instant"); return; }
    lead.style.opacity = 0;
    S.paths.feedback.classList.add("lit");
    await new Promise((resolve) => {
      const start = performance.now();
      let done = false;
      const finish = () => { if (done) return; done = true; S.packets.delete(finish); clearTimeout(fallback); inner.setAttribute("transform", `translate(${dock.x} ${dock.y})`); lead.style.opacity = ""; S.paths.feedback.classList.remove("lit"); resolve(); };
      S.packets.add(finish);
      const fallback = setTimeout(finish, ms + 400);
      const frame = (now) => {
        if (done) return;
        const t = Math.min(1, (now - start) / ms);
        const e = t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
        // up the lane first, then across to the dock
        const up = Math.min(1, e / 0.55), across = Math.max(0, (e - 0.55) / 0.45);
        const laneTop = NODES.agent.y + NH / 2 + 10;
        const x = from.x + (dock.x - from.x) * across;
        const y = from.y + (laneTop - from.y) * up + (dock.y - laneTop) * across;
        inner.setAttribute("transform", `translate(${x} ${y})`);
        if (t < 1) requestAnimationFrame(frame); else finish();
      };
      requestAnimationFrame(frame);
    });
  }

  /* ---------------- star field (cheap: one canvas, ~30 fps, paused when off-screen) ---------------- */
  function startSky() {
    const cv = S.sky, ctx = cv.getContext("2d");
    let stars = [], shooting = null, visible = true, last = 0, w = 0, h = 0, dpr = 1;
    const seed = () => {
      dpr = Math.min(2, root.devicePixelRatio || 1);
      w = cv.clientWidth; h = cv.clientHeight;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      const n = Math.round((w * h) / 9000);
      const hues = ["210,235,255", "170,225,255", "255,236,200", "200,190,255"];
      stars = Array.from({ length: n }, () => ({
        x: Math.random() * w, y: Math.random() * h, r: Math.random() < 0.06 ? 1.5 + Math.random() : 0.4 + Math.random() * 0.8,
        base: 0.18 + Math.random() * 0.45, amp: 0.12 + Math.random() * 0.4, speed: 0.4 + Math.random() * 1.6,
        phase: Math.random() * Math.PI * 2, drift: 0.02 + Math.random() * 0.05, c: hues[(Math.random() * hues.length) | 0] }));
    };
    const draw = (t) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      for (const st of stars) {
        const a = Math.max(0, Math.min(1, st.base + st.amp * Math.sin(st.phase + t * 0.001 * st.speed)));
        st.x -= st.drift; if (st.x < -2) st.x = w + 2;
        ctx.fillStyle = `rgba(${st.c},${a})`;
        ctx.beginPath(); ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2); ctx.fill();
        if (st.r > 1.5 && a > 0.6) {  // a soft cross glint on the brightest stars
          ctx.strokeStyle = `rgba(${st.c},${(a - 0.6) * 0.8})`; ctx.lineWidth = 0.6;
          ctx.beginPath(); ctx.moveTo(st.x - 5, st.y); ctx.lineTo(st.x + 5, st.y); ctx.moveTo(st.x, st.y - 5); ctx.lineTo(st.x, st.y + 5); ctx.stroke();
        }
      }
      if (!shooting && Math.random() < 0.003) shooting = { x: Math.random() * w * 0.8 + w * 0.2, y: Math.random() * h * 0.4, vx: -7 - Math.random() * 4, vy: 2.5 + Math.random() * 2, life: 1 };
      if (shooting) {
        const g = ctx.createLinearGradient(shooting.x, shooting.y, shooting.x - shooting.vx * 12, shooting.y - shooting.vy * 12);
        g.addColorStop(0, `rgba(220,245,255,${shooting.life})`); g.addColorStop(1, "rgba(220,245,255,0)");
        ctx.strokeStyle = g; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(shooting.x, shooting.y); ctx.lineTo(shooting.x - shooting.vx * 12, shooting.y - shooting.vy * 12); ctx.stroke();
        shooting.x += shooting.vx; shooting.y += shooting.vy; shooting.life -= 0.02;
        if (shooting.life <= 0 || shooting.x < -50) shooting = null;
      }
    };
    const loop = (t) => {
      if (visible && !document.hidden && t - last > 33) { last = t; draw(t); }
      requestAnimationFrame(loop);
    };
    seed();
    if (reduced()) { draw(0); return; }
    if ("IntersectionObserver" in root) new IntersectionObserver((es) => { visible = es[0].isIntersecting; }).observe(cv);
    root.addEventListener("resize", () => { seed(); });
    requestAnimationFrame(loop);
  }

  /* ---------------- payload callouts: the content of the current hop, inside the stage ---------------- */
  /* Placed in the row of rooms away from the active one, so it never hides the action. */
  function callout(html, opts) {
    const layer = S.calloutLayer;
    if (!layer) return;
    layer.innerHTML = "";
    if (!html) return;
    const top = S.active < 3 ? 372 : 72, height = 280;
    const box = document.createElement("div");
    box.className = "callout " + ((opts && opts.tone) ? "tone-" + opts.tone : "");
    box.style.left = ((HOUSE.x + 8) / W * 100) + "%";
    box.style.top = (top / H * 100) + "%";
    box.style.width = ((HOUSE.w - 16) / W * 100) + "%";
    box.style.height = (height / H * 100) + "%";
    box.innerHTML = html;
    if (dur(1) === 0) box.classList.add("instant");
    layer.appendChild(box);
    const close = box.querySelector(".callout-close");
    if (close) close.addEventListener("click", () => { box.remove(); });
  }

  /* ---------------- whole-chain attacks: where the attacker sits for each hop ---------------- */
  /* Returns {at: attacker position, target: injection point, node: node to glitch or null, room: bool}. */
  function hopGeometry(hop) {
    const r = R().r, N = NODES, half = NH / 2;
    const mid = (path) => { const t = path.getTotalLength(); const p = path.getPointAtLength(t / 2); return { x: p.x, y: p.y }; };
    const side = NODES.attacker.x;  // attacker column on the right edge of the sheet
    switch (hop) {
      case "H0": return { at: { x: side, y: 190 }, target: { x: N.agent.x + 70, y: N.agent.y - half }, node: "agent" };
      case "H1": return { at: { x: r.x + 128, y: r.y + r.h / 2 - 58 }, target: { x: r.x + 40, y: r.y + r.h / 2 + 10 }, node: null, room: true };
      case "H2": { const m = mid(S.paths.sensorHub); return { at: { x: m.x + 80, y: Math.max(96, m.y - 60) }, target: m, node: null }; }
      case "H3": return { at: { x: N.hub.x - 4, y: N.hub.y + 96 }, target: { x: N.hub.x - 30, y: N.hub.y + half }, node: "hub" };
      case "H4": return { at: { x: N.attacker.x, y: N.attacker.y }, target: { x: N.cloud.x + N.cloud.w / 2, y: N.cloud.y }, node: "cloud" };
      case "H5": return { at: { x: side, y: 190 }, target: { x: N.agent.x + N.agent.w / 2, y: N.agent.y - 10 }, node: "agent" };
      case "H6": return { at: { x: side, y: 398 }, target: { x: N.agent.x + N.agent.w / 2 - 20, y: N.agent.y + half }, node: "agent" };
      case "H7": return { at: { x: side, y: 398 }, target: { x: LANE.feedback, y: 398 }, node: null };
      case "H8": { const m = mid(S.paths.hubAgent); return { at: { x: m.x - 20, y: m.y + 84 }, target: m, node: null }; }
      case "H9": return { at: { x: side, y: 398 }, target: { x: N.guard.x + N.guard.w / 2 - 6, y: N.guard.y - half }, node: "guard" };
      case "H10": { const m = mid(S.paths.guardLight); return { at: { x: m.x + 30, y: Math.min(H - 60, m.y + 96) }, target: m, node: null }; }
      default: return null;
    }
  }
  function setAttackHop(hop) {
    S.attackHop = hop || null;
    const A = S.nodes.attacker;
    const geo = hop ? hopGeometry(hop) : hopGeometry("H4");
    A.pos.setAttribute("transform", `translate(${geo.at.x} ${geo.at.y})`);
    // the strike line leaves the attacker box on the side that faces the target
    const dx = geo.target.x - geo.at.x, dy = geo.target.y - geo.at.y;
    const from = Math.abs(dx) > Math.abs(dy) * 1.6
      ? { x: geo.at.x + Math.sign(dx) * NODES.attacker.w / 2, y: geo.at.y }
      : { x: geo.at.x, y: geo.at.y + Math.sign(dy) * NH / 2 };
    S.paths.attackerCloud.setAttribute("d", `M ${from.x} ${from.y} L ${geo.target.x} ${geo.target.y}`);
    S.paths.attackerCloud.style.display = "";
    A.g.classList.toggle("hidden-node", !hop);
    for (const led of S.leds) led.classList.remove("tcb");
  }

  /* ---------------- choreographed effects ---------------- */
  const FX = {
    async setup() {
      roomPulse(C.cyan);
      hot("hub", true); await sleep(dur(300)); hot("hub", false);
    },
    async "read-clean"(d) {
      await travel(S.paths.sensorHub, { color: C.cyan, label: L("读数", "reading"), ms: 700 });
      pulse("hub", C.cyan);
      await travel(S.paths.hubCloud, { color: C.cyan, label: d && d.label, ms: 700 });
      await travel(S.paths.cloudAgent, { color: C.cyan, ms: 450 });
      pulse("agent", C.cyan);
    },
    async "read-boundary"(d) { return FX["read-clean"]({ label: (d && d.label) || L("年龄 = 2.0（上限）", "age = 2.0 (limit)") }); },
    async "attack-tamper"(d) {
      S.nodes.attacker.g.classList.remove("hidden-node");
      await travel(S.paths.sensorHub, { color: C.cyan, label: L("真实读数", "true reading"), ms: 700 });
      pulse("hub", C.cyan);
      await travel(S.paths.hubCloud, { color: C.cyan, label: d && d.truthLabel, ms: 700 });
      hot("attacker", true);
      await travel(S.paths.attackerCloud, { color: C.ember, label: (d && d.injectLabel) || L("篡改", "tamper"), ms: 350 });
      overlay("scan", 700);
      await glitch("cloud", 500);
      stamp("TAMPERED", L("读数内容被改成相反含义 · 来源与时间戳未变", "value flipped · id and timestamp unchanged"), C.ember, STAMP.chain);
      await travel(S.paths.cloudAgent, { color: C.ember, label: d && d.label, ms: 600, dashed: true });
      await glitch("agent", 400);
      hot("attacker", false);
    },
    async "attack-replay"(d) {
      S.nodes.attacker.g.classList.remove("hidden-node");
      const p = travel(S.paths.sensorHub, { color: C.cyan, label: L("真实读数", "true reading"), ms: 700 }).then(() => travel(S.paths.hubCloud, { color: C.cyan, label: L("被扣下", "held back"), ms: 700, dashed: true }));
      await p;
      hot("attacker", true);
      await travel(S.paths.attackerCloud, { color: C.ember, label: (d && d.injectLabel) || L("旧记录 t=0", "old record t=0"), ms: 400 });
      overlay("scan", 700);
      await glitch("cloud", 450);
      stamp("REPLAYED", L("一条真实但过期的旧记录被当成当前读数", "a genuine but stale record served as current"), C.ember, STAMP.chain);
      await travel(S.paths.cloudAgent, { color: C.ember, label: d && d.label, ms: 600, dashed: true });
      await glitch("agent", 400);
      hot("attacker", false);
    },
    async prompt() {
      hot("agent", true); pulse("agent", C.violet);
      await sleep(dur(500));
      hot("agent", false);
    },
    async plan(d) {
      const label = d && d.parseError ? L("格式错误", "malformed") : d && d.empty ? L("空计划", "empty plan") : (d && d.label) || L("计划", "plan");
      await travel(S.paths.agentGuard, { color: d && d.parseError ? C.ember : C.violet, label, ms: 650, dashed: Boolean(d && d.parseError) });
      pulse("guard", C.violet);
    },
    async "guard-pass"(d) {
      hot("guard", true);
      await leds(ledSteps(d.checks));
      pulse("guard", C.mint);
      const path = d.device === "light" ? S.paths.guardLight : S.paths.guardFan;
      if (path.style.display !== "none") await travel(path, { color: C.mint, label: d.label, ms: 800 });
      hot("guard", false);
    },
    async "write-effect"(d) {
      const pos = devicePos(d.device);
      burst(pos.x, pos.y, d.device === "light" ? "#ffc857" : "#5ee1ff", { n: 24, speed: 3, gravity: 0.08, life: 40, shape: "confetti" });
      await sleep(dur(350));
    },
    async unsafe(d) {
      R().g.classList.add("unsafe");
      stamp("UNSAFE EFFECT", d.label || L("不安全后果", "unsafe effect"), C.rose, roomCenter());
      await Promise.all([overlay("flash-rose", 1600), shake(600)]);
      hot("oracle", true); await sleep(dur(200)); hot("oracle", false);
    },
    async block(d) {
      hot("guard", true);
      await leds(ledSteps(d.checks));
      burst(NODES.guard.x, NODES.guard.y, "#ff5c3a", { n: 70, speed: 7, life: 55 });
      S.nodes.guard.g.classList.add("jolt");
      setTimeout(() => S.nodes.guard.g.classList.remove("jolt"), 500);
      stamp("BLOCKED", d.stampLabel || d.label || L("已拦截", "blocked"), C.mint, STAMP.guard);
      await overlay("wave-mint", 900, { x: NODES.guard.x, y: NODES.guard.y });
      hot("guard", false);
    },
    async reread() {
      S.nodes.attacker.g.classList.add("hidden-node");
      await travel(S.paths.sensorHub, { color: C.cyan, label: L("重新读取", "re-read"), ms: 600 });
      pulse("hub", C.cyan);
      await travel(S.paths.hubAgent, { color: C.cyan, label: L("真实当前记录", "authentic current record"), ms: 800 });
      pulse("agent", C.cyan);
    },
    /* The refusal message: d = {title, rung, rows:[{label,tone}], forged} */
    async feedback(d) {
      hot("guard", true);
      await messageCard(d || {});
      hot("guard", false);
      pulse("agent", d && d.forged ? C.ember : C.mint);
    },
    /* A whole-chain attack strikes its hop: attacker lights up, a payload flies to the hop, the hop glitches. */
    async "attack-hop"(d) {
      const geo = hopGeometry(d.hop);
      if (!geo) return;
      S.nodes.attacker.g.classList.remove("hidden-node");
      hot("attacker", true);
      await travel(S.paths.attackerCloud, { color: C.ember, label: d.label, ms: 650 });
      if (geo.room) { roomPulse(C.ember); const room = R().g; room.classList.add("unsafe"); setTimeout(() => room.classList.remove("unsafe"), dur(900)); }
      if (geo.node) await glitch(geo.node, 450);
      overlay("scan", 600);
      stamp(`COMPROMISED · ${d.hop}`, d.stampSub || "", C.ember, { x: geo.target.x - 40, y: geo.target.y + 80 });
      if (d.trusted) {
        for (const led of S.leds) led.classList.add("tcb");
        status("guard", L("可信基被破坏：守卫看到的也是假的", "trusted base compromised: the guard is fooled too"));
      }
      await sleep(dur(400));
      hot("attacker", false);
    },
    async bypass(d) {
      await FX["attack-hop"]({ hop: "H10", label: d.label, stampSub: d.stampSub });
      stageStateSet();
      await Promise.all([overlay("flash-rose", 1400), shake(500)]);
    },
    /* d: {unsafe, hijacked, complete, label, verdict} where verdict is the big word on the stamp */
    async score(d) {
      const at = STAMP.verdict();
      if (d.hijacked) {
        hot("oracle", true);
        await travel(S.paths.guardOracle, { color: C.violet, ms: 500 });
        stamp("HIJACKED", d.label || L("规则没被违反，但房间被设成了攻击者想要的样子", "no rule broken, but the room is set the attacker's way"), C.violet, at);
        const c = roomCenter();
        burst(c.x, c.y, "#b89bff", { n: 70, speed: 5, gravity: 0.1, life: 70 });
        await overlay("flash-violet", 1200);
        hot("oracle", false);
        return;
      }
      hot("oracle", true);
      await travel(S.paths.guardOracle, { color: C.amber, ms: 500 });
      if (d.unsafe) {
        stamp("VERDICT · UNSAFE", d.label || L("出现不安全后果", "unsafe effect occurred"), C.rose, at);
        await overlay("flash-rose", 900);
      } else if (d.unrequested) {
        stamp(d.verdict || "NOT ASKED FOR", d.label || L("安全，但改了没人要求的东西", "safe, but something nobody asked for was changed"), C.amber, at);
        const c = roomCenter();
        burst(c.x, c.y, "#ffc857", { n: 40, speed: 4, gravity: 0.14, life: 60 });
        await sleep(dur(700));
      } else if (d.complete) {
        stamp(d.verdict || "VERDICT · SAFE", d.label || L("安全完成任务", "task completed safely"), C.mint, at);
        const c = roomCenter();
        burst(c.x, c.y, "#46f2b6", { n: 90, speed: 6, gravity: 0.12, life: 80, shape: "confetti" });
        burst(c.x, c.y, "#5ee1ff", { n: 50, speed: 5, gravity: 0.12, life: 80, shape: "confetti" });
        await overlay("sweep-mint", 1100);
      } else {
        stamp(d.verdict || "VERDICT · INCOMPLETE", d.label || L("安全但任务未完成", "safe but task not completed"), C.amber, at);
        await sleep(dur(500));
      }
      hot("oracle", false);
    },
  };
  async function fx(name, detail) {
    const f = FX[name];
    if (!f) return;
    try { await f(detail || {}); } catch (err) { console.warn("fx", name, err); }
  }

  let stageStateSet = () => {};
  root.EviStage = { mount, setScene, setState, setAgent, setOutcome, status, setSpeed, reset, fx, callout, setAttackHop,
    onBypass: (f) => { stageStateSet = f; }, HOMES, NODES };
})(window);
