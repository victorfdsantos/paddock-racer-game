import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAMERA_CONFIG,
  computeFov,
  interpolateCarState,
  computeCockpitTransform,
} from '../../src/render/camera.js';
import { computeGear, formatTimeMs } from '../../src/render/hud.js';
import { showWebglError } from '../../src/render/renderer.js';
import { buildRibbonGeometry } from '../../src/render/track-mesh.js';

test('interpolateCarState interpolates position and shortest heading angle', () => {
  const prev = { x: 0, y: 10, heading: Math.PI - 0.1, speed: 20 };
  const cur = { x: 10, y: 20, heading: -Math.PI + 0.1, speed: 40 };
  const mid = interpolateCarState(prev, cur, 0.5);

  assert.equal(mid.x, 5);
  assert.equal(mid.y, 15);
  assert.equal(mid.speed, 30);
  // Shortest angle across +-PI should be ~PI (or -PI)
  assert.ok(Math.abs(Math.abs(mid.heading) - Math.PI) < 1e-6);
});

test('computeFov opens with speed and clamps to base/max', () => {
  assert.equal(computeFov(0), CAMERA_CONFIG.baseFovDeg);
  assert.equal(computeFov(CAMERA_CONFIG.maxSpeedMs), CAMERA_CONFIG.maxFovDeg);
  assert.equal(computeFov(999), CAMERA_CONFIG.maxFovDeg);
  const half = computeFov(CAMERA_CONFIG.maxSpeedMs / 2);
  assert.ok(half > CAMERA_CONFIG.baseFovDeg && half < CAMERA_CONFIG.maxFovDeg);
});

test('computeCockpitTransform supports cockpit and north modes', () => {
  const car = { x: 10, y: 20, heading: 0, speed: 50, steer: 0.5, throttle: 1, brake: 0 };
  const cockpit = computeCockpitTransform(car, 'cockpit');
  assert.ok(cockpit.position[1] < 2);
  assert.ok(cockpit.roll < 0);

  const north = computeCockpitTransform(car, 'north');
  assert.equal(north.position[1], CAMERA_CONFIG.northHeightM);
  assert.equal(north.roll, 0);
});

test('computeGear maps speed in m/s to gears 1..8', () => {
  assert.equal(computeGear(0), 1);
  assert.equal(computeGear(20), 2);
  assert.equal(computeGear(85), 8);
});

test('formatTimeMs formats milliseconds as mm:ss.mmm', () => {
  assert.equal(formatTimeMs(null), '--:--.---');
  assert.equal(formatTimeMs(65432), '01:05.432');
});

test('showWebglError emits ui:error with code webgl', () => {
  const events = [];
  const bus = { emit: (name, payload) => events.push({ name, payload }) };
  showWebglError({ canvas: null, bus });
  assert.deepEqual(events, [{ name: 'ui:error', payload: { code: 'webgl' } }]);
});

test('buildRibbonGeometry produces upward-facing normals (y > 0)', () => {
  const pts = [
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 10, y: 10 },
    { x: 0, y: 10 },
  ];
  const geo = buildRibbonGeometry(pts, [14, 14, 14, 14], 0.04);
  const normals = geo.getAttribute('normal');
  assert.ok(normals.count > 0);
  for (let i = 0; i < normals.count; i++) {
    assert.ok(normals.getY(i) > 0.9, `expected normal y > 0.9, got ${normals.getY(i)}`);
  }
});
