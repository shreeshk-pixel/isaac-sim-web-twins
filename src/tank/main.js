import * as THREE from "three";
import { createStage, addLights, mesh, hudToggle, isMobile } from "../shared/stage.js";
import * as TX from "../shared/textures.js";
import { drawChart } from "../shared/chart.js";
import { TankSim, TANK, runAcceptanceTests } from "./sim.js";

const { scene, camera, renderer, controls, canvas } = createStage({ camPos: [3.4, 2.5, 3.9], target: [0.1, 1.05, 0], fov: 45, bg: 0x1a1f27 });
scene.fog = new THREE.Fog(0x1a1f27, 12, 30);
addLights(scene, { sun: [3, 7, 5], shadowSize: 5, intensity: 2.0 });

const M = {
  floor: new THREE.MeshStandardMaterial({ map: TX.concrete([6, 6]), color: 0xb8c0c8, roughness: 0.85 }),
  wall: new THREE.MeshStandardMaterial({ color: 0xd9dde2, roughness: 0.95 }),
  steel: new THREE.MeshStandardMaterial({ map: TX.brushedMetal("#9ea7b0"), roughness: 0.35, metalness: 0.85 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.5, metalness: 0.3 }),
  red: new THREE.MeshStandardMaterial({ color: 0xc81e1e, roughness: 0.35, metalness: 0.3 }),
  pipe: new THREE.MeshStandardMaterial({ color: 0xcfd6dd, roughness: 0.3, metalness: 0.8 }),
  orange: new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 }),
  brass: new THREE.MeshStandardMaterial({ color: 0xb08d57, roughness: 0.35, metalness: 0.9 }),
  benchTop: new THREE.MeshStandardMaterial({ map: TX.woodish(), roughness: 0.6 }),
  bench: new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.7 }),
  grey: new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.6 }),
  hazard: new THREE.MeshStandardMaterial({ map: TX.hazard([10, 1]), roughness: 0.7 }),
  grate: new THREE.MeshStandardMaterial({ map: TX.grate(), roughness: 0.6, metalness: 0.7 }),
  acrylic: new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false }),
  water: new THREE.MeshStandardMaterial({ color: 0x2b7bd6, transparent: true, opacity: 0.55, roughness: 0.1, metalness: 0.1, depthWrite: false }),
  surface: new THREE.MeshStandardMaterial({ color: 0x5aa7f0, transparent: true, opacity: 0.7, roughness: 0.05, metalness: 0.2, side: THREE.DoubleSide, depthWrite: false }),
  stream: new THREE.MeshStandardMaterial({ color: 0x9cd3ff, transparent: true, opacity: 0.65, roughness: 0.05, map: TX.water(), depthWrite: false }),
};
const lamp = (c = 0x333333) => new THREE.MeshStandardMaterial({ color: c, emissive: 0x000000, emissiveIntensity: 2.2, roughness: 0.3 });

