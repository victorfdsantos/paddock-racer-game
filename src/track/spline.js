const TAU = Math.PI * 2;

const distance = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

function catmullRom(p0, p1, p2, p3, t, alpha = 0.5) {
  const knot = (a, b) => Math.max(1e-6, distance(a, b) ** alpha);
  const t0 = 0;
  const t1 = t0 + knot(p0, p1);
  const t2 = t1 + knot(p1, p2);
  const t3 = t2 + knot(p2, p3);
  const u = t1 + t * (t2 - t1);
  const blend = (a, b, ta, tb) => a.map((v, i) => ((tb - u) / (tb - ta)) * v + ((u - ta) / (tb - ta)) * b[i]);
  const a1 = blend(p0, p1, t0, t1);
  const a2 = blend(p1, p2, t1, t2);
  const a3 = blend(p2, p3, t2, t3);
  const b1 = blend(a1, a2, t0, t2);
  const b2 = blend(a2, a3, t1, t3);
  return blend(b1, b2, t1, t2);
}

/** Closed centripetal Catmull–Rom spline resampled at a regular distance. */
export function sampleClosedSpline(points, spacing = 2) {
  if (!Array.isArray(points) || points.length < 4 || !(spacing > 0)) throw new TypeError('A spline fechada precisa de 4+ pontos e passo positivo.');
  const controls = points.map((p) => {
    if (!Array.isArray(p) || p.length !== 2 || !p.every(Number.isFinite)) throw new TypeError('Ponto de controle inválido.');
    return p;
  });
  if (distance(controls[0], controls.at(-1)) < 1e-8) controls.pop();
  const dense = [];
  const steps = 24;
  for (let i = 0; i < controls.length; i++) {
    const p0 = controls[(i - 1 + controls.length) % controls.length];
    const p1 = controls[i];
    const p2 = controls[(i + 1) % controls.length];
    const p3 = controls[(i + 2) % controls.length];
    for (let j = 0; j < steps; j++) dense.push(catmullRom(p0, p1, p2, p3, j / steps));
  }
  dense.push(dense[0]);
  const cumulative = [0];
  for (let i = 1; i < dense.length; i++) cumulative.push(cumulative[i - 1] + distance(dense[i - 1], dense[i]));
  const length = cumulative.at(-1);
  const at = (s) => {
    let lo = 0, hi = cumulative.length - 1;
    while (lo + 1 < hi) { const mid = (lo + hi) >> 1; if (cumulative[mid] < s) lo = mid; else hi = mid; }
    const span = cumulative[hi] - cumulative[lo];
    const f = span ? (s - cumulative[lo]) / span : 0;
    return dense[lo].map((v, k) => v + (dense[hi][k] - v) * f);
  };
  const count = Math.max(3, Math.round(length / spacing));
  const samples = Array.from({ length: count }, (_, i) => {
    const s = (length * i) / count;
    const p = at(s), prev = at((s - 0.5 + length) % length), next = at((s + 0.5) % length);
    const dx = next[0] - prev[0], dy = next[1] - prev[1];
    const tangentLength = Math.hypot(dx, dy) || 1;
    const tangent = { x: dx / tangentLength, y: dy / tangentLength };
    const before = at((s - 1 + length) % length), after = at((s + 1) % length);
    const h0 = Math.atan2(p[1] - before[1], p[0] - before[0]);
    const h1 = Math.atan2(after[1] - p[1], after[0] - p[0]);
    let dh = h1 - h0;
    while (dh > Math.PI) dh -= TAU;
    while (dh < -Math.PI) dh += TAU;
    return { x: p[0], y: p[1], tangent, normal: { x: -tangent.y, y: tangent.x }, heading: Math.atan2(tangent.y, tangent.x), curvature: dh / 2, progress: s };
  });
  return { samples, length };
}

export default sampleClosedSpline;
