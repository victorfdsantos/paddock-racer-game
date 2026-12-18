import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { buildTrack } from '../../src/track/track-loader.js';
import { buildMinimap } from '../../src/track/minimap.js';

const json = JSON.parse(await readFile(new URL('../../data/tracks/teste.json', import.meta.url), 'utf8'));
const intermares = JSON.parse(await readFile(new URL('../../data/tracks/intermares.json', import.meta.url), 'utf8'));

test('spline fechada, reamostrada regularmente e minimapa normalizado', () => {
  const track = buildTrack(json);
  assert.ok(Math.abs(track.samples[0].x - track.samples.at(-1).x) < 3);
  for (let i = 1; i < track.samples.length; i++) assert.ok(Math.abs(track.samples[i].progress - track.samples[i - 1].progress - 2) < 0.02);
  assert.ok(track.samples.every((p) => Number.isFinite(p.heading) && Number.isFinite(p.curvature)));
  const map = buildMinimap(track);
  assert.ok(map.length <= 120);
  assert.ok(map.every((p) => p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1));
});

test('grid, checkpoints, setores e largada apontam para suas amostras', () => {
  const track = buildTrack(json);
  for (const cp of json.checkpoints) {
    const sample = track.samples[cp.index];
    assert.ok(Math.hypot(sample.x - cp.x, sample.y - cp.y) < 1);
    assert.ok(Math.abs(Math.atan2(Math.sin(sample.heading - cp.heading), Math.cos(sample.heading - cp.heading))) < 0.02);
  }
  for (const index of json.sectors) assert.ok(index > 0 && index < track.samples.length);
  const start = track.samples[json.startLine.index];
  assert.ok(Math.hypot(start.x - json.centerline[0][0], start.y - json.centerline[0][1]) < 1);
  for (const grid of json.startLine.grid) {
    const where = track.locate(grid.x, grid.y);
    assert.equal(where.surface, 'asphalt');
    assert.ok(Math.abs(where.lateral) < 7);
  }
});

test('locate identifica asfalto, zebras, grama, brita e muro', () => {
  const track = buildTrack({ ...json, runoff: [{ from: 0, to: 9999, surface: 'gravel', width: 18 }] });
  const p = track.samples[0];
  const pointAt = (distance) => ({ x: p.x + p.normal.x * distance, y: p.y + p.normal.y * distance });
  const asphalt = track.locate(p.x, p.y);
  assert.equal(asphalt.surface, 'asphalt');
  assert.equal(asphalt.onTrack, true);
  const kerbSample = track.samples[20];
  const kerb = track.locate(kerbSample.x + kerbSample.normal.x * (kerbSample.width / 2 + 0.5), kerbSample.y + kerbSample.normal.y * (kerbSample.width / 2 + 0.5));
  assert.equal(kerb.surface, 'kerb');
  const grass = track.locate(...Object.values(pointAt(10)));
  assert.equal(grass.surface, 'gravel');
  assert.equal(grass.onTrack, false);
  const wallPoint = pointAt(p.width / 2 + 25);
  assert.equal(track.locate(wallPoint.x, wallPoint.y).surface, 'wall');
  assert.equal(track.locate(1e6, 1e6).onTrack, false);
});

test('Intermares localiza grid no asfalto e expõe minimapa da mesma spline', () => {
  const track = buildTrack(intermares);
  assert.equal(track.id, 'intermares');
  assert.equal(track.approximate, true);
  assert.ok(Math.abs(track.length - 4309) / 4309 <= 0.03);
  for (const point of intermares.startLine.grid) assert.equal(track.locate(point.x, point.y).surface, 'asphalt');
  const map = buildMinimap(track);
  assert.ok(map.length > 100 && map.length <= 120);
});
