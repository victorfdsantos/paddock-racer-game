import {
  gearForSpeed,
  rpmFor,
  engineFrequency,
  engineGain,
  brakeGain,
  surfaceGain,
  createEngineSynth
} from './engine.js';
import { createEffectsSynth } from './effects.js';

export {
  gearForSpeed,
  rpmFor,
  engineFrequency,
  engineGain,
  brakeGain,
  surfaceGain
};

export function createAudio({ bus, settings = {}, context = null } = {}) {
  let ctx = context;
  let unlocked = false;
  let muted = settings.audio === false;
  let volume = typeof settings.volume === 'number' ? Math.max(0, Math.min(1, settings.volume)) : 0.8;
  let localCarId = 'p1';
  let wallStunTimer = 0;

  let masterGain = null;
  let limiter = null;
  let engine = null;
  let effects = null;
  const unsubs = [];

  function initGraph() {
    if (masterGain) return true;
    const AudioCtx = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!ctx && !AudioCtx) return false;
    if (!ctx) ctx = new AudioCtx();

    limiter = ctx.createDynamicsCompressor ? ctx.createDynamicsCompressor() : null;
    masterGain = ctx.createGain();
    masterGain.gain.value = muted ? 0 : volume;

    if (limiter) {
      limiter.threshold.value = -6;
      limiter.knee.value = 12;
      limiter.ratio.value = 12;
      limiter.attack.value = 0.003;
      limiter.release.value = 0.15;
      limiter.connect(masterGain);
      masterGain.connect(ctx.destination);
    } else {
      masterGain.connect(ctx.destination);
    }

    const dest = limiter || masterGain;
    engine = createEngineSynth(ctx, dest);
    effects = createEffectsSynth(ctx, dest);
    return true;
  }

  function applyMasterGain() {
    if (!masterGain || !ctx) return;
    const target = muted ? 0 : volume;
    if (typeof masterGain.gain.setTargetAtTime === 'function') {
      masterGain.gain.setTargetAtTime(target, ctx.currentTime, 0.02);
    } else {
      masterGain.gain.value = target;
    }
  }

  async function unlock({ playRev = false } = {}) {
    if (!initGraph()) return false;
    if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
      await ctx.resume();
    }
    unlocked = true;
    applyMasterGain();
    if (playRev && !muted) {
      effects?.playSplashRev?.();
    }
    return true;
  }

  function update(simState, dt = 1 / 60) {
    if (!unlocked || !engine || !effects || !simState) return;
    if (simState.localCarId) localCarId = simState.localCarId;

    const car = simState.cars?.find((c) => c.id === localCarId) || simState.cars?.[0];
    if (!car) return;

    if (wallStunTimer > 0) {
      wallStunTimer = Math.max(0, wallStunTimer - dt);
    }

    engine.update({
      speed: car.speed,
      throttle: car.throttle,
      brake: car.brake,
      gear: car.gear,
      dt,
      wallStun: wallStunTimer > 0
    });

    effects.update({
      speed: car.speed,
      brake: car.brake,
      surface: car.surface,
      dt
    });
  }

  function setVolume(v) {
    volume = Math.max(0, Math.min(1, Number(v) || 0));
    applyMasterGain();
  }

  function setMuted(b) {
    muted = Boolean(b);
    applyMasterGain();
  }

  function silence() {
    engine?.silence?.();
    effects?.silence?.();
  }

  if (bus?.on) {
    unsubs.push(
      bus.on('car:wall', (ev) => {
        if (!unlocked || !effects) return;
        if (!ev?.carId || ev.carId === localCarId) {
          wallStunTimer = 0.25;
          effects.playWallImpact(ev?.speedBefore ?? 20);
        }
      }),
      bus.on('race:countdown', (ev) => {
        if (unlocked && !muted) effects?.playCountdownBeep?.(ev?.secondsLeft);
      }),
      bus.on('race:start', () => {
        if (unlocked && !muted) effects?.playStartTone?.();
      }),
      bus.on('race:lap', (ev) => {
        if (unlocked && !muted && (!ev?.carId || ev.carId === localCarId)) {
          effects?.playLapChime?.();
        }
      }),
      bus.on('race:finish', (ev) => {
        if (unlocked && !muted && (!ev?.carId || ev.carId === localCarId)) {
          effects?.playFinishChime?.();
        }
      }),
      bus.on('ui:route', (ev) => {
        if (ev?.name && ev.name !== 'race') {
          silence();
        }
      })
    );
  }

  function dispose() {
    while (unsubs.length) {
      const off = unsubs.pop();
      if (typeof off === 'function') off();
    }
    engine?.dispose?.();
    effects?.dispose?.();
    masterGain?.disconnect?.();
    limiter?.disconnect?.();
    if (ctx && typeof ctx.close === 'function' && !context) {
      ctx.close().catch(() => {});
    }
    engine = null;
    effects = null;
    masterGain = null;
    limiter = null;
    unlocked = false;
  }

  return {
    unlock,
    update,
    setVolume,
    setMuted,
    silence,
    dispose,
    isMuted: () => muted,
    getVolume: () => volume
  };
}
