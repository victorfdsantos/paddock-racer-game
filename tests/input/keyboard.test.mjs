import assert from 'node:assert/strict';
import test from 'node:test';
import { createInput } from '../../src/input/steering.js';
import { applyKeyEvent, createKeyState } from '../../src/input/keyboard.js';

function key(type, code) {
  return { type, code, repeat: false };
}

test('setas e A/D esterçam; W/S e setas aceleram e freiam; soltar zera', () => {
  const state = createKeyState();
  applyKeyEvent(state, key('keydown', 'ArrowRight'));
  assert.equal(state.steer, 1);
  applyKeyEvent(state, key('keyup', 'ArrowRight'));
  assert.equal(state.steer, 0);

  applyKeyEvent(state, key('keydown', 'KeyA'));
  assert.equal(state.steer, -1);
  applyKeyEvent(state, key('keydown', 'KeyD'));
  assert.equal(state.steer, 0);
  applyKeyEvent(state, key('keyup', 'KeyA'));
  assert.equal(state.steer, 1);
  applyKeyEvent(state, key('keyup', 'KeyD'));

  applyKeyEvent(state, key('keydown', 'KeyW'));
  assert.equal(state.throttle, true);
  applyKeyEvent(state, key('keyup', 'KeyW'));
  assert.equal(state.throttle, false);

  applyKeyEvent(state, key('keydown', 'ArrowUp'));
  assert.equal(state.throttle, true);
  applyKeyEvent(state, key('keyup', 'ArrowUp'));

  applyKeyEvent(state, key('keydown', 'KeyS'));
  assert.equal(state.brake, true);
  applyKeyEvent(state, key('keyup', 'KeyS'));
  applyKeyEvent(state, key('keydown', 'ArrowDown'));
  assert.equal(state.brake, true);
  applyKeyEvent(state, key('keyup', 'ArrowDown'));
  assert.equal(state.brake, false);
  assert.equal(state.steer, 0);
});

function fakeTarget() {
  const listeners = { keydown: new Set(), keyup: new Set() };
  return {
    addEventListener(type, fn) { listeners[type].add(fn); },
    removeEventListener(type, fn) { listeners[type].delete(fn); },
    fire(type, code) {
      for (const fn of listeners[type]) fn({ type, code, repeat: false });
    },
  };
}

test('createInput modo teclado lê eventos injetados, sem DOM', () => {
  const events = fakeTarget();
  let t = 0;
  const input = createInput({
    mode: 'keyboard',
    target: events,
    now: () => t,
  });
  input.attach(null);
  assert.deepEqual(input.sample(), { steer: 0, throttle: 0, brake: 0 });

  events.fire('keydown', 'KeyD');
  events.fire('keydown', 'KeyW');
  t += 16;
  assert.deepEqual(input.sample(), { steer: 1, throttle: 1, brake: 0 });
  assert.equal(input.visualSteer(), 1);

  events.fire('keyup', 'KeyD');
  events.fire('keyup', 'KeyW');
  events.fire('keydown', 'ArrowLeft');
  events.fire('keydown', 'ArrowDown');
  t += 16;
  assert.deepEqual(input.sample(), { steer: -1, throttle: 0, brake: 1 });

  input.destroy();
  t += 16;
  assert.deepEqual(input.sample(), { steer: 0, throttle: 0, brake: 0 });
});

test('modo auto força acelerador 1 e tilt sem sensor cai para toque', () => {
  let t = 0;
  const auto = createInput({ mode: 'auto', now: () => t, settings: {} });
  t += 16;
  assert.equal(auto.sample().throttle, 1);
  auto.destroy();

  const tilt = createInput({ mode: 'tilt', settings: { sensorAvailable: false } });
  assert.equal(tilt.mode, 'touch');
  assert.equal(tilt.sensorOk, false);
  assert.deepEqual(tilt.sample(), { steer: 0, throttle: 0, brake: 0 });
  tilt.destroy();
});
