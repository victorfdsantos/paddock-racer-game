/** Produce a normalized polyline from a track's sampled centerline. */
export function buildMinimap(track, maxPoints = 120) {
  const samples = track?.samples;
  if (!Array.isArray(samples) || !samples.length || !(maxPoints >= 3)) throw new TypeError('Pista ou limite do minimapa inválido.');
  const stride = Math.max(1, Math.ceil(samples.length / maxPoints));
  const chosen = samples.filter((_, i) => i % stride === 0);
  const xs = chosen.map((p) => p.x), ys = chosen.map((p) => p.y);
  const minX = Math.min(...xs), minY = Math.min(...ys), span = Math.max(Math.max(...xs) - minX, Math.max(...ys) - minY) || 1;
  return chosen.map((p) => ({ x: (p.x - minX) / span, y: (p.y - minY) / span, progress: p.progress }));
}

export default buildMinimap;