// ---------- lab room ----------
mesh(new THREE.PlaneGeometry(30, 30), M.floor, { rot: [-Math.PI / 2, 0, 0], cast: false });
mesh(new THREE.PlaneGeometry(14, 4), M.wall, { pos: [0, 2, -3.6], cast: false });
mesh(new THREE.PlaneGeometry(10, 4), M.wall, { pos: [-5.5, 2, 1], rot: [0, Math.PI / 2, 0], cast: false });
mesh(new THREE.PlaneGeometry(14, 0.12), new THREE.MeshStandardMaterial({ color: 0x334155 }), { pos: [0, 0.06, -3.59], cast: false });
for (const x of [-3, 0, 3]) { // ceiling light panels
  mesh(new THREE.BoxGeometry(1.2, 0.04, 0.5), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1.5 }), { pos: [x, 3.6, -1], cast: false });
}
// whiteboard
mesh(new THREE.BoxGeometry(2.4, 1.1, 0.03), new THREE.MeshStandardMaterial({ map: TX.labelTexture("Q1 = (/I1 + Q1) · /I2 · I3", { w: 1024, h: 470, bg: "#f8fafc", fg: "#1e3a8a", font: "bold 64px ui-monospace, monospace" }) }), { pos: [-2.3, 2.15, -3.57] });
// benches along the back wall
function bench(x, z, w, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
  mesh(new THREE.BoxGeometry(w, 0.05, 0.75), M.benchTop, { pos: [0, 0.9, 0], parent: g });
  mesh(new THREE.BoxGeometry(w - 0.05, 0.8, 0.7), M.bench, { pos: [0, 0.45, 0], parent: g });
  for (let i = 0; i < Math.floor(w / 0.6); i++) mesh(new THREE.BoxGeometry(0.02, 0.1, 0.02), M.steel, { pos: [-w / 2 + 0.3 + i * 0.6, 0.75, 0.36], parent: g, cast: false });
  return g;
}
const b1 = bench(0.6, -3.15, 5.2);
const b2 = bench(-5.1, 0.2, 3.2, Math.PI / 2);
// instruments on bench: oscilloscope, power supply, beakers, flasks
const scopeTex = (() => { const c = document.createElement("canvas"); c.width = 256; c.height = 160; const x = c.getContext("2d"); x.fillStyle = "#03140c"; x.fillRect(0, 0, 256, 160); x.strokeStyle = "rgba(34,197,94,.25)"; for (let i = 0; i < 256; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 160); x.stroke(); } for (let i = 0; i < 160; i += 32) { x.beginPath(); x.moveTo(0, i); x.lineTo(256, i); x.stroke(); } x.strokeStyle = "#4ade80"; x.lineWidth = 2; x.beginPath(); for (let i = 0; i < 256; i++) x.lineTo(i, 80 + 40 * Math.sin(i / 14)); x.stroke(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const osc = new THREE.Group(); osc.position.set(-1.0, 0.925, -3.2); scene.add(osc);
mesh(new THREE.BoxGeometry(0.45, 0.28, 0.3), M.grey, { pos: [0, 0.14, 0], parent: osc });
mesh(new THREE.PlaneGeometry(0.26, 0.17), new THREE.MeshBasicMaterial({ map: scopeTex }), { pos: [-0.06, 0.15, 0.151], parent: osc, cast: false });
for (let i = 0; i < 6; i++) mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.02, 10), M.dark, { pos: [0.13 + (i % 2) * 0.05, 0.22 - Math.floor(i / 2) * 0.06, 0.155], rot: [Math.PI / 2, 0, 0], parent: osc });
const psu = new THREE.Group(); psu.position.set(-0.4, 0.925, -3.2); scene.add(psu);
mesh(new THREE.BoxGeometry(0.3, 0.16, 0.28), new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.5 }), { pos: [0, 0.08, 0], parent: psu });
mesh(new THREE.PlaneGeometry(0.12, 0.05), new THREE.MeshBasicMaterial({ map: TX.labelTexture("24.0V", { w: 256, h: 100, bg: "#111", fg: "#f87171", font: "bold 64px ui-monospace" }) }), { pos: [-0.06, 0.1, 0.141], parent: psu, cast: false });
const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.25, roughness: 0.05, depthWrite: false });
for (let i = 0; i < 4; i++) {
  mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.14, 20, 1, true), glassMat, { pos: [2.2 + i * 0.16, 0.995, -3.0], cast: false });
  mesh(new THREE.CylinderGeometry(0.047, 0.047, 0.06 + i * 0.02, 20), new THREE.MeshStandardMaterial({ color: [0x60a5fa, 0x34d399, 0xfbbf24, 0xf472b6][i], transparent: true, opacity: 0.7 }), { pos: [2.2 + i * 0.16, 0.955 + i * 0.01, -3.0], cast: false });
}
// monitor mirroring the live trend
const monCanvas = document.createElement("canvas"); monCanvas.width = 512; monCanvas.height = 300;
const monTex = new THREE.CanvasTexture(monCanvas); monTex.colorSpace = THREE.SRGBColorSpace;
const mon = new THREE.Group(); mon.position.set(1.0, 0.925, -3.2); scene.add(mon);
mesh(new THREE.BoxGeometry(0.2, 0.02, 0.15), M.dark, { pos: [0, 0.01, 0], parent: mon });
mesh(new THREE.BoxGeometry(0.04, 0.3, 0.04), M.dark, { pos: [0, 0.16, -0.02], parent: mon });
mesh(new THREE.BoxGeometry(0.78, 0.46, 0.04), M.dark, { pos: [0, 0.48, 0], parent: mon });
mesh(new THREE.PlaneGeometry(0.74, 0.42), new THREE.MeshBasicMaterial({ map: monTex }), { pos: [0, 0.48, 0.021], parent: mon, cast: false });
// shelf with boxes on back wall
mesh(new THREE.BoxGeometry(2, 0.03, 0.3), M.bench, { pos: [2.6, 2.0, -3.45] });
for (let i = 0; i < 5; i++) mesh(new THREE.BoxGeometry(0.3, 0.2 + (i % 3) * 0.05, 0.25), new THREE.MeshStandardMaterial({ color: [0x64748b, 0x0ea5e9, 0x94a3b8, 0x1d4ed8, 0x475569][i] }), { pos: [1.8 + i * 0.38, 2.12, -3.45] });

// ---------- rig geometry constants ----------
const TT = 0.75;             // table top height
const W = TANK.TANK_W, D = TANK.TANK_D, H = TANK.TANK_H, wt = 0.012;
const base = TT + 0.035;     // inner tank floor
const tankX = -0.1;

