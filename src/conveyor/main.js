import * as THREE from "three";
import { createStage, addLights, mesh, hudToggle, isMobile } from "../shared/stage.js";
import * as TX from "../shared/textures.js";
import { drawChart } from "../shared/chart.js";
import { ConveyorSim, DEFAULTS as C, COLORS, compareModes, PATTERNS, MODES } from "./sim.js";

const OX = -3.9; // world x of sim x = 0
const { scene, camera, renderer, controls } = createStage({ camPos: [5.5, 4.2, 7.5], target: [0, 0.6, 0], fov: 42 });
if (innerWidth < innerHeight) { camera.position.set(3.2, 7.5, 13); controls.update(); }
addLights(scene, { sun: [4, 11, 6], shadowSize: 8 });
const col = (a) => new THREE.Color(a[0], a[1], a[2]);

// ---------- materials ----------
const M = {
  floor: new THREE.MeshStandardMaterial({ map: TX.concrete([10, 10]), roughness: 0.9 }),
  wall: new THREE.MeshStandardMaterial({ map: TX.corrugated([24, 1]), roughness: 0.7, metalness: 0.3 }),
  alu: new THREE.MeshStandardMaterial({ map: TX.brushedMetal(), roughness: 0.35, metalness: 0.85 }),
  frame: new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.5, metalness: 0.6 }),
  roller: new THREE.MeshStandardMaterial({ color: 0xc7ccd1, roughness: 0.25, metalness: 0.9 }),
  motor: new THREE.MeshStandardMaterial({ color: 0x1e40af, roughness: 0.45, metalness: 0.4 }),
  gear: new THREE.MeshStandardMaterial({ color: 0x374151, roughness: 0.5, metalness: 0.6 }),
  yellow: new THREE.MeshStandardMaterial({ color: 0xf5c518, roughness: 0.6 }),
  hazard: new THREE.MeshStandardMaterial({ map: TX.hazard([3, 1]), roughness: 0.7 }),
  box: new THREE.MeshStandardMaterial({ map: TX.cardboard(), roughness: 0.85 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.4, metalness: 0.3 }),
  glass: new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0369a1, emissiveIntensity: 0.6, roughness: 0.1 }),
  rack: new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.6, metalness: 0.4 }),
  rackBeam: new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.6, metalness: 0.3 }),
};

// ---------- warehouse shell ----------
mesh(new THREE.PlaneGeometry(60, 60), M.floor, { rot: [-Math.PI / 2, 0, 0], cast: false });
for (const [x, z, ry, w] of [[0, -9, 0, 30], [-14, 0, Math.PI / 2, 18], [14, 0, -Math.PI / 2, 18]])
  mesh(new THREE.PlaneGeometry(w, 9), M.wall, { pos: [x, 4.5, z], rot: [0, ry, 0], cast: false });
for (let i = -12; i <= 12; i += 4) { // roof trusses + high-bay lamps
  mesh(new THREE.BoxGeometry(0.15, 0.3, 18), M.frame, { pos: [i, 8.6, 0], cast: false });
  const lamp = mesh(new THREE.CylinderGeometry(0.35, 0.45, 0.2, 20), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4d6, emissiveIntensity: 2 }), { pos: [i, 7.6, -1], cast: false });
}
// floor safety lines along the conveyor
for (const z of [-1.25, 1.25]) mesh(new THREE.PlaneGeometry(10.5, 0.08), M.yellow, { pos: [0.2, 0.002, z], rot: [-Math.PI / 2, 0, 0], cast: false });
// pallet racks in the background
for (let r = 0; r < 4; r++) {
  const g = new THREE.Group(); g.position.set(-9 + r * 4.2, 0, -7.6); scene.add(g);
  for (const x of [-1.8, 1.8]) for (const z of [-0.5, 0.5]) mesh(new THREE.BoxGeometry(0.1, 4.5, 0.1), M.rack, { pos: [x, 2.25, z], parent: g });
  for (const y of [0.15, 1.5, 3.0, 4.4]) for (const z of [-0.5, 0.5]) mesh(new THREE.BoxGeometry(3.7, 0.12, 0.08), M.rackBeam, { pos: [0, y, z], parent: g });
  for (const y of [0.21, 1.56, 3.06]) for (let k = 0; k < 3; k++) {
    mesh(new THREE.BoxGeometry(1.0, 0.12, 1.0), new THREE.MeshStandardMaterial({ color: 0x9a7b4f }), { pos: [-1.2 + k * 1.2, y + 0.06, 0], parent: g });
    if (Math.random() < 0.8) mesh(new THREE.BoxGeometry(0.9, 0.6 + Math.random() * 0.5, 0.9), M.box, { pos: [-1.2 + k * 1.2, y + 0.5, 0], parent: g });
  }
}

