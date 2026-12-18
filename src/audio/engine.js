const GEAR_THRESHOLDS = [0, 18, 30, 42, 54, 66, 77, 86]; // m/s (~0..310 km/h)
const MIN_RPM = 1800;
const IDLE_RPM = 2200;
const MAX_RPM = 12000;
const REDLINE_RPM = 11400;

export function gearForSpeed(speedMs = 0) {
  const s = Math.max(0, Number(speedMs) || 0);
  let gear = 1;
  for (let i = 1; i < GEAR_THRESHOLDS.length; i += 1) {
    if (s >= GEAR_THRESHOLDS[i]) gear = i + 1;
  }
  return gear;
}

export function rpmFor(speedMs = 0, gear = gearForSpeed(speedMs), throttle = 0) {
  const s = Math.max(0, Number(speedMs) || 0);
  const g = Math.min(8, Math.max(1, Math.round(gear) || 1));
  const low = GEAR_THRESHOLDS[g - 1];
  const high = g < 8 ? GEAR_THRESHOLDS[g] : 98;
  const span = Math.max(1, high - low);
  const ratio = Math.min(1.05, Math.max(0, (s - low) / span));

  const baseRpm = g === 1 && s < 2
    ? IDLE_RPM + s * 400
    : MIN_RPM + ratio * (MAX_RPM - MIN_RPM);

  const loadBoost = Math.max(0, Math.min(1, Number(throttle) || 0)) * 650;
  return Math.min(MAX_RPM, Math.max(IDLE_RPM, baseRpm + loadBoost));
}

export function engineFrequency(rpm = IDLE_RPM) {
  const r = Math.max(IDLE_RPM, Math.min(MAX_RPM, Number(rpm) || IDLE_RPM));
  // Frequencia fundamental para motor V8/V6 de corrida (~40 Hz em lenta, ~220 Hz no limite)
  return 28 + ((r - IDLE_RPM) / (MAX_RPM - IDLE_RPM)) * 195;
}

export function engineGain(throttle = 0, rpm = IDLE_RPM) {
  const t = Math.max(0, Math.min(1, Number(throttle) || 0));
  const rNorm = Math.max(0, Math.min(1, (rpm - IDLE_RPM) / (MAX_RPM - IDLE_RPM)));
  const limiter = rpm >= REDLINE_RPM ? 0.72 : 1.0;
  return (0.14 + t * 0.22 + rNorm * 0.12) * limiter;
}

export function brakeGain(brake = 0, speedMs = 0) {
  const b = Math.max(0, Math.min(1, Number(brake) || 0));
  const s = Math.max(0, Number(speedMs) || 0);
  if (b <= 0.02 || s <= 0.5) return 0;
  const speedFactor = Math.min(1, s / 45);
  return Math.min(0.45, b * speedFactor * 0.42);
}

export function surfaceGain(surface = 'asphalt', speedMs = 0) {
  const s = Math.max(0, Number(speedMs) || 0);
  if (s <= 0.5 || surface === 'asphalt' || !surface) return 0;
  const speedFactor = Math.min(1, s / 50);
  if (surface === 'kerb') return 0.24 * speedFactor;
  if (surface === 'grass') return 0.28 * speedFactor;
  if (surface === 'gravel') return 0.42 * speedFactor;
  return 0;
}

export function createEngineSynth(ctx, destination) {
  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const subOsc = ctx.createOscillator();

  osc1.type = 'sawtooth';
  osc2.type = 'triangle';
  osc2.detune.value = 14;
  subOsc.type = 'sine';

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  filter.Q.value = 2.4;

  const gain = ctx.createGain();
  gain.gain.value = 0;

  osc1.connect(filter);
  osc2.connect(filter);
  subOsc.connect(filter);
  filter.connect(gain);
  gain.connect(destination);

  osc1.start();
  osc2.start();
  subOsc.start();

  let currentRpm = IDLE_RPM;
  let cutTimer = 0;

  function update({ speed = 0, throttle = 0, brake = 0, gear, dt = 1 / 60, wallStun = false }) {
    const now = ctx.currentTime;
    const targetGear = gear ?? gearForSpeed(speed);
    const targetRpm = rpmFor(speed, targetGear, wallStun ? 0 : throttle);

    const rate = throttle > 0.1 ? 8 : 5;
    currentRpm += (targetRpm - currentRpm) * Math.min(1, dt * rate);

    let freq = engineFrequency(currentRpm);
    let targetGain = engineGain(wallStun ? 0 : throttle, currentRpm);

    if (currentRpm >= REDLINE_RPM) {
      cutTimer += dt;
      if (Math.sin(cutTimer * 55) > 0.3) {
        targetGain *= 0.45;
      }
    } else {
      cutTimer = 0;
    }

    if (brake > 0.2 && throttle < 0.1) {
      targetGain *= 0.85;
    }

    const filterFreq = 260 + throttle * 1100 + ((currentRpm - IDLE_RPM) / (MAX_RPM - IDLE_RPM)) * 1400;

    osc1.frequency.setTargetAtTime(freq, now, 0.03);
    osc2.frequency.setTargetAtTime(freq * 1.5, now, 0.03);
    subOsc.frequency.setTargetAtTime(freq * 0.5, now, 0.03);
    filter.frequency.setTargetAtTime(Math.min(3400, filterFreq), now, 0.04);
    gain.gain.setTargetAtTime(targetGain, now, 0.04);
  }

  function silence() {
    gain.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
  }

  function dispose() {
    try {
      osc1.stop();
      osc2.stop();
      subOsc.stop();
    } catch {
      // Ignora se ja parado
    }
    osc1.disconnect();
    osc2.disconnect();
    subOsc.disconnect();
    filter.disconnect();
    gain.disconnect();
  }

  return { update, silence, dispose };
}