// steel table with levelling feet
const table = new THREE.Group(); scene.add(table);
mesh(new THREE.BoxGeometry(2.3, 0.03, 1.0), M.steel, { pos: [0, TT - 0.015, 0], parent: table });
for (const x of [-1.1, 1.1]) for (const z of [-0.46, 0.46]) {
  mesh(new THREE.BoxGeometry(0.05, TT - 0.08, 0.05), M.steel, { pos: [x, (TT - 0.08) / 2 + 0.05, z], parent: table });
  mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.05, 10), M.steel, { pos: [x, 0.04, z], parent: table });
  mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.02, 16), M.dark, { pos: [x, 0.01, z], parent: table });
}
for (const z of [-0.46, 0.46]) mesh(new THREE.BoxGeometry(2.2, 0.04, 0.04), M.steel, { pos: [0, 0.2, z], parent: table });
for (const x of [-1.1, 1.1]) mesh(new THREE.BoxGeometry(0.04, 0.04, 0.92), M.steel, { pos: [x, 0.2, 0], parent: table });
for (const x of [-1.1, 1.1]) mesh(new THREE.BoxGeometry(0.05, 0.06, 0.95), M.steel, { pos: [x, TT - 0.06, 0], parent: table });

// acrylic tank (open top)
const tank = new THREE.Group(); tank.position.set(tankX, 0, 0); scene.add(tank);
mesh(new THREE.BoxGeometry(W + 0.1, 0.02, D + 0.1), M.dark, { pos: [0, TT + 0.01, 0], parent: tank });
mesh(new THREE.BoxGeometry(W + 2 * wt, 0.015, D + 2 * wt), M.acrylic, { pos: [0, base - 0.008, 0], parent: tank, cast: false });
for (const [x, z, w, d] of [[-(W + wt) / 2, 0, wt, D], [(W + wt) / 2, 0, wt, D], [0, -(D + wt) / 2, W + 2 * wt, wt], [0, (D + wt) / 2, W + 2 * wt, wt]])
  mesh(new THREE.BoxGeometry(w, H, d), M.acrylic, { pos: [x, base + H / 2, z], parent: tank, cast: false });
// aluminium corner posts + top rim
for (const x of [-(W / 2 + wt), W / 2 + wt]) for (const z of [-(D / 2 + wt), D / 2 + wt]) mesh(new THREE.BoxGeometry(0.025, H, 0.025), M.steel, { pos: [x, base + H / 2, z], parent: tank });
for (const z of [-(D / 2 + wt), D / 2 + wt]) mesh(new THREE.BoxGeometry(W + 0.05, 0.02, 0.025), M.steel, { pos: [0, base + H, z], parent: tank });
for (const x of [-(W / 2 + wt), W / 2 + wt]) mesh(new THREE.BoxGeometry(0.025, 0.02, D + 0.05), M.steel, { pos: [x, base + H, 0], parent: tank });
// level scale on the front wall
const scaleTex = (() => { const c = document.createElement("canvas"); c.width = 64; c.height = 1100; const x = c.getContext("2d"); x.fillStyle = "rgba(0,0,0,0)"; x.fillRect(0, 0, 64, 1100); x.fillStyle = "#e2e8f0"; x.font = "bold 22px sans-serif"; for (let i = 0; i <= 110; i++) { const y = 1100 - i * 10; x.fillRect(0, y - 1, i % 10 ? 14 : 30, 2); if (i % 10 === 0 && i > 0 && i < 110) x.fillText((i / 100).toFixed(1), 32, y + 8); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
mesh(new THREE.PlaneGeometry(0.06, H), new THREE.MeshBasicMaterial({ map: scaleTex, transparent: true, depthWrite: false }), { pos: [-W / 2 + 0.06, base + H / 2, D / 2 + wt + 0.002], parent: tank, cast: false });
// threshold marks
for (const [hh, c] of [[TANK.LOW_SENSOR_H, 0xf59e0b], [TANK.HIGH_SENSOR_H, 0xef4444]])
  mesh(new THREE.PlaneGeometry(W, 0.004), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.7 }), { pos: [0, base + hh, D / 2 + wt + 0.003], parent: tank, cast: false });

// water body + animated surface
const water = mesh(new THREE.BoxGeometry(W - 0.004, 1, D - 0.004), M.water, { parent: tank, cast: false });
water.renderOrder = 1;
const surfGeo = new THREE.PlaneGeometry(W - 0.006, D - 0.006, 36, 18); surfGeo.rotateX(-Math.PI / 2);
const surfBase = surfGeo.attributes.position.array.slice();
const surface = mesh(surfGeo, M.surface, { parent: tank, cast: false }); surface.renderOrder = 2;

// sensor rod + low/high sensors (inside, right-back corner)
const rodX = W / 2 - 0.12, rodZ = -D / 2 + 0.08;
mesh(new THREE.CylinderGeometry(0.008, 0.008, H + 0.12, 10), M.steel, { pos: [rodX, base + (H + 0.12) / 2, rodZ], parent: tank });
mesh(new THREE.BoxGeometry(0.14, 0.03, 0.05), M.steel, { pos: [rodX + 0.06, base + H + 0.02, rodZ], parent: tank });
mesh(new THREE.BoxGeometry(0.07, 0.05, 0.05), M.dark, { pos: [rodX, base + H + 0.08, rodZ], parent: tank });
const sensorLeds = {};
for (const [key, hh, name] of [["low", TANK.LOW_SENSOR_H, "LOW 0.25 m"], ["high", TANK.HIGH_SENSOR_H, "HIGH 0.95 m"]]) {
  mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.05, 14), M.dark, { pos: [rodX, base + hh, rodZ], parent: tank });
  const m = lamp(); const led = mesh(new THREE.SphereGeometry(0.014, 12, 8), m, { pos: [rodX, base + hh, rodZ + 0.025], parent: tank, cast: false });
  sensorLeds[key] = m;
  const lab = TX.labelSprite(name, 0.07); lab.position.set(tankX + rodX + 0.28, base + hh, rodZ); scene.add(lab);
}

