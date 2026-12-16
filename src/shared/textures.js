import * as THREE from "three";

function canvas(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; }
function noise(ctx, w, h, amount, alpha = 1) {
  const img = ctx.getImageData(0, 0, w, h), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - 0.5) * amount; d[i] += n; d[i + 1] += n; d[i + 2] += n; d[i + 3] = 255 * alpha; }
  ctx.putImageData(img, 0, 0);
}
function tex(c, repeat = [1, 1], srgb = true) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
export function concrete(repeat = [8, 8]) {
  const [c, x] = canvas(512, 512);
  x.fillStyle = "#8d9196"; x.fillRect(0, 0, 512, 512); noise(x, 512, 512, 26);
  for (let i = 0; i < 60; i++) { x.fillStyle = "rgba(60,60,60," + Math.random() * 0.08 + ")"; x.beginPath(); x.arc(Math.random() * 512, Math.random() * 512, Math.random() * 40, 0, 7); x.fill(); }
  x.strokeStyle = "rgba(40,40,40,.35)"; x.lineWidth = 2; x.strokeRect(0, 0, 512, 512);
  return tex(c, repeat);
}
export function rubberBelt() {
  const [c, x] = canvas(256, 256);
  x.fillStyle = "#1c1f22"; x.fillRect(0, 0, 256, 256); noise(x, 256, 256, 18);
  x.strokeStyle = "rgba(255,255,255,.06)"; x.lineWidth = 3;
  for (let i = 0; i < 256; i += 16) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 256); x.stroke(); }
  return tex(c, [1, 1]);
}
export function cardboard() {
  const [c, x] = canvas(256, 256);
  x.fillStyle = "#b98a55"; x.fillRect(0, 0, 256, 256); noise(x, 256, 256, 22);
  x.strokeStyle = "rgba(120,80,40,.25)"; for (let i = 0; i < 256; i += 6) { x.beginPath(); x.moveTo(0, i); x.lineTo(256, i + 2); x.stroke(); }
  x.fillStyle = "rgba(205,170,120,.85)"; x.fillRect(108, 0, 40, 256); // tape
  x.fillStyle = "#2b2b2b"; x.font = "bold 22px sans-serif"; x.fillText("THIS SIDE UP", 14, 230);
  x.strokeStyle = "#2b2b2b"; x.lineWidth = 4; x.beginPath(); x.moveTo(40, 60); x.lineTo(40, 30); x.lineTo(30, 42); x.moveTo(40, 30); x.lineTo(50, 42); x.stroke();
  return tex(c);
}
export function corrugated(repeat = [10, 1]) {
  const [c, x] = canvas(256, 256);
  const g = x.createLinearGradient(0, 0, 32, 0);
  g.addColorStop(0, "#5d6874"); g.addColorStop(0.5, "#8a96a3"); g.addColorStop(1, "#5d6874");
  for (let i = 0; i < 256; i += 32) { x.save(); x.translate(i, 0); x.fillStyle = g; x.fillRect(0, 0, 32, 256); x.restore(); }
  noise(x, 256, 256, 10);
  return tex(c, repeat);
}
export function hazard(repeat = [6, 1]) {
  const [c, x] = canvas(256, 64);
  x.fillStyle = "#f5c518"; x.fillRect(0, 0, 256, 64);
  x.fillStyle = "#111";
  for (let i = -64; i < 256 + 64; i += 64) { x.beginPath(); x.moveTo(i, 64); x.lineTo(i + 32, 64); x.lineTo(i + 64 + 32, 0); x.lineTo(i + 64, 0); x.fill(); }
  return tex(c, repeat);
}
export function brushedMetal(tint = "#a9b1ba") {
  const [c, x] = canvas(256, 256);
  x.fillStyle = tint; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1400; i++) { x.strokeStyle = "rgba(255,255,255," + Math.random() * 0.08 + ")"; const y = Math.random() * 256; x.beginPath(); x.moveTo(0, y); x.lineTo(256, y + Math.random() * 2); x.stroke(); }
  noise(x, 256, 256, 8);
  return tex(c);
}
export function grate() {
  const [c, x] = canvas(256, 256);
  x.fillStyle = "#2a2d31"; x.fillRect(0, 0, 256, 256);
  x.fillStyle = "#08090a"; for (let i = 12; i < 256; i += 24) x.fillRect(i, 10, 12, 236);
  return tex(c);
}
export function labelTexture(text, { w = 512, h = 128, bg = "rgba(10,14,20,.85)", fg = "#e6edf3", font = "bold 56px system-ui" } = {}) {
  const [c, x] = canvas(w, h);
  x.fillStyle = bg; x.beginPath(); x.roundRect?.(0, 0, w, h, 24); if (!x.roundRect) x.rect(0, 0, w, h); x.fill();
  x.fillStyle = fg; x.font = font; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(text, w / 2, h / 2 + 2);
  return tex(c);
}
export function labelSprite(text, scale = 0.6, opts) {
  const m = new THREE.SpriteMaterial({ map: labelTexture(text, opts), depthWrite: false, transparent: true });
  const s = new THREE.Sprite(m); s.scale.set(scale * 4, scale, 1); return s;
}
export function woodish() {
  const [c, x] = canvas(256, 256);
  x.fillStyle = "#3b4048"; x.fillRect(0, 0, 256, 256); noise(x, 256, 256, 12);
  return tex(c);
}
export function water() {
  const [c, x] = canvas(128, 256);
  x.fillStyle = "rgba(120,190,255,0.0)"; x.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 40; i++) { x.fillStyle = "rgba(220,240,255," + (0.25 + Math.random() * 0.5) + ")"; x.fillRect(Math.random() * 128, Math.random() * 256, 2 + Math.random() * 6, 20 + Math.random() * 60); }
  const t = tex(c); return t;
}
