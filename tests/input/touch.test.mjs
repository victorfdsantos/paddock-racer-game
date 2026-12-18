import assert from 'node:assert/strict';
import test from 'node:test';
import { pedalFromPoint, syncPedalsFromPointers, createPedalState } from '../../src/input/touch.js';
import { createCalibration } from '../../src/input/calibration.js';

test('pedais: direita acelera, esquerda freia, canhoto inverte, margem 24', () => {
  assert.equal(pedalFromPoint(10, 100, 400, 200), null);
  assert.equal(pedalFromPoint(200, 10, 400, 200), null);
  assert.equal(pedalFromPoint(300, 100, 400, 200), 'throttle');
  assert.equal(pedalFromPoint(80, 100, 400, 200), 'brake');
  assert.equal(pedalFromPoint(300, 100, 400, 200, { leftHanded: true }), 'brake');
  assert.equal(pedalFromPoint(80, 100, 400, 200, { leftHanded: true }), 'throttle');
});

test('dois ponteiros apertam freio e acelerador juntos', () => {
  const pedals = createPedalState();
  pedals.pointers.set(1, { x: 80, y: 100 });
  pedals.pointers.set(2, { x: 320, y: 100 });
  syncPedalsFromPointers(pedals, 400, 200, { margin: 24 });
  assert.equal(pedals.throttle, 1);
  assert.equal(pedals.brake, 1);
  pedals.pointers.delete(2);
  syncPedalsFromPointers(pedals, 400, 200, { margin: 24 });
  assert.equal(pedals.throttle, 0);
  assert.equal(pedals.brake, 1);
});

test('calibração: neutro, curso, recentralizar, sem persistir', () => {
  const cal = createCalibration();
  assert.equal(cal.state().ready, false);
  cal.neutral({ angle: 1 });
  cal.range({ angle: 58, sign: 1 });
  assert.equal(cal.state().ready, true);
  assert.equal(cal.state().persisted, false);
  cal.recenter({ angle: 0 });
  assert.equal(cal.state().neutral.angle, 0);
  assert.equal(cal.state().range.angle, 58);
});