// pump + motor on the floor, left
const pump = new THREE.Group(); pump.position.set(-1.75, 0, 0.1); scene.add(pump);
mesh(new THREE.BoxGeometry(0.75, 0.06, 0.38), M.dark, { pos: [0, 0.03, 0], parent: pump });
mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.36, 24), M.red, { pos: [-0.12, 0.2, 0], rot: [0, 0, Math.PI / 2], parent: pump });
for (let i = 0; i < 10; i++) mesh(new THREE.BoxGeometry(0.3, 0.008, 0.012), M.red, { pos: [-0.12, 0.2 + 0.112 * Math.cos(i * 0.63), 0.112 * Math.sin(i * 0.63)], rot: [i * 0.63, 0, 0], parent: pump });
mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.02, 24), M.dark, { pos: [-0.31, 0.2, 0], rot: [0, 0, Math.PI / 2], parent: pump });
mesh(new THREE.BoxGeometry(0.12, 0.08, 0.1), M.dark, { pos: [-0.12, 0.34, 0], parent: pump }); // terminal box
const volute = mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 28), M.red, { pos: [0.16, 0.2, 0], rot: [0, 0, Math.PI / 2], parent: pump });
mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.16, 16), M.red, { pos: [0.28, 0.2, 0], rot: [0, 0, Math.PI / 2], parent: pump }); // suction
mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.18, 16), M.red, { pos: [0.16, 0.38, 0], parent: pump }); // discharge
const fanBlade = new THREE.Group(); fanBlade.position.set(-0.33, 0.2, 0); pump.add(fanBlade);
for (let i = 0; i < 4; i++) mesh(new THREE.BoxGeometry(0.004, 0.16, 0.03), M.grey, { rot: [i * Math.PI / 4, 0, 0], parent: fanBlade });
const pumpLampMat = lamp(); mesh(new THREE.SphereGeometry(0.03, 16, 10), pumpLampMat, { pos: [-0.12, 0.41, 0], parent: pump, cast: false });
const pumpLight = new THREE.PointLight(0x22c55e, 0.5, 1.2); pumpLight.position.set(-1.87, 0.5, 0.1); scene.add(pumpLight);
const pLab = TX.labelSprite("PUMP 0.006 m³/s", 0.08); pLab.position.set(-1.75, 0.65, 0.1); scene.add(pLab);
// suction pipe into the floor sump
mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.3, 14), M.pipe, { pos: [-1.75 + 0.42, 0.2, 0.1], rot: [0, 0, Math.PI / 2] });
mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.2, 14), M.pipe, { pos: [-1.75 + 0.57, 0.1, 0.1] });
mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.01, 24), M.grate, { pos: [-1.75 + 0.57, 0.005, 0.1], cast: false });

// pipe helper (straight runs + elbows)
function pipeRun(pts, r = 0.032, mat = M.pipe) {
  for (let i = 0; i < pts.length - 1; i++) {
    const a = new THREE.Vector3(...pts[i]), b = new THREE.Vector3(...pts[i + 1]);
    const len = a.distanceTo(b), m = mesh(new THREE.CylinderGeometry(r, r, len, 16), mat);
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    if (i > 0) mesh(new THREE.SphereGeometry(r * 1.25, 14, 10), mat, { pos: pts[i] });
  }
}
// overhead supply pipe ending above the tank
const inletX = tankX - 0.3, inletY = base + H + 0.22;
pipeRun([[-1.59, 0.47, 0.1], [-1.59, 2.3, 0.1], [inletX, 2.3, 0.1], [inletX, inletY, 0.1]]);
mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.05, 16), M.brass, { pos: [inletX, inletY - 0.02, 0.1] });
for (const x of [-1.0, inletX + 0.35]) mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.3, 8), M.steel, { pos: [x, 2.95, 0.1], cast: false }); // ceiling hangers
// inlet stream
const inStream = mesh(new THREE.CylinderGeometry(0.022, 0.03, 1, 14, 1, true), M.stream, { cast: false });
inStream.renderOrder = 3;

