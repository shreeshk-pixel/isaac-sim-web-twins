// Minimal live line chart on a 2D canvas.
export function drawChart(cv, { series, xMin, xMax, yMin, yMax, hlines = [], bands = [], yLabel = "", fmt = (v) => v.toFixed(2) }) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = cv.clientWidth || cv.width, H = cv.clientHeight || cv.height;
  if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const x = cv.getContext("2d");
  x.setTransform(dpr, 0, 0, dpr, 0, 0);
  x.clearRect(0, 0, W, H);
  const L = 34, R = 8, T = 8, B = 16, pw = W - L - R, ph = H - T - B;
  const sx = (v) => L + ((v - xMin) / (xMax - xMin || 1)) * pw;
  const sy = (v) => T + ph - ((v - yMin) / (yMax - yMin || 1)) * ph;
  x.strokeStyle = "rgba(255,255,255,.08)"; x.fillStyle = "#8b98a8"; x.font = "10px system-ui"; x.lineWidth = 1;
  for (let i = 0; i <= 4; i++) { const v = yMin + ((yMax - yMin) * i) / 4, y = sy(v); x.beginPath(); x.moveTo(L, y); x.lineTo(W - R, y); x.stroke(); x.fillText(fmt(v), 2, y + 3); }
  x.fillText(Math.round(xMin) + "s", L, H - 3); const xt = Math.round(xMax) + "s"; x.fillText(xt, W - R - x.measureText(xt).width, H - 3);
  if (yLabel) x.fillText(yLabel, L + 4, T + 10);
  for (const b of bands) { x.fillStyle = b.color; for (const [a, z] of b.ranges) x.fillRect(sx(Math.max(a, xMin)), T, sx(Math.min(z, xMax)) - sx(Math.max(a, xMin)), ph); }
  for (const h of hlines) { x.strokeStyle = h.color; x.setLineDash([4, 3]); x.beginPath(); x.moveTo(L, sy(h.y)); x.lineTo(W - R, sy(h.y)); x.stroke(); x.setLineDash([]); if (h.label) { x.fillStyle = h.color; x.fillText(h.label, W - R - x.measureText(h.label).width - 2, sy(h.y) - 3); } }
  for (const s of series) {
    x.strokeStyle = s.color; x.lineWidth = s.width || 1.6; x.beginPath();
    let first = true;
    for (const p of s.points) { if (p[0] < xMin) continue; const X = sx(p[0]), Y = sy(p[1]); if (first) { x.moveTo(X, Y); first = false; } else if (s.step) { x.lineTo(X, x.__lastY ?? Y); x.lineTo(X, Y); } else x.lineTo(X, Y); x.__lastY = Y; }
    x.stroke();
  }
}
