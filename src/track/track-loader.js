import { sampleClosedSpline } from './spline.js';

const surfaces = new Set(['grass', 'gravel']);
const finite = Number.isFinite;

function validateTrack(json) {
  if (!json || typeof json !== 'object' || typeof json.id !== 'string' || !json.id || typeof json.approximate !== 'boolean') throw new TypeError('Pista requer id e approximate.');
  if (!Array.isArray(json.centerline) || json.centerline.length < 4) throw new TypeError('centerline requer ao menos 4 pontos.');
  if (!Array.isArray(json.width) || !json.width.length || json.width.some((r) => !Array.isArray(r) || r.length !== 3 || !r.every(finite) || r[2] < 12)) throw new TypeError('width deve conter intervalos [from,to,largura] com largura >= 12 m.');
  for (const key of ['kerbs', 'runoff', 'walls', 'checkpoints']) if (!Array.isArray(json[key])) throw new TypeError(`${key} deve ser uma lista.`);
  if (!Array.isArray(json.sectors) || json.sectors.length !== 2) throw new TypeError('sectors deve conter dois limites.');
  if (!json.startLine || !Array.isArray(json.startLine.grid) || !json.startLine.grid.length) throw new TypeError('startLine.grid ausente.');
  if (!Array.isArray(json.elevation) || !json.pitLane || !Array.isArray(json.pitLane.points)) throw new TypeError('elevation ou pitLane ausente.');
  if (json.runoff.some((r) => !surfaces.has(r.surface) || !(r.width >= 0))) throw new TypeError('runoff deve usar grass/gravel e largura não negativa.');
  return json;
}

const inRange = (i, from, to, n) => from <= to ? i >= from && i <= to : i >= from || i <= to;

export function buildTrack(input) {
  const json = validateTrack(input);
  const { samples, length } = sampleClosedSpline(json.centerline, 2);
  const n = samples.length;
  const pick = (ranges, i) => ranges.find((r) => inRange(i, r.from, r.to, n));
  const widthAt = (i) => {
    const row = json.width.find(([from, to]) => inRange(i, from, to, n));
    return row ? row[2] : json.width.at(-1)[2];
  };
  const trackSamples = samples.map((s, i) => ({ ...s, width: widthAt(i), elevation: json.elevation.length ? json.elevation[i % json.elevation.length] : 0 }));
  const locate = (x, y) => {
    if (!finite(x) || !finite(y)) throw new TypeError('locate requer coordenadas finitas.');
    let best = Infinity, index = 0, lateral = 0;
    for (let i = 0; i < n; i++) {
      const s = trackSamples[i], dx = x - s.x, dy = y - s.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < best) { best = d2; index = i; lateral = dx * s.normal.x + dy * s.normal.y; }
    }
    const s = trackSamples[index], edge = s.width / 2, abs = Math.abs(lateral);
    const kerb = pick(json.kerbs, index);
    const runoff = pick(json.runoff, index);
    const wall = pick(json.walls, index);
    let surface = abs <= edge ? 'asphalt' : 'grass';
    let onTrack = abs <= edge;
    if (abs > edge && runoff && abs <= edge + runoff.width) { surface = runoff.surface; onTrack = false; }
    if (kerb && abs <= edge + (kerb.width ?? 1)) { surface = 'kerb'; onTrack = true; }
    if (wall && abs >= edge + wall.distance) { surface = 'wall'; onTrack = false; }
    return { index, progress: s.progress, lateral, surface, onTrack };
  };
  return {
    id: json.id, approximate: json.approximate, samples: trackSamples, length,
    width: json.width, kerbs: json.kerbs, runoff: json.runoff, walls: json.walls,
    sectors: json.sectors, startLine: json.startLine, checkpoints: json.checkpoints,
    elevation: json.elevation, pitLane: json.pitLane, locate,
  };
}

export async function loadTrack(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Falha ao carregar pista (${response.status}).`);
  return buildTrack(await response.json());
}

export { validateTrack };