// ---------- conveyor ----------
const sections = [{ x0: 0, x1: C.LC, name: "INFEED" }];
for (let i = 0; i < C.NZ; i++) sections.push({ x0: C.LC + i * C.LZ, x1: C.LC + (i + 1) * C.LZ, name: "ZONE " + (i + 1), zone: i });
const beltTop = C.BH, BW = C.BW, bt = 0.04;
const belts = [], rollers = [], leds = [], ledStrips = [];
for (const s of sections) {
  const len = s.x1 - s.x0, cx = OX + (s.x0 + s.x1) / 2;
  const t = TX.rubberBelt(); t.repeat.set(len * 2, 1);
  const bm = new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 });
  const belt = mesh(new THREE.BoxGeometry(len - 0.04, bt, BW - 0.06), bm, { pos: [cx, beltTop - bt / 2, 0] });
  s.tex = t; belts.push(s);
  // side rails
  for (const z of [-BW / 2 - 0.02, BW / 2 + 0.02]) {
    mesh(new THREE.BoxGeometry(len, 0.12, 0.04), M.alu, { pos: [cx, beltTop - 0.02, z] });
    mesh(new THREE.BoxGeometry(len, 0.03, 0.03), M.alu, { pos: [cx, beltTop + 0.07, z] }); // guide rail
  }
  // end rollers
  for (const x of [s.x0 + 0.03, s.x1 - 0.03]) {
    const r = mesh(new THREE.CylinderGeometry(0.045, 0.045, BW - 0.04, 20), M.roller, { pos: [OX + x, beltTop - 0.05, 0], rot: [Math.PI / 2, 0, 0] });
    r.userData.sec = s; rollers.push(r);
  }
  // legs + cross braces
  for (const x of [s.x0 + 0.12, s.x1 - 0.12]) {
    for (const z of [-BW / 2 + 0.02, BW / 2 - 0.02]) mesh(new THREE.BoxGeometry(0.06, beltTop - 0.06, 0.06), M.frame, { pos: [OX + x, (beltTop - 0.06) / 2, z] });
    mesh(new THREE.BoxGeometry(0.05, 0.05, BW), M.frame, { pos: [OX + x, 0.14, 0] });
    for (const z of [-BW / 2 + 0.02, BW / 2 - 0.02]) mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 12), M.dark, { pos: [OX + x, 0.01, z] });
  }
  // drive gearmotor on the -z side
  const gx = OX + s.x1 - 0.25, gz = -BW / 2 - 0.16;
  mesh(new THREE.BoxGeometry(0.18, 0.18, 0.16), M.gear, { pos: [gx, beltTop - 0.1, gz] });
  mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.26, 18), M.motor, { pos: [gx - 0.2, beltTop - 0.1, gz], rot: [0, 0, Math.PI / 2] });
  mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.02, 18), M.dark, { pos: [gx - 0.34, beltTop - 0.1, gz], rot: [0, 0, Math.PI / 2] });
  // label
  const lab = TX.labelSprite(s.name, 0.18); lab.position.set(cx, beltTop + 0.85, BW / 2 + 0.25); scene.add(lab);
  if (s.zone !== undefined) {
    // LED tower + rail strip
    const pole = mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.45, 10), M.alu, { pos: [OX + s.x0 + 0.2, beltTop + 0.22, BW / 2 + 0.12] });
    const lm = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0x000000, emissiveIntensity: 2.2, roughness: 0.3 });
    const led = mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.12, 20), lm, { pos: [OX + s.x0 + 0.2, beltTop + 0.5, BW / 2 + 0.12] });
    mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 20), M.dark, { pos: [OX + s.x0 + 0.2, beltTop + 0.57, BW / 2 + 0.12] });
    const light = new THREE.PointLight(0x22c55e, 0.6, 1.6); light.position.copy(led.position); scene.add(light);
    const sm = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0x000000, emissiveIntensity: 1.6 });
    const strip = mesh(new THREE.BoxGeometry(len - 0.1, 0.015, 0.012), sm, { pos: [cx, beltTop + 0.02, BW / 2 + 0.045], cast: false });
    leds[s.zone] = { mat: lm, strip: sm, light };
  }
}
// zone-boundary floor hazard tape under the conveyor
mesh(new THREE.PlaneGeometry(0.15, BW + 0.6), M.hazard, { pos: [OX + C.LC, 0.003, 0], rot: [-Math.PI / 2, 0, 0], cast: false });