// outlet pipe + orange ball valve + falling stream
const outY = base + 0.05, outX0 = tankX + W / 2 + wt, drainX = 1.35;
pipeRun([[outX0, outY, 0.1], [drainX, outY, 0.1], [drainX, 0.5, 0.1]], 0.025);
mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.02, 16), M.steel, { pos: [outX0 + 0.01, outY, 0.1], rot: [0, 0, Math.PI / 2] });
const valve = new THREE.Group(); valve.position.set(0.95, outY, 0.1); scene.add(valve);
const vbody = mesh(new THREE.SphereGeometry(0.05, 18, 12), M.brass, { parent: valve });
mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.14, 16), M.brass, { rot: [0, 0, Math.PI / 2], parent: valve });
mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.06, 10), M.steel, { pos: [0, 0.07, 0], parent: valve });
const handle = new THREE.Group(); handle.position.set(0, 0.1, 0); valve.add(handle);
mesh(new THREE.BoxGeometry(0.2, 0.018, 0.035), M.orange, { pos: [0.08, 0, 0], parent: handle });
mesh(new THREE.BoxGeometry(0.06, 0.03, 0.05), M.orange, { parent: handle });
const vLab = TX.labelSprite("TAP (click)", 0.07); vLab.position.set(0.95, outY + 0.28, 0.1); scene.add(vLab);
const outStream = mesh(new THREE.CylinderGeometry(0.018, 0.024, 1, 14, 1, true), M.stream, { cast: false });
outStream.position.set(drainX, 0.25, 0.1); outStream.scale.y = 0.5; outStream.renderOrder = 3;
// floor drain grate + splash ring
mesh(new THREE.BoxGeometry(0.42, 0.01, 0.42), M.grate, { pos: [drainX, 0.005, 0.1], cast: false });
mesh(new THREE.BoxGeometry(0.46, 0.008, 0.46), M.dark, { pos: [drainX, 0.003, 0.1], cast: false });
const splash = mesh(new THREE.RingGeometry(0.03, 0.08, 24), new THREE.MeshBasicMaterial({ color: 0xbfe3ff, transparent: true, opacity: 0.5, depthWrite: false }), { pos: [drainX, 0.012, 0.1], rot: [-Math.PI / 2, 0, 0], cast: false });

// safety markings around the rig
const hz = (x, z, w, d) => mesh(new THREE.PlaneGeometry(w, d), M.hazard, { pos: [x, 0.004, z], rot: [-Math.PI / 2, 0, w > d ? 0 : Math.PI / 2], cast: false });
hz(0, 1.05, 4.9, 0.1); hz(0, -0.85, 4.9, 0.1);
mesh(new THREE.PlaneGeometry(1.9, 0.1), M.hazard, { pos: [-2.45, 0.004, 0.1], rot: [-Math.PI / 2, 0, Math.PI / 2], cast: false });
mesh(new THREE.PlaneGeometry(1.9, 0.1), M.hazard, { pos: [2.45, 0.004, 0.1], rot: [-Math.PI / 2, 0, Math.PI / 2], cast: false });
mesh(new THREE.PlaneGeometry(0.9, 0.22), new THREE.MeshBasicMaterial({ map: TX.labelTexture("⚠ WET FLOOR", { bg: "#facc15", fg: "#111", font: "bold 64px system-ui" }), transparent: true }), { pos: [drainX + 0.2, 0.005, 0.75], rot: [-Math.PI / 2, 0, 0], cast: false });

// control box on a stand (right)
const cb = new THREE.Group(); cb.position.set(2.0, 0, -0.2); cb.rotation.y = -0.35; scene.add(cb);
mesh(new THREE.BoxGeometry(0.06, 1.1, 0.06), M.steel, { pos: [0, 0.55, -0.05], parent: cb });
mesh(new THREE.BoxGeometry(0.4, 0.02, 0.4), M.dark, { pos: [0, 0.01, -0.05], parent: cb });
mesh(new THREE.BoxGeometry(0.5, 0.62, 0.2), M.grey, { pos: [0, 1.35, 0], parent: cb });
mesh(new THREE.PlaneGeometry(0.42, 0.08), new THREE.MeshBasicMaterial({ map: TX.labelTexture("LOGO! 12/24RCE", { bg: "#0f766e", fg: "#ecfeff", font: "bold 54px system-ui" }) }), { pos: [0, 1.6, 0.101], parent: cb, cast: false });
const cbLamps = {};
[["pumpOn", -0.15, 1.47, 0x22c55e, "ON"], ["pumpOff", -0.05, 1.47, 0xef4444, "OFF"], ["low", 0.05, 1.47, 0x22c55e, "LOW"], ["high", 0.15, 1.47, 0x22c55e, "HIGH"]].forEach(([k, x, y, c, t]) => {
  const m = lamp(); mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.03, 18), m, { pos: [x, y, 0.11], rot: [Math.PI / 2, 0, 0], parent: cb, cast: false });
  cbLamps[k] = { m, c: new THREE.Color(c) };
  const l = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.025), new THREE.MeshBasicMaterial({ map: TX.labelTexture(t, { w: 256, h: 80, bg: "#e5e7eb", fg: "#111", font: "bold 54px system-ui" }) }));
  l.position.set(x, y - 0.05, 0.101); cb.add(l);
});
mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 24), new THREE.MeshStandardMaterial({ color: 0xfacc15 }), { pos: [0, 1.21, 0.105], rot: [Math.PI / 2, 0, 0], parent: cb });
const stopBtn = mesh(new THREE.SphereGeometry(0.045, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0x000000, roughness: 0.3 }), { pos: [0, 1.21, 0.115], rot: [Math.PI / 2, 0, 0], parent: cb });
const sLab = TX.labelSprite("STOP (click)", 0.06); sLab.position.set(0, 1.08, 0.2); cb.add(sLab);
// cable from control box to pump
pipeRun([[2.0, 1.05, -0.25], [2.0, 0.03, -0.25], [-1.85, 0.03, -0.25], [-1.85, 0.33, 0.0]], 0.008, M.dark);

