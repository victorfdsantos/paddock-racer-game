import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createSimulation } from '../../src/sim/race.js';
import { advanceCar } from '../../src/sim/physics.js';
import { createLoop } from '../../src/core/loop.js';
import { createBus } from '../../src/core/events.js';
import { buildTrack } from '../../src/track/track-loader.js';

const physics = JSON.parse(await readFile(new URL('../../data/physics.json', import.meta.url), 'utf8'));

function makeSim({ team = null, track = null, input = () => ({ throttle: 1 }) } = {}) {
  return createSimulation({
    track,
    teams: team ? [{ id: 't', stats: team }] : [],
    physics,
    participants: [{ id: 'p1', teamId: 't', seat: 1, getInput: input, isLocal: true, isRemote: false }],
    seed: 37,
  });
}

test('mesmas entradas determinísticas produzem o mesmo estado', () => {
  const run = () => {
    const sim = makeSim();
    for (let i = 0; i < 1200; i += 1) sim.step();
    return JSON.stringify(sim.state());
  };
  assert.equal(run(), run());
});

test('loop usa passo fixo, limita dt e informa alpha e ticks', () => {
  let now = 0;
  let callback;
  let updates = 0;
  let rendered;
  const loop = createLoop({
    fixedUpdate: () => { updates += 1; },
    render: (alpha, ticks) => { rendered = { alpha, ticks }; },
    clock: { now: () => now, reset() {}, delta: () => { const value = now; now = 0; return value; } },
    requestFrame: (fn) => { callback = fn; return 1; },
    cancelFrame() {},
  });
  loop.start();
  now = 0.5;
  callback();
  assert.equal(updates, 30);
  assert.equal(loop.ticks, 30);
  assert.ok(rendered.alpha >= 0 && rendered.alpha < 1);
  assert.equal(rendered.ticks, 30);
  loop.stop();
});

test('60 e 120 quadros por segundo avançam o mesmo número de ticks', () => {
  const runForOneSecond = (hz) => {
    let callback;
    let updates = 0;
    const loop = createLoop({
      fixedUpdate: () => { updates += 1; },
      render() {},
      clock: { reset() {}, delta: () => 1 / hz },
      requestFrame: (fn) => { callback = fn; return 1; },
      cancelFrame() {},
    });
    loop.start();
    for (let frame = 0; frame < hz; frame += 1) callback();
    loop.stop();
    return updates;
  };
  assert.equal(runForOneSecond(60), runForOneSecond(120));
});

test('carro acelera até a velocidade máxima configurada', () => {
  const sim = makeSim();
  for (let i = 0; i < 24000; i += 1) sim.step();
  assert.ok(Math.abs(sim.state().cars[0].speed - physics.car.topSpeed) < 0.01);
});

test('freio para a 300 km/h em distância consistente com ~4 g', () => {
  const car = { id: 'p1', x: 0, y: 0, heading: 0, vx: 300 / 3.6, vy: 0, speed: 300 / 3.6, wheelAngle: 0 };
  let distance = 0;
  while (car.speed > 0) {
    const beforeX = car.x;
    advanceCar(car, { brake: 1 }, physics.step, physics);
    distance += car.x - beforeX;
  }
  assert.ok(distance > 70 && distance < 100, `distância observada: ${distance} m`);
});

test('as superfícies alteram aderência e arrasto; pista ausente assume asfalto', () => {
  const result = (surface) => {
    const car = { id: surface, x: 0, y: 0, heading: 0, vx: 20, vy: 0, speed: 20, wheelAngle: 0 };
    const track = { locate: () => ({ surface, onTrack: surface === 'asphalt' }) };
    advanceCar(car, { throttle: 1, steer: 1 }, physics.step, physics, {}, track);
    return car;
  };
  const asphalt = result('asphalt');
  const kerb = result('kerb');
  const grass = result('grass');
  const gravel = result('gravel');
  assert.ok(asphalt.speed > kerb.speed && kerb.speed > grass.speed && grass.speed > gravel.speed);
  const defaultTrack = makeSim({ track: {} });
  defaultTrack.step();
  assert.equal(defaultTrack.state().cars[0].surface, 'asphalt');
});