// ---------- gantry, camera and scan fan ----------
const camX = OX + C.CAM_X, gH = beltTop + 1.25;
for (const z of [-BW / 2 - 0.25, BW / 2 + 0.25]) {
  mesh(new THREE.BoxGeometry(0.08, gH, 0.08), M.yellow, { pos: [camX, gH / 2, z] });
  mesh(new THREE.BoxGeometry(0.3, 0.02, 0.3), M.dark, { pos: [camX, 0.01, z] });
}
mesh(new THREE.BoxGeometry(0.1, 0.1, BW + 0.6), M.yellow, { pos: [camX, gH, 0] });
mesh(new THREE.BoxGeometry(0.16, 0.12, 0.2), M.dark, { pos: [camX, gH - 0.11, 0] });
mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.06, 18), M.glass, { pos: [camX, gH - 0.19, 0] });
const fanGeo = new THREE.BufferGeometry();
{
  const y0 = gH - 0.22, y1 = beltTop + 0.005, hw = BW / 2 - 0.02, d = 0.03;
  const v = [0, y0, 0, -d, y1, -hw, -d, y1, hw, 0, y0, 0, d, y1, hw, d, y1, -hw];
  fanGeo.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); fanGeo.computeVertexNormals();
}
const fanMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
const fan = new THREE.Mesh(fanGeo, fanMat); fan.position.x = camX; scene.add(fan);
const scanLine = mesh(new THREE.BoxGeometry(0.02, 0.004, BW - 0.06), new THREE.MeshBasicMaterial({ color: 0x7dd3fc }), { pos: [camX, beltTop + 0.004, 0], cast: false });
const camLab = TX.labelSprite("CAMERA GATE", 0.16); camLab.position.set(camX, gH + 0.3, 0); scene.add(camLab);

// ---------- exit bin ----------
const exitX = OX + C.LC + C.NZ * C.LZ;
const bin = new THREE.Group(); bin.position.set(exitX + 0.55, 0, 0); scene.add(bin);
const binMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.6, metalness: 0.2 });
mesh(new THREE.BoxGeometry(0.9, 0.04, 1.1), binMat, { pos: [0, 0.02, 0], parent: bin });
for (const [x, z, w, d] of [[-0.45, 0, 0.04, 1.1], [0.45, 0, 0.04, 1.1], [0, -0.55, 0.9, 0.04], [0, 0.55, 0.9, 0.04]])
  mesh(new THREE.BoxGeometry(w, 0.32, d), binMat, { pos: [x, 0.16, z], parent: bin });
// chute
mesh(new THREE.BoxGeometry(0.5, 0.02, BW - 0.1), M.alu, { pos: [exitX + 0.2, beltTop - 0.1, 0], rot: [0, 0, -0.45] });
const binLab = TX.labelSprite("EXIT BIN", 0.16); binLab.position.set(exitX + 0.55, 0.85, 0); scene.add(binLab);

// ---------- packages ----------
const [PL, PW, PH] = C.PK;
const boxGeo = new THREE.BoxGeometry(PL, PH, PW);
const pkgMeshes = new Map();
let binned = [];
function pkgMesh(id) {
  let m = pkgMeshes.get(id);
  if (!m) {
    m = mesh(boxGeo, M.box); m.rotation.y = (Math.random() - 0.5) * 0.04;
    pkgMeshes.set(id, m);
  }
  return m;
}

// ---------- simulation state + HUD ----------
const $ = (id) => document.getElementById(id);
const cfg = { MODE: "vision", PATTERN: "sparse", SEED: 42, speed: 1 };
let sim, prevPos = new Map(), acc = 0, playing = false, lastEvt = 0;
function segSetup(id, key, parse = (v) => v, after) {
  const seg = $(id);
  const sync = () => seg.querySelectorAll("button").forEach((b) => b.classList.toggle("on", String(cfg[key]) === b.dataset.v));
  seg.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; cfg[key] = parse(b.dataset.v); sync(); after?.(); });
  sync();
}
segSetup("modeSeg", "MODE", String, () => reset());
segSetup("patSeg", "PATTERN", String, () => reset());
segSetup("spdSeg", "speed", Number);
$("seed").onchange = () => { cfg.SEED = Math.max(0, parseInt($("seed").value || "0", 10)); reset(); };
$("play").onclick = () => { if (sim.finished) reset(); playing = !playing; syncPlay(); };
$("step").onclick = () => { playing = false; syncPlay(); if (!sim.finished) { snapshot(); sim.step(); acc = C.DT; } };
$("reset").onclick = () => reset();
$("compare").onclick = () => showCompare();
$("cmpClose").onclick = () => $("cmpModal").classList.remove("open");
$("cmpModal").onclick = (e) => { if (e.target.id === "cmpModal") $("cmpModal").classList.remove("open"); };
hudToggle($("hud"));
function syncPlay() { $("play").textContent = playing ? "❚❚ Pause" : "▶ Play"; $("runDot").style.background = playing ? "var(--ok)" : "var(--warn)"; }