// ---------- simulation + HUD ----------
const $ = (id) => document.getElementById(id);
const st = { scale: 5, playing: true };
let sim;
const hist = [];
let lastRec = -1, lastSwitchN = 0;
function reset() {
  sim = new TankSim({ level: parseFloat($("startLevel").value), pump: $("startPump").value === "1", tap: parseInt($("tap").value, 10) / 100, stop: sim?.stopPressed ?? false, fault: $("fault").value });
  hist.length = 0; lastRec = -1; lastSwitchN = sim.switches.length;
  console.log("[tank] reset level=" + sim.h.toFixed(3) + " m pump=" + (sim.Q1 ? "ON" : "OFF"));
}
const seg = $("tsSeg");
const syncSeg = () => seg.querySelectorAll("button").forEach((b) => b.classList.toggle("on", Number(b.dataset.v) === st.scale));
seg.onclick = (e) => { const b = e.target.closest("button"); if (b) { st.scale = Number(b.dataset.v); syncSeg(); } };
syncSeg();
function setTap(v) { v = Math.max(0, Math.min(100, Math.round(v))); $("tap").value = v; $("tapV").textContent = v + "%"; if (sim) sim.tap = v / 100; }
$("tap").oninput = () => setTap(parseInt($("tap").value, 10));
function setStop(on) { sim.stopPressed = on; $("stop").classList.toggle("on", on); $("stop").textContent = on ? "■ STOP latched — release" : "■ STOP (I3)"; console.log("[tank] stop " + (on ? "pressed" : "released")); }
$("stop").onclick = () => setStop(!sim.stopPressed);
$("play").onclick = () => { st.playing = !st.playing; $("play").textContent = st.playing ? "❚❚ Pause" : "▶ Play"; $("runDot").style.background = st.playing ? "var(--ok)" : "var(--warn)"; };
$("reset").onclick = () => reset();
$("startLevel").oninput = () => { $("startLevelV").textContent = parseFloat($("startLevel").value).toFixed(2) + " m"; };
$("fault").onchange = () => { sim.fault = $("fault").value; };
$("tests").onclick = () => {
  const r = runAcceptanceTests();
  $("tRows").innerHTML = r.map((x) => "<tr><td>" + x.id + " " + x.name + "</td><td class='" + (x.pass ? "pass" : "fail") + "'>" + (x.pass ? "PASS" : "FAIL") + "</td><td style='text-align:left'>" + x.detail + "</td></tr>").join("") +
    "<tr><td>T7 LOGO! simulation</td><td style='color:var(--mute)'>n/a</td><td style='text-align:left'>Needs LOGO! Soft Comfort; the ladder panel evaluates the identical rung Q1 = (/I1 + Q1)·/I2·I3 every scan.</td></tr>";
  $("tModal").classList.add("open");
};
$("tClose").onclick = () => $("tModal").classList.remove("open");
$("tModal").onclick = (e) => { if (e.target.id === "tModal") $("tModal").classList.remove("open"); };
hudToggle($("hud"));

