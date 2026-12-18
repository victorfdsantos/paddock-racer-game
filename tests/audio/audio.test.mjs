import test from 'node:test';
import assert from 'node:assert/strict';
import {
  gearForSpeed,
  rpmFor,
  engineFrequency,
  engineGain,
  brakeGain,
  surfaceGain,
  createAudio
} from '../../src/audio/audio.js';

test('RPM sobe com velocidade dentro da marcha e cai na troca para cima', () => {
  const g1 = gearForSpeed(10);
  const rpmLow = rpmFor(10, g1, 0.5);
  const rpmHigh = rpmFor(16, g1, 0.5);
  assert.equal(g1, 1);
  assert.ok(rpmHigh > rpmLow);

  const g2 = gearForSpeed(20);
  assert.equal(g2, 2);
  const rpmUpshift = rpmFor(20, g2, 0.5);
  assert.ok(rpmUpshift < rpmHigh);
  assert.ok(engineFrequency(rpmHigh) > engineFrequency(rpmUpshift));
});

test('throttle aumenta ganho do motor', () => {
  const gIdle = engineGain(0, 4000);
  const gFull = engineGain(1, 4000);
  assert.ok(gFull > gIdle);
});

test('brakeGain e zero parado e positivo freando em movimento', () => {
  assert.equal(brakeGain(1, 0), 0);
  assert.equal(brakeGain(0, 40), 0);
  assert.ok(brakeGain(0.8, 40) > 0);
});

test('surfaceGain varia por superficie', () => {
  assert.equal(surfaceGain('asphalt', 40), 0);
  assert.ok(surfaceGain('kerb', 40) > 0);
  assert.ok(surfaceGain('grass', 40) > 0);
  assert.ok(surfaceGain('gravel', 40) > surfaceGain('kerb', 40));
});

test('createAudio sem AudioContext funciona como no-op silencioso', async () => {
  const audio = createAudio({ settings: { audio: true, volume: 0.8 } });
  const ok = await audio.unlock();
  assert.equal(ok, false);
  audio.update({ localCarId: 'p1', cars: [{ id: 'p1', speed: 30, throttle: 1, brake: 0, surface: 'asphalt' }] }, 1 / 60);
  audio.setMuted(true);
  assert.equal(audio.isMuted(), true);
  audio.dispose();
});

test('createAudio com contexto falso desbloqueia, atualiza e zera no mudo', async () => {
  const makeParam = (val = 0) => ({
    value: val,
    setValueAtTime(v) { this.value = v; },
    setTargetAtTime(v) { this.value = v; },
    linearRampToValueAtTime(v) { this.value = v; },
    exponentialRampToValueAtTime(v) { this.value = v; }
  });
  const makeNode = () => ({
    gain: makeParam(1),
    frequency: makeParam(440),
    detune: makeParam(0),
    Q: makeParam(1),
    threshold: makeParam(-6),
    knee: makeParam(12),
    ratio: makeParam(12),
    attack: makeParam(0.003),
    release: makeParam(0.15),
    type: 'sine',
    buffer: null,
    loop: false,
    connect() {},
    disconnect() {},
    start() {},
    stop() {}
  });

  const masterNodes = [];
  const fakeCtx = {
    state: 'suspended',
    currentTime: 0,
    sampleRate: 44100,
    destination: {},
    async resume() { this.state = 'running'; },
    createGain() {
      const n = makeNode();
      masterNodes.push(n);
      return n;
    },
    createOscillator: makeNode,
    createBiquadFilter: makeNode,
    createDynamicsCompressor: makeNode,
    createBuffer: (ch, len) => ({ getChannelData: () => new Float32Array(len) }),
    createBufferSource: makeNode
  };

  const audio = createAudio({ settings: { audio: true, volume: 0.7 }, context: fakeCtx });
  assert.equal(await audio.unlock(), true);
  assert.equal(fakeCtx.state, 'running');

  audio.update({ localCarId: 'p1', cars: [{ id: 'p1', speed: 40, throttle: 1, brake: 0, surface: 'kerb' }] }, 1 / 60);
  audio.setMuted(true);
  assert.equal(masterNodes[0].gain.value, 0);
  audio.dispose();
});
