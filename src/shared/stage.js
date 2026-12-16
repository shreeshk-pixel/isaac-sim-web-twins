import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

let defaultParent = null;
export const isMobile = matchMedia("(max-width: 760px)").matches || /Android|iPhone|iPad/i.test(navigator.userAgent);

export function createStage({ camPos, target, fov = 45, bg = 0x10151c }) {
  const canvas = document.createElement("canvas"); canvas.className = "view"; document.body.prepend(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !isMobile, preserveDrawingBuffer: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, isMobile ? 1.5 : 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(); defaultParent = scene; scene.background = new THREE.Color(bg); scene.fog = new THREE.Fog(bg, 18, 45);
  const camera = new THREE.PerspectiveCamera(fov, innerWidth / innerHeight, 0.05, 200);
  camera.position.set(...camPos);
  const controls = new OrbitControls(camera, canvas);
  controls.target.set(...target); controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI * 0.49; controls.minDistance = 1.2; controls.maxDistance = 25;
  controls.update();
  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    // pull back a bit on portrait phones so the rig fits
    camera.fov = w < h ? fov * 1.35 : fov;
    camera.updateProjectionMatrix();
  }
  addEventListener("resize", resize); resize();
  return { THREE, renderer, scene, camera, controls, canvas };
}

export function addLights(scene, { sun = [6, 10, 5], shadowSize = 8, intensity = 2.4 } = {}) {
  const hemi = new THREE.HemisphereLight(0xdfe9ff, 0x2a2520, 0.9); scene.add(hemi);
  const dir = new THREE.DirectionalLight(0xffffff, intensity); dir.position.set(...sun); dir.castShadow = true;
  const s = isMobile ? 1024 : 2048; dir.shadow.mapSize.set(s, s);
  Object.assign(dir.shadow.camera, { left: -shadowSize, right: shadowSize, top: shadowSize, bottom: -shadowSize, near: 0.5, far: 40 });
  dir.shadow.bias = -0.0005; dir.shadow.normalBias = 0.02; scene.add(dir);
  return { hemi, dir };
}

export function mesh(geo, mat, { pos = [0, 0, 0], rot = [0, 0, 0], cast = true, recv = true, parent } = {}) {
  const m = new THREE.Mesh(geo, mat); m.position.set(...pos); m.rotation.set(...rot); m.castShadow = cast; m.receiveShadow = recv;
  (parent || defaultParent)?.add(m); return m;
}

export function hudToggle(hud) {
  const btn = hud.querySelector(".toggle-hud");
  if (btn) btn.onclick = () => { hud.classList.toggle("collapsed"); btn.textContent = hud.classList.contains("collapsed") ? "▲" : "▼"; };
}