const zoneRows = $("zoneRows");
zoneRows.innerHTML = [0, 1, 2].map((i) => '<tr><td>Zone ' + (i + 1) + '</td><td><span class="state" id="zs' + i + '"></span></td><td class="mono" id="zp' + i + '"></td><td class="mono" id="ze' + i + '"></td><td class="mono" id="zr' + i + '"></td></tr>').join("");
const cssCol = (a) => "rgb(" + a.map((v) => Math.round(v * 255)).join(",") + ")";

function reset() {
  sim = new ConveyorSim({ MODE: cfg.MODE, PATTERN: cfg.PATTERN, SEED: cfg.SEED });
  for (const m of pkgMeshes.values()) scene.remove(m);
  pkgMeshes.clear(); for (const b of binned) scene.remove(b.m); binned = [];
  prevPos = new Map(); acc = 0; lastEvt = 0; $("log").innerHTML = "";
  $("status").textContent = cfg.MODE + " · " + cfg.PATTERN + " · " + sim.arrivals.length + " arrivals scheduled";
  updateHud(true);
}
function snapshot() { prevPos = new Map(sim.packages.map((p) => [p.id, p.x])); }
function log(msg) { const d = document.createElement("div"); d.textContent = msg; $("log").prepend(d); }

let hudTick = 0;
function updateHud(force) {
  if (!force && ++hudTick % 4) return;
  const s = sim.summary();
  $("simT").textContent = sim.t.toFixed(1);
  sim.zones.forEach((z, i) => {
    const el = $("zs" + i); el.textContent = z.state; el.style.background = cssCol(COLORS[z.state]); el.style.color = z.state === "SLEEP" ? "#dbeafe" : "#06110a";
    $("zp" + i).textContent = sim.power(z).toFixed(2) + " kW"; $("ze" + i).textContent = z.energy.toFixed(1) + " kJ"; $("zr" + i).textContent = z.restarts;
  });
  $("kE").textContent = s.energy.toFixed(1) + " kJ"; $("kR").textContent = s.restarts;
  $("kW").textContent = s.avgWait.toFixed(2) + " / " + s.maxWait.toFixed(2) + " s";
  $("kD").textContent = s.delivered + " (" + s.throughputPerMin.toFixed(1) + "/min)";
  $("kB").textContent = s.onBelt + " / " + s.queued; $("kM").textContent = s.misses;
  drawChart($("chart"), {
    series: [{ color: "#22c55e", step: true, points: sim.history.map((h) => [h.t, h.power]) }],
    xMin: 0, xMax: 60, yMin: 0, yMax: 1.2, fmt: (v) => v.toFixed(1),
    hlines: [{ y: 3 * C.P_IDLE, color: "rgba(245,158,11,.6)", label: "3×idle" }],
  });
  for (; lastEvt < sim.events.length; lastEvt++) {
    const e = sim.events[lastEvt];
    log(e.t.toFixed(2).padStart(6) + "s  " + (e.ev === "miss" ? "camera MISSED pkg #" + e.id : "Z" + (e.zone + 1) + " " + e.ev + " — " + e.why));
    if (e.ev === "miss") flash(0xef4444);
  }
  if (sim.finished) { playing = false; syncPlay(); $("status").textContent = "60 s horizon complete — Reset to rerun"; }
}

let flashT = 0, flashCol = new THREE.Color(0x38bdf8);
function flash(c) { flashT = 0.35; flashCol.set(c); }
const detected = new Set();

