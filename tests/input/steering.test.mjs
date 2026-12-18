import assert from 'node:assert/strict';
import test from 'node:test';
import {
  STEER_DEFAULTS,
  emaStep,
  mapAngleToSteer,
  rateLimit,
  resolveSteerSettings,
  stepSteer,
} from '../../src/input/steering.js';

const DT = 1 / 60;

test('60° assenta em esterçamento 1,0 com margem de 5%', () => {
  let state = { filtered: 0, steer: 0 };
  for (let i = 0; i < 180; i += 1) state = stepSteer(state, 60, DT);
  assert.ok(Math.abs(state.steer - 1) <= 0.05, `steer=${state.steer}`);
  assert.ok(state.steer <= 1 && state.steer >= -1);
});

test('ângulo parado não oscila mais que 0,02', () => {
  let state = { filtered: 0, steer: 0 };
  const samples = [];
  for (let i = 0; i < 180; i += 1) {
    state = stepSteer(state, 0, DT);
    samples.push(state.steer);
  }
  const min = Math.min(...samples);
  const max = Math.max(...samples);
  assert.ok(max - min <= 0.02, `oscilação ${max - min}`);
  assert.ok(Math.abs(state.steer) <= 0.02);
});

test('zona morta padrão come até 3° e respeita 0 a 8', () => {
  assert.equal(mapAngleToSteer(3, STEER_DEFAULTS), 0);
  assert.equal(mapAngleToSteer(-3, STEER_DEFAULTS), 0);
  assert.equal(mapAngleToSteer(2.9, STEER_DEFAULTS), 0);
  assert.ok(mapAngleToSteer(4, STEER_DEFAULTS) > 0);
  assert.equal(mapAngleToSteer(8, { deadzoneDeg: 8, fullDeg: 60, exponent: 1 }), 0);
  assert.equal(resolveSteerSettings({ deadzoneDeg: 99 }).deadzoneDeg, 8);
  assert.equal(resolveSteerSettings({ deadzoneDeg: -2 }).deadzoneDeg, 0);
});

test('curva com expoente 1,3 fica abaixo da reta no meio do curso', () => {
  const mid = mapAngleToSteer(3 + (60 - 3) * 0.5, { exponent: 1.3 });
  const linear = mapAngleToSteer(3 + (60 - 3) * 0.5, { exponent: 1 });
  assert.ok(Math.abs(linear - 0.5) < 1e-9);
  assert.ok(Math.abs(mid - Math.pow(0.5, 1.3)) < 1e-9);
  assert.ok(mid < linear);
  assert.equal(resolveSteerSettings({ exponent: 3 }).exponent, 2);
  assert.equal(resolveSteerSettings({ exponent: 0.2 }).exponent, 1);
  assert.equal(resolveSteerSettings({ fullDeg: 10 }).fullDeg, 30);
  assert.equal(resolveSteerSettings({ fullDeg: 120 }).fullDeg, 90);
});

test('limite de 6 unidades por segundo', () => {
  let value = 0;
  const step = rateLimit(0, 1, 1, 6);
  assert.equal(step, 1); // 6/s atravessa o intervalo [-1,1] em menos de 1 s
  value = 0;
  let peak = 0;
  for (let i = 0; i < 60; i += 1) {
    const next = rateLimit(value, 1, DT, 6);
    peak = Math.max(peak, next - value);
    value = next;
  }
  assert.ok(peak <= 6 * DT + 1e-9);
  assert.ok(Math.abs(value - 1) < 1e-9);
  assert.equal(rateLimit(0, 5, 0.01, 6), 0.06);
  assert.equal(rateLimit(0.5, -1, 0, 6), 0.5);
});

test('média exponencial 0,25 a 60 Hz', () => {
  const once = emaStep(0, 60, 0.25);
  assert.equal(once, 15);
  let v = 0;
  for (let i = 0; i < 240; i += 1) v = emaStep(v, 60, 0.25);
  assert.ok(Math.abs(v - 60) < 0.02);
});

test('saída do pipeline fica em [-1, 1]', () => {
  let state = { filtered: 0, steer: 0 };
  for (const angle of [0, 10, 90, -120, 60, -60]) {
    for (let i = 0; i < 30; i += 1) {
      state = stepSteer(state, angle, DT);
      assert.ok(state.steer <= 1 && state.steer >= -1);
    }
  }
});
