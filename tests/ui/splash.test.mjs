import test from 'node:test';
import assert from 'node:assert/strict';
import { createSplashController } from '../../src/ui/screens/splash.js';

function createFakeClock() {
  let now = 0;
  let nextId = 1;
  const queue = [];

  return {
    setTimer(fn, ms) {
      const id = nextId++;
      queue.push({ id, at: now + ms, fn });
      queue.sort((a, b) => a.at - b.at);
      return id;
    },
    clearTimer(id) {
      const idx = queue.findIndex((item) => item.id === id);
      if (idx !== -1) queue.splice(idx, 1);
    },
    advance(ms) {
      const target = now + ms;
      while (queue.length && queue[0].at <= target) {
        const item = queue.shift();
        now = item.at;
        item.fn();
      }
      now = target;
    }
  };
}

test('splash acende 5 luzes uma a uma, apaga e so fica pronta apos carregar tudo', async () => {
  const clock = createFakeClock();
  let resolveLast;
  const lastGroup = new Promise((r) => { resolveLast = r; });

  const ctrl = createSplashController({
    setTimer: clock.setTimer,
    clearTimer: clock.clearTimer,
    loadGroups: () => [
      Promise.resolve(),
      Promise.resolve(),
      Promise.resolve(),
      Promise.resolve(),
      lastGroup
    ]
  });

  const startPromise = ctrl.start();
  assert.equal(ctrl.getState().logoVisible, true);
  assert.deepEqual(ctrl.getState().lights, [false, false, false, false, false]);

  clock.advance(400);
  assert.deepEqual(ctrl.getState().lights, [true, false, false, false, false]);

  clock.advance(1600);
  assert.deepEqual(ctrl.getState().lights, [true, true, true, true, true]);

  clock.advance(500);
  assert.equal(ctrl.getState().lightsExtinguished, true);
  assert.deepEqual(ctrl.getState().lights, [false, false, false, false, false]);

  clock.advance(400);
  assert.equal(ctrl.getState().ready, false);

  resolveLast();
  await startPromise;
  assert.equal(ctrl.getState().ready, true);
});

test('splash bloqueia avanco em retrato e libera na horizontal', async () => {
  const clock = createFakeClock();
  let completed = false;

  const ctrl = createSplashController({
    setTimer: clock.setTimer,
    clearTimer: clock.clearTimer,
    isPortrait: () => true,
    loadGroups: () => [Promise.resolve()],
    onComplete: () => { completed = true; }
  });

  const p = ctrl.start();
  clock.advance(3000);
  await p;

  assert.equal(await ctrl.handleTap(), false);
  assert.equal(completed, false);

  ctrl.setPortrait(false);
  assert.equal(await ctrl.handleTap(), true);
  assert.equal(completed, true);
});

test('splash em prefers-reduced-motion acende todas juntas', async () => {
  const clock = createFakeClock();
  const ctrl = createSplashController({
    reducedMotion: true,
    setTimer: clock.setTimer,
    clearTimer: clock.clearTimer,
    loadGroups: () => [Promise.resolve()]
  });

  const p = ctrl.start();
  assert.deepEqual(ctrl.getState().lights, [true, true, true, true, true]);
  clock.advance(400);
  await p;
  assert.equal(ctrl.getState().ready, true);
});

test('splash exibe erro quando carregamento falha', async () => {
  const clock = createFakeClock();
  const ctrl = createSplashController({
    setTimer: clock.setTimer,
    clearTimer: clock.clearTimer,
    loadGroups: () => [Promise.reject(new Error('Rede indisponivel'))]
  });

  await ctrl.start();
  clock.advance(3000);
  assert.equal(ctrl.getState().error, 'Rede indisponivel');
  assert.equal(ctrl.getState().ready, false);
});