// ladder drawing
function drawLadder(cv) {
  const dpr = Math.min(devicePixelRatio || 1, 2), Wc = cv.clientWidth, Hc = cv.clientHeight;
  if (cv.width !== Math.round(Wc * dpr)) { cv.width = Math.round(Wc * dpr); cv.height = Math.round(Hc * dpr); }
  const x = cv.getContext("2d"); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, Wc, Hc);
  const on = "#22c55e", off = "#64748b";
  const { I1, I2, I3, Q1 } = sim;
  const p1 = !I1 || Q1, p2 = p1 && !I2, p3 = p2 && I3;
  const y1 = 42, y2 = 88, L = 10, Rr = Wc - 10, sx = (Wc - 20) / 6;
  const line = (a, b, c, d, col) => { x.strokeStyle = col; x.lineWidth = 2.5; x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); };
  line(L, 10, L, Hc - 10, on); line(Rr, 10, Rr, Hc - 10, off);
  const contact = (cx, y, label, nc, closed, powered) => {
    const col = closed ? on : off;
    x.strokeStyle = col; x.lineWidth = 2.5; x.beginPath(); x.moveTo(cx - 8, y - 11); x.lineTo(cx - 8, y + 11); x.moveTo(cx + 8, y - 11); x.lineTo(cx + 8, y + 11); x.stroke();
    if (nc) { x.beginPath(); x.moveTo(cx - 12, y + 12); x.lineTo(cx + 12, y - 12); x.stroke(); }
    x.fillStyle = "#cbd5e1"; x.font = "11px ui-monospace,monospace"; x.textAlign = "center"; x.fillText(label, cx, y - 16);
  };
  const c1 = L + sx * 1, c2 = L + sx * 2.6, c3 = L + sx * 3.7, coil = L + sx * 5;
  // rung 1
  line(L, y1, c1 - 8, y1, on); contact(c1, y1, "/I1 low", true, !I1);
  line(c1 + 8, y1, c2 - 8, y1, p1 ? on : off);
  // parallel Q1 branch
  line(L + sx * 0.4, y1, L + sx * 0.4, y2, on); line(L + sx * 0.4, y2, c1 - 8, y2, on); contact(c1, y2, "Q1", false, Q1);
  line(c1 + 8, y2, L + sx * 1.6, y2, Q1 ? on : off); line(L + sx * 1.6, y2, L + sx * 1.6, y1, Q1 ? on : off);
  contact(c2, y1, "/I2 high", true, !I2); line(c2 + 8, y1, c3 - 8, y1, p2 ? on : off);
  contact(c3, y1, "I3 stop", false, I3); line(c3 + 8, y1, coil - 12, y1, p3 ? on : off);
  x.strokeStyle = Q1 ? on : off; x.lineWidth = 2.5; x.beginPath(); x.arc(coil, y1, 12, Math.PI * 0.65, Math.PI * 1.35); x.stroke(); x.beginPath(); x.arc(coil, y1, 12, -Math.PI * 0.35, Math.PI * 0.35); x.stroke();
  x.fillStyle = "#cbd5e1"; x.textAlign = "center"; x.fillText("Q1 pump", coil, y1 - 16);
  line(coil + 12, y1, Rr, y1, Q1 ? on : off);
  x.textAlign = "left"; x.fillStyle = "#8b98a8"; x.fillText("I1=" + +I1 + "  I2=" + +I2 + "  I3=" + +I3 + "  Q1=" + +Q1, L + 6, Hc - 8);
}

function trend(cv, win) {
  const t1 = Math.max(win, sim.t), t0 = t1 - win;
  const ranges = []; let s = null;
  for (const p of hist) { if (p.on && s === null) s = p.t; if (!p.on && s !== null) { ranges.push([s, p.t]); s = null; } }
  if (s !== null) ranges.push([s, sim.t]);
  drawChart(cv, {
    series: [{ color: "#60a5fa", width: 2, points: hist.map((p) => [p.t, p.h]) }],
    xMin: t0, xMax: t1, yMin: 0, yMax: 1.1, fmt: (v) => v.toFixed(2),
    hlines: [{ y: 0.95, color: "#ef4444", label: "HIGH 0.95" }, { y: 0.25, color: "#f59e0b", label: "LOW 0.25" }],
    bands: [{ color: "rgba(34,197,94,.10)", ranges }],
  });
}

// ---------- picking ----------
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
let down = null;
const pickables = [];
valve.traverse((o) => o.isMesh && pickables.push(o)); stopBtn.userData.stop = true; pickables.push(stopBtn);
valve.traverse((o) => (o.userData.valve = true));
function pick(e) {
  const r = canvas.getBoundingClientRect(); ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ptr, camera); return ray.intersectObjects(pickables, false)[0]?.object;
}
canvas.addEventListener("pointerdown", (e) => (down = [e.clientX, e.clientY]));
canvas.addEventListener("pointerup", (e) => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
  const o = pick(e); if (!o) return;
  if (o.userData.stop) setStop(!sim.stopPressed);
  else if (o.userData.valve) { const cur = parseInt($("tap").value, 10); setTap(cur >= 100 ? 0 : (Math.floor(cur / 25) + 1) * 25); }
});
canvas.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") canvas.style.cursor = pick(e) ? "pointer" : ""; });

