import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { buildTrack, validateTrack } from '../../src/track/track-loader.js';

const readJson = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'));

test('equipes cumprem esquema, nomes únicos e soma de atributos 5,00', async () => {
  const teams = await readJson('../../data/teams.json');
  assert.equal(teams.length, 5);
  assert.equal(new Set(teams.map((t) => t.id)).size, teams.length);
  assert.equal(new Set(teams.map((t) => t.name)).size, teams.length);
  for (const t of teams) {
    assert.match(t.shortName, /^[A-Z]{3}$/);
    assert.deepEqual(Object.keys(t.colors).sort(), ['accent', 'primary', 'secondary']);
    assert.ok(Object.values(t.colors).every((c) => /^#[0-9A-F]{6}$/i.test(c)));
    assert.deepEqual(Object.keys(t.stats).sort(), ['accel', 'brake', 'downforce', 'grip', 'topSpeed']);
    assert.equal(Object.values(t.stats).reduce((sum, value) => sum + value, 0).toFixed(2), '5.00');
    assert.deepEqual(t.drivers, []);
    assert.deepEqual(t.career, { budget: null, reputation: null, upgrades: null });
  }
  assert.deepEqual(await readJson('../../data/drivers.json'), []);
});

test('oval de desenvolvimento valida esquema, comprimento, largura, setores e checkpoints', async () => {
  const json = await readJson('../../data/tracks/teste.json');
  assert.doesNotThrow(() => validateTrack(json));
  assert.equal(json.id, 'teste');
  assert.equal(json.development, true);
  assert.ok(json.width.every(([, , w]) => w >= 12));
  assert.ok(json.sectors[0] < json.sectors[1]);
  assert.ok(json.checkpoints.every((cp, i, list) => i === 0 || list[i - 1].index < cp.index));
  assert.equal(json.startLine.grid.length, 10);
  const track = buildTrack(json);
  assert.ok(track.length >= 800 && track.length <= 1000, `comprimento ${track.length.toFixed(1)} m`);
  assert.ok(Math.abs(track.samples[0].x - track.samples.at(-1).x) < 3);
  assert.ok(Math.abs(track.samples[0].y - track.samples.at(-1).y) < 3);
  assert.ok(track.samples.every((s) => Math.abs(Math.hypot(s.tangent.x, s.tangent.y) - 1) < 1e-9));
  for (const point of [{ ...json.startLine, x: json.centerline[0][0], y: json.centerline[0][1] }, ...json.checkpoints]) {
    const sample = track.samples[point.index];
    assert.ok(Math.hypot(sample.x - point.x, sample.y - point.y) < 1, `índice ${point.index} desalinhado`);
    assert.ok(Math.abs(Math.atan2(Math.sin(sample.heading - point.heading), Math.cos(sample.heading - point.heading))) < 0.02);
  }
  for (const index of json.sectors) {
    assert.ok(index > 0 && index < track.samples.length);
    const sample = track.samples[index];
    assert.ok(Number.isFinite(sample.x) && Number.isFinite(sample.y));
  }
  for (const grid of json.startLine.grid) {
    const location = track.locate(grid.x, grid.y);
    assert.equal(location.surface, 'asphalt');
    assert.ok(Math.abs(location.lateral) < 7, `lateral ${location.lateral.toFixed(2)} m fora da meia largura`);
  }
});

test('Intermares aproximada valida comprimento, estrutura e alinhamento das referências', async () => {
  const json = await readJson('../../data/tracks/intermares.json');
  assert.equal(json.id, 'intermares');
  assert.equal(json.approximate, true);
  const track = buildTrack(json);
  assert.ok(Math.abs(track.length - 4309) / 4309 <= 0.03);
  assert.ok(json.width.every(([, , w]) => w >= 12));
  assert.equal(json.sectors.length, 2);
  assert.equal(json.startLine.grid.length, 10);
  for (const point of [json.startLine, ...json.checkpoints]) {
    const sample = track.samples[point.index];
    assert.ok(Math.hypot(sample.x - point.x, sample.y - point.y) < 1, `índice ${point.index} desalinhado`);
    assert.ok(Math.abs(Math.atan2(Math.sin(sample.heading - point.heading), Math.cos(sample.heading - point.heading))) < 0.02);
  }
  for (const index of json.sectors) assert.ok(index > 0 && index < track.samples.length);
  for (const point of json.startLine.grid) {
    const at = track.locate(point.x, point.y);
    assert.equal(at.surface, 'asphalt');
    assert.ok(Math.abs(at.lateral) < 7);
  }
});
