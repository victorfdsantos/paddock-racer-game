import { brakeGain, surfaceGain } from './engine.js';

function createNoiseBuffer(ctx, seconds = 2) {
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

export function createEffectsSynth(ctx, destination) {
  const noiseBuffer = createNoiseBuffer(ctx, 2);

  // Freio: ruido filtrado agudo
  const brakeSource = ctx.createBufferSource();
  brakeSource.buffer = noiseBuffer;
  brakeSource.loop = true;
  const brakeFilter = ctx.createBiquadFilter();
  brakeFilter.type = 'bandpass';
  brakeFilter.frequency.value = 1800;
  brakeFilter.Q.value = 2.2;
  const brakeGainNode = ctx.createGain();
  brakeGainNode.gain.value = 0;

  brakeSource.connect(brakeFilter);
  brakeFilter.connect(brakeGainNode);
  brakeGainNode.connect(destination);
  brakeSource.start();

  // Superficie: ruido filtrado variavel (zebra, grama, brita)
  const surfSource = ctx.createBufferSource();
  surfSource.buffer = noiseBuffer;
  surfSource.loop = true;
  const surfFilter = ctx.createBiquadFilter();
  surfFilter.type = 'bandpass';
  surfFilter.frequency.value = 320;
  surfFilter.Q.value = 1.0;
  const surfGainNode = ctx.createGain();
  surfGainNode.gain.value = 0;

  surfSource.connect(surfFilter);
  surfFilter.connect(surfGainNode);
  surfGainNode.connect(destination);
  surfSource.start();

  let kerbPhase = 0;

  function update({ speed = 0, brake = 0, surface = 'asphalt', dt = 1 / 60 }) {
    const now = ctx.currentTime;

    const bGain = brakeGain(brake, speed);
    const bFreq = 1200 + Math.min(1, brake) * 1400;
    brakeFilter.frequency.setTargetAtTime(bFreq, now, 0.04);
    brakeGainNode.gain.setTargetAtTime(bGain, now, 0.04);

    let sGain = surfaceGain(surface, speed);
    let sFreq = 300;
    if (surface === 'kerb') {
      kerbPhase += dt * Math.max(12, speed * 1.4);
      sGain *= 0.65 + 0.35 * Math.sin(kerbPhase * Math.PI * 2);
      sFreq = 190;
    } else if (surface === 'grass') {
      sFreq = 420;
    } else if (surface === 'gravel') {
      sFreq = 950;
    }

    surfFilter.frequency.setTargetAtTime(sFreq, now, 0.05);
    surfGainNode.gain.setTargetAtTime(sGain, now, 0.05);
  }

  function playWallImpact(speedBefore = 20) {
    const now = ctx.currentTime;
    const strength = Math.min(1, Math.max(0.2, (Number(speedBefore) || 20) / 60));

    // Impacto grave (thud)
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.18);
    oscGain.gain.setValueAtTime(0.7 * strength, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(oscGain);
    oscGain.connect(destination);
    osc.start(now);
    osc.stop(now + 0.24);

    // Estouro de ruido abafado
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    const nFilter = ctx.createBiquadFilter();
    nFilter.type = 'lowpass';
    nFilter.frequency.value = 600;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.45 * strength, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    noise.connect(nFilter);
    nFilter.connect(nGain);
    nGain.connect(destination);
    noise.start(now);
    noise.stop(now + 0.18);
  }

  function playTone(freq, duration = 0.12, gainVal = 0.2, type = 'sine') {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(gainVal, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(g);
    g.connect(destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playCountdownBeep(secondsLeft = 3) {
    playTone(secondsLeft > 0 ? 440 : 880, 0.14, 0.22, 'triangle');
  }

  function playStartTone() {
    playTone(880, 0.24, 0.25, 'triangle');
  }

  function playLapChime() {
    playTone(660, 0.1, 0.18, 'sine');
    setTimeout(() => playTone(880, 0.16, 0.18, 'sine'), 90);
  }

  function playFinishChime() {
    playTone(523.25, 0.12, 0.2, 'triangle');
    setTimeout(() => playTone(659.25, 0.12, 0.2, 'triangle'), 100);
    setTimeout(() => playTone(783.99, 0.25, 0.22, 'triangle'), 200);
  }

  function playSplashRev() {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(65, now);
    osc.frequency.exponentialRampToValueAtTime(145, now + 0.18);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.38);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    osc.connect(g);
    g.connect(destination);
    osc.start(now);
    osc.stop(now + 0.42);
  }

  function silence() {
    const now = ctx.currentTime;
    brakeGainNode.gain.setTargetAtTime(0, now, 0.04);
    surfGainNode.gain.setTargetAtTime(0, now, 0.04);
  }

  function dispose() {
    try {
      brakeSource.stop();
      surfSource.stop();
    } catch {
      // Ignora
    }
    brakeSource.disconnect();
    brakeFilter.disconnect();
    brakeGainNode.disconnect();
    surfSource.disconnect();
    surfFilter.disconnect();
    surfGainNode.disconnect();
  }

  return {
    update,
    playWallImpact,
    playCountdownBeep,
    playStartTone,
    playLapChime,
    playFinishChime,
    playSplashRev,
    silence,
    dispose
  };
}