function showCompare() {
  const res = compareModes(cfg.PATTERN, cfg.SEED);
  $("cmpPat").textContent = cfg.PATTERN; $("cmpSeed").textContent = cfg.SEED;
  $("cmpRows").innerHTML = res.map((r) => "<tr><td>" + r.mode + "</td><td>" + r.energy.toFixed(1) + "</td><td>" + (r.mode === "always" ? "—" : r.savedPct.toFixed(1) + "%") + "</td><td>" + r.restarts + "</td><td>" + r.avgWait.toFixed(2) + "</td><td>" + r.maxWait.toFixed(2) + "</td><td>" + r.delivered + "/" + r.spawned + "</td></tr>").join("");
  $("cmpAll").innerHTML = PATTERNS.map((p) => { const r = compareModes(p, cfg.SEED); return "<tr><td>" + p + "</td>" + r.map((x) => "<td>" + x.energy.toFixed(1) + " kJ</td>").join("") + "<td>" + r[2].savedPct.toFixed(1) + "%</td></tr>"; }).join("");
  $("cmpModal").classList.add("open");
}

// ---------- render loop ----------
const clock = new THREE.Clock();
const tmpC = new THREE.Color();
function frame() {
  const dt = Math.min(clock.getDelta(), 0.1);
  if (playing && !sim.finished) {
    acc += dt * cfg.speed;
    let n = 0;
    while (acc >= C.DT && n < 40 && !sim.finished) { snapshot(); sim.step(); acc -= C.DT; n++; }
    updateHud();
  }
  const alpha = playing ? Math.min(1, acc / C.DT) : 1;
  // packages
  const live = new Set();
  for (const p of sim.packages) {
    live.add(p.id);
    const m = pkgMesh(p.id);
    const x0 = prevPos.has(p.id) ? prevPos.get(p.id) : p.x;
    const x = x0 + (p.x - x0) * alpha;
    m.position.set(OX + x - PL / 2, beltTop + PH / 2, 0);
    if (p.detected && !detected.has(p.id)) { detected.add(p.id); flash(0x22c55e); }
  }
  for (const [id, m] of pkgMeshes) if (!live.has(id)) {
    pkgMeshes.delete(id);
    const k = binned.length;
    binned.push({ m, t: 0, from: m.position.clone(), to: new THREE.Vector3(exitX + 0.35 + (k % 2) * 0.35, 0.04 + PH / 2 + Math.floor(k / 6) * PH, -0.3 + (Math.floor(k / 2) % 3) * 0.3), spin: Math.random() - 0.5 });
  }
  for (const b of binned) if (b.t < 1) {
    b.t = Math.min(1, b.t + dt * 2.2 * Math.max(1, cfg.speed * 0.6));
    b.m.position.lerpVectors(b.from, b.to, b.t); b.m.position.y += Math.sin(b.t * Math.PI) * 0.15;
    b.m.rotation.y = b.spin * b.t; b.m.rotation.z = -0.4 * Math.sin(b.t * Math.PI);
  }
  // belts + rollers + LEDs
  for (const s of belts) {
    let v = 0;
    if (s.zone === undefined) v = 1; else { const st = sim.zones[s.zone].state; v = st === "RUN" || st === "IDLE" ? 1 : st === "WAKING" ? 0.5 : 0; }
    if (playing) s.tex.offset.x -= v * C.V * dt * cfg.speed * 2;
    s.spin = v;
  }
  for (const r of rollers) if (playing) r.rotation.y -= (r.userData.sec.spin ?? 1) * (C.V / 0.045) * dt * cfg.speed;
  const pulse = 0.6 + 0.4 * Math.sin(performance.now() / 120);
  sim.zones.forEach((z, i) => {
    const c = col(COLORS[z.state]); const L = leds[i];
    const k = z.state === "WAKING" ? pulse : 1;
    L.mat.color.copy(c); L.mat.emissive.copy(c).multiplyScalar(k); L.strip.color.copy(c); L.strip.emissive.copy(c).multiplyScalar(0.8 * k);
    L.light.color.copy(c); L.light.intensity = 0.7 * k;
  });
  // scan fan
  flashT = Math.max(0, flashT - dt);
  tmpC.set(0x38bdf8).lerp(flashCol, flashT / 0.35);
  fanMat.color.copy(tmpC); fanMat.opacity = 0.16 + 0.05 * Math.sin(performance.now() / 300) + flashT * 0.8;
  scanLine.material.color.copy(tmpC);
  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
reset(); syncPlay();
// auto-play on load (paused under ?paused)
if (!new URLSearchParams(location.search).has("paused")) { playing = true; syncPlay(); }
if (isMobile) $("hud").classList.add("collapsed"), document.querySelector(".toggle-hud").textContent = "▲";
$("loading").remove();
requestAnimationFrame(frame);
window.__sim = () => sim; window.__compare = compareModes;