// ---------- loop ----------
const clock = new THREE.Clock();
let hudT = 0;
const setLamp = (m, c, onState) => { m.color.set(onState ? c : 0x2a2f36); m.emissive.set(onState ? c : 0x000000); };
function frame() {
  const dt = Math.min(clock.getDelta(), 0.1), now = performance.now() / 1000;
  if (st.playing) {
    const n = Math.round((dt * st.scale) / TANK.DT);
    for (let i = 0; i < n; i++) {
      sim.step();
      if (sim.t - lastRec >= 0.5) { hist.push({ t: sim.t, h: sim.h, on: sim.Q1 }); lastRec = sim.t; if (hist.length > 8000) hist.splice(0, 1000); }
    }
    for (; lastSwitchN < sim.switches.length; lastSwitchN++) { const s = sim.switches[lastSwitchN]; console.log("[tank] t=" + s.t.toFixed(1) + " s level=" + s.h.toFixed(3) + " m pump " + (s.on ? "ON" : "OFF")); }
  }
  // water
  const h = sim.h;
  water.visible = h > 0.002; water.scale.y = Math.max(h, 0.001); water.position.y = base + h / 2;
  surface.visible = h > 0.002; surface.position.y = base + h;
  const pos = surfGeo.attributes.position, amp = 0.003 + (sim.Qin > 0 ? 0.006 : 0) + sim.Qout * 0.6;
  for (let i = 0; i < pos.count; i++) {
    const X = surfBase[i * 3], Z = surfBase[i * 3 + 2];
    const dIn = Math.hypot(X - (inletX - tankX), Z - 0.1);
    let y = amp * 0.5 * Math.sin(X * 9 + now * 2.1) * Math.cos(Z * 11 + now * 1.7);
    if (sim.Qin > 0) y += 0.008 * Math.exp(-dIn * 6) * Math.sin(dIn * 40 - now * 12);
    pos.setY(i, y);
  }
  pos.needsUpdate = true; surfGeo.computeVertexNormals();
  // streams
  inStream.visible = sim.Qin > 0;
  const topY = inletY - 0.04, botY = base + h; inStream.scale.y = topY - botY; inStream.position.set(inletX, (topY + botY) / 2, 0.1);
  const flowing = sim.Qout > 1e-5;
  outStream.visible = flowing; splash.visible = flowing;
  const sw = Math.max(0.25, Math.min(1.2, sim.Qout / 0.0035)); outStream.scale.x = outStream.scale.z = sw; splash.scale.setScalar(0.6 + 0.4 * Math.sin(now * 20) * 0.2 + sw * 0.5);
  M.stream.map.offset.y -= dt * 2.5;
  // valve handle: open = parallel to pipe
  handle.rotation.y = (1 - sim.tap) * (Math.PI / 2);
  // pump visuals
  if (sim.Q1) fanBlade.rotation.x += dt * 60;
  setLamp(pumpLampMat, 0x22c55e, sim.Q1); if (!sim.Q1) { pumpLampMat.color.set(0xef4444); pumpLampMat.emissive.set(0xb91c1c); }
  pumpLight.color.set(sim.Q1 ? 0x22c55e : 0xef4444); pumpLight.intensity = 0.5;
  setLamp(sensorLeds.low, 0x22c55e, sim.I1); setLamp(sensorLeds.high, 0x22c55e, sim.I2);
  setLamp(cbLamps.pumpOn.m, 0x22c55e, sim.Q1); setLamp(cbLamps.pumpOff.m, 0xef4444, !sim.Q1);
  setLamp(cbLamps.low.m, 0x22c55e, sim.I1); setLamp(cbLamps.high.m, 0x22c55e, sim.I2);
  stopBtn.position.z = sim.stopPressed ? 0.105 : 0.115; stopBtn.material.emissive.set(sim.stopPressed ? 0x7f1d1d : 0x000000);
  // HUD (throttled)
  hudT += dt;
  if (hudT > 0.1) {
    hudT = 0;
    $("vLevel").textContent = h.toFixed(3) + " m";
    $("vPump").innerHTML = sim.Q1 ? "<span style='color:var(--ok)'>ON</span>" : "<span style='color:var(--bad)'>OFF</span>";
    $("vLow").innerHTML = (sim.I1 ? "<span style='color:var(--ok)'>wet</span>" : "dry") + " <small style='color:var(--mute)'>@0.25</small>";
    $("vHigh").innerHTML = (sim.I2 ? "<span style='color:var(--ok)'>wet</span>" : "dry") + " <small style='color:var(--mute)'>@0.95</small>";
    $("vQin").textContent = sim.Qin.toFixed(4) + " m³/s"; $("vQout").textContent = sim.Qout.toFixed(4) + " m³/s";
    $("simT").textContent = sim.t.toFixed(0); $("vVol").textContent = (h * sim.A * 1000).toFixed(0);
    $("vState").textContent = sim.stopPressed ? "STOP latched (I3 = 0)" : sim.fault !== "none" ? "fault: " + sim.fault : sim.overflowing ? "OVERFLOW" : sim.Q1 ? "filling" : "draining";
    trend($("chart"), Math.max(120, Math.min(900, st.scale * 60)));
    drawLadder($("ladder"));
    // monitor mirrors the trend
    const mc = monCanvas.getContext("2d"); mc.fillStyle = "#0b1220"; mc.fillRect(0, 0, 512, 300);
    mc.drawImage($("chart"), 6, 30, 500, 264); mc.fillStyle = "#93c5fd"; mc.font = "bold 20px system-ui"; mc.fillText("LEVEL " + h.toFixed(3) + " m   PUMP " + (sim.Q1 ? "ON" : "OFF"), 12, 22);
    monTex.needsUpdate = true;
  }
  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
reset();
if (isMobile) { $("hud").classList.add("collapsed"); document.querySelector(".toggle-hud").textContent = "▲"; }
$("loading").remove();
requestAnimationFrame(frame);
window.__tank = () => sim;