test('multiplicadores da equipe afetam aceleração e velocidade máxima', () => {
  const base = makeSim();
  const slow = makeSim({ team: { topSpeed: 0.9, accel: 0.8, brake: 1, grip: 1, downforce: 1 } });
  for (let i = 0; i < 600; i += 1) { base.step(); slow.step(); }
  assert.ok(base.state().cars[0].speed > slow.state().cars[0].speed);
});

test('barramento emite e remove listeners', () => {
  const bus = createBus();
  const events = [];
  const listener = (payload) => events.push(payload.value);
  bus.on('sample', listener);
  bus.emit('sample', { value: 1 });
  bus.off('sample', listener);
  bus.emit('sample', { value: 2 });
  assert.deepEqual(events, [1]);
});

test('muro reduz 60% da velocidade, reflete direção e emite car:wall', () => {
  const sim = makeSim({ track: { locate: () => ({ surface: 'wall', onTrack: false }) } });
  const car = sim.state().cars[0];
  car.vx = 20;
  car.speed = 20;
  const hits = [];
  sim.on('car:wall', (event) => hits.push(event));
  sim.step();
  assert.ok(car.vx < 0);
  assert.ok(Math.abs(car.speed - 8) < 0.001);
  assert.deepEqual(hits, [{ carId: 'p1', speedBefore: 20 }]);
});

test('grade cria dez carros incluindo IA e publica classificação para o HUD', async () => {
  const raw = JSON.parse(await readFile(new URL('../../data/tracks/teste.json', import.meta.url), 'utf8'));
  const track = buildTrack(raw);
  const sim = createSimulation({ track, teams: JSON.parse(await readFile(new URL('../../data/teams.json', import.meta.url), 'utf8')), physics, participants: [{ id: 'jogador', name: 'Você', teamId: 'soluma', seat: 1, isLocal: true, getInput: () => ({ throttle: 1 }) }] });
  const state = sim.state();
  assert.equal(state.cars.length, 10);
  assert.equal(state.race.totalCars, 10);
  sim.step();
  const after = sim.state();
  assert.equal(after.race.classification.length, 10);
  assert.equal(after.cars.find((car) => car.id === 'jogador').position, 1);
  assert.ok(after.cars.some((car) => car.isAI));
  assert.equal(typeof after.race.classification[0].teamName, 'string');
  assert.equal(after.race.classification[0].totalLaps, physics.race.lapsDefault);
});

test('cruza setores em ordem, cronometra voltas e expõe gaps, S1/S2/S3 e melhor volta', () => {
  const points = Array.from({ length: 12 }, (_, index) => ({ x: Math.cos(index * Math.PI / 6) * 30, y: Math.sin(index * Math.PI / 6) * 30, progress: index * 10, normal: { x: 0, y: 0 } }));
  let index = 0;
  const track = {
    samples: points, length: 120,
    sectors: [3, 6],
    startLine: { index: 0, grid: [{ x: points[0].x, y: points[0].y, heading: Math.PI / 2 }] },
    checkpoints: [{ index: 3 }, { index: 6 }, { index: 9 }],
    locate: () => ({ index, progress: index * 10, surface: 'asphalt', onTrack: true }),
  };
  const sim = createSimulation({ track, physics, laps: 1, participants: [{ id: 'p1', name: 'Piloto', teamId: 'x', seat: 1, isLocal: true, getInput: () => ({ throttle: 1 }) }] });
  for (const next of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0]) {
    index = next;
    sim.step();
  }
  const car = sim.state().cars[0];
  assert.deepEqual(car.sectors.map((value) => value !== null), [true, true, true]);
  assert.ok(car.lastLapMs > 0);
  assert.equal(car.bestLapMs, car.lastLapMs);
  assert.equal(car.finished, true);
  assert.equal(sim.state().race.fastestLap.carId, 'p1');
  assert.equal(sim.state().race.classification[0].gapToLeaderMs, 0);
});
