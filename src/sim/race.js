import { STEP } from '../core/config.js';
import { createBus } from '../core/events.js';
import { createCar, stepCar } from './car.js';

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function nearestSample(track, x, y) {
  if (!track?.samples?.length) return null;
  let best = null;
  let bestDistance = Infinity;
  for (let index = 0; index < track.samples.length; index += 1) {
    const sample = track.samples[index];
    const d = (sample.x - x) ** 2 + (sample.y - y) ** 2;
    if (d < bestDistance) { bestDistance = d; best = { ...sample, index }; }
  }
  return best;
}

function aiInput(car, track, cars, physics) {
  const sample = nearestSample(track, car.x, car.y);
  if (!sample) return { steer: 0, throttle: 0, brake: 0 };
  const target = track.samples[(sample.index + 4) % track.samples.length];
  const desiredHeading = Math.atan2(target.y - car.y, target.x - car.x);
  const difference = Math.atan2(Math.sin(desiredHeading - car.heading), Math.cos(desiredHeading - car.heading));
  let steer = clamp(difference * 2.8, -1, 1);
  let brake = Math.abs(difference) > 0.8 ? 0.45 : 0;
  // Small deterministic lateral offsets let cars run side-by-side through a pass.
  const side = car._aiSide ?? 0;
  for (const other of cars) {
    if (other.id === car.id || other.finished) continue;
    const gap = distance(car, other);
    if (gap < 7 && gap > 0.001) {
      const ahead = (other.x - car.x) * Math.cos(car.heading) + (other.y - car.y) * Math.sin(car.heading);
      if (ahead > -1 && ahead < 6) {
        steer += (side || (car.seat % 2 ? 1 : -1)) * (7 - gap) * 0.13;
        if (ahead < 2) brake = Math.max(brake, 0.25);
      }
    }
  }
  const targetSpeed = physics.car.topSpeed * 0.78;
  return { steer: clamp(steer, -1, 1), throttle: car.speed < targetSpeed ? 1 : 0.65, brake };
}

export function createSimulation({ track = null, teams = [], physics, participants = [], seed = 1, laps, startAtMs = 0 } = {}) {
  if (!physics?.car || !physics?.surfaces || !physics?.race) throw new TypeError('A configuração physics está incompleta.');
  const bus = createBus();
  const teamList = Array.isArray(teams) ? teams : (teams?.teams ?? []);
  const teamById = new Map(teamList.map((team) => [team.id, team]));
  const remoteInputs = new Map();
  const remoteStates = new Map();
  let currentSeed = seed;
  let state;

  const makeState = () => {
    const selectedLaps = clamp(laps ?? physics.race.lapsDefault, physics.race.lapsMin, physics.race.lapsMax);
    const grid = track?.startLine?.grid ?? [];
    const roster = [...participants];
    const hasLocal = roster.some((participant) => participant.isLocal);
    const aiCount = Math.max(0, Math.min(grid.length, physics.race.gridSize) - roster.length);
    for (let index = 0; index < aiCount; index += 1) {
      const team = teamList[index % Math.max(1, teamList.length)];
      roster.push({ id: `ai${index + 1}`, name: `Piloto ${index + 1}`, teamId: team?.id ?? '', seat: roster.length + 1, isLocal: false, isRemote: false, isAI: true });
    }
    if (!hasLocal && roster.length) roster[0].isLocal = true;
    const cars = roster.map((participant, index) => {
      const seat = participant.seat ?? index + 1;
      const start = grid[seat - 1] ?? {};
      const car = createCar({ ...participant, seat }, start);
      car.name = participant.name ?? (participant.isAI ? `Piloto ${index + 1}` : participant.id);
      car.isAI = Boolean(participant.isAI);
      car.lap = 1;
      car.checkpoint = -1;
      car._lastTrackIndex = track?.locate?.(car.x, car.y)?.index ?? 0;
      car._lapStartT = 0;
      car._sectorStartT = 0;
      car._nextCheckpoint = 0;
      car._nextSector = 0;
      return car;
    });
    const local = cars.find((car) => car.isLocal) ?? cars[0];
    return {
      tick: 0, t: 0, cars, localCarId: local?.id ?? null,
      race: { phase: startAtMs > 0 ? 'countdown' : 'racing', laps: selectedLaps, startAtMs, lapTimes: [], bestLapMs: null, fastestLap: null, positions: cars.map((car) => car.id), seed: currentSeed, totalCars: cars.length, classification: [] },
    };
  };

  function recordProgress(car, previousIndex, info) {
    if (!track?.samples?.length || !Number.isFinite(track.length) || track.length <= 0 || !info) return;
    const samples = track.samples;
    const n = samples.length;
    const wrapped = info.index < previousIndex && previousIndex > n * 0.7 && info.index < n * 0.3;
    const startIndex = track.startLine?.index ?? 0;
    const crossed = startIndex === 0 ? wrapped : (previousIndex < startIndex && info.index >= startIndex);
    const checkpoints = track.checkpoints ?? [];
    const checkpoint = checkpoints[car._nextCheckpoint];
    if (checkpoint && info.index >= checkpoint.index && previousIndex < checkpoint.index) {
      car.checkpoint = car._nextCheckpoint;
      car._nextCheckpoint += 1;
    }
    const sectorBoundaries = track.sectors ?? [];
    const sectorBoundary = sectorBoundaries[car._nextSector];
    if (sectorBoundary != null && info.index >= sectorBoundary && previousIndex < sectorBoundary) {
      const sectorMs = Math.round((state.t + STEP - car._sectorStartT) * 1000);
      car.sectors[car._nextSector] = sectorMs;
      bus.emit('race:sector', { carId: car.id, sector: car._nextSector + 1, ms: sectorMs });
      car._sectorStartT = state.t + STEP;
      car._nextSector += 1;
    }
    if (crossed && (checkpoints.length === 0 || car._nextCheckpoint >= checkpoints.length)) {
      const finalSectorMs = Math.round((state.t + STEP - car._sectorStartT) * 1000);
      car.sectors[2] = finalSectorMs;
      bus.emit('race:sector', { carId: car.id, sector: 3, ms: finalSectorMs });
      const lapMs = Math.round((state.t + STEP - car._lapStartT) * 1000);
      car.lastLapMs = lapMs;
      car.bestLapMs = car.bestLapMs == null ? lapMs : Math.min(car.bestLapMs, lapMs);
      car.lap += 1;
      car._lapStartT = state.t + STEP;
      car._sectorStartT = state.t + STEP;
      car._nextCheckpoint = 0;
      car._nextSector = 0;
      car.checkpoint = -1;
      if (car.isLocal) {
        state.race.lapTimes.push(lapMs);
        state.race.bestLapMs = state.race.bestLapMs == null ? lapMs : Math.min(state.race.bestLapMs, lapMs);
      }
      bus.emit('race:lap', { carId: car.id, lap: car.lap - 1, lapMs, sectors: [...car.sectors] });
      if (car.lap > state.race.laps) {
        car.finished = true;
        car.totalMs = Math.round((state.t + STEP) * 1000);
        bus.emit('race:finish', { carId: car.id, totalMs: car.totalMs, bestLapMs: car.bestLapMs });
      }
    }
    const progress = typeof info.progress === 'number' ? info.progress : (info.index / n) * track.length;
    const oldProgress = track.samples[previousIndex]?.progress ?? (previousIndex / n) * track.length;
    let delta = progress - oldProgress;
    if (delta < -track.length / 2) delta += track.length;
    if (delta > track.length / 2) delta -= track.length;
    if (delta >= 0 && delta < track.length * 0.1) car.progress += delta;
    car._lastTrackIndex = info.index;
  }

  function refreshClassification() {
    const sorted = [...state.cars].sort((a, b) => b.progress - a.progress || (a.totalMs ?? Infinity) - (b.totalMs ?? Infinity));
    const leader = sorted[0];
    state.race.positions = sorted.map((car) => car.id);
    state.race.classification = sorted.map((car, index) => {
      const ahead = sorted[index - 1];
      const distanceGap = ahead ? Math.max(0, ahead.progress - car.progress) : 0;
      const gapMs = ahead && car.speed > 0 ? Math.round(distanceGap / car.speed * 1000) : 0;
      return {
        position: index + 1, carId: car.id, name: car.name, teamId: car.teamId,
        teamName: teamById.get(car.teamId)?.name ?? '', lap: car.lap, totalLaps: state.race.laps,
        lapTimeMs: car.lastLapMs, bestLapMs: car.bestLapMs,
        sectors: [...car.sectors], gapMs: index === 0 ? 0 : gapMs,
        gapToLeaderMs: car.speed > 0 ? Math.round(Math.max(0, leader.progress - car.progress) / car.speed * 1000) : null,
      };
    });
    for (const row of state.race.classification) {
      const car = state.cars.find((item) => item.id === row.carId);
      car.position = row.position;
      car.totalCars = state.cars.length;
      car.totalLaps = state.race.laps;
      car.gapMs = row.gapMs;
      car.gapToLeaderMs = row.gapToLeaderMs;
    }
    const best = state.cars.filter((car) => car.bestLapMs != null).sort((a, b) => a.bestLapMs - b.bestLapMs)[0];
    state.race.fastestLap = best ? { carId: best.id, ms: best.bestLapMs } : null;
    state.race.bestLapMs = best?.bestLapMs ?? null;
    state.race.phase = state.cars.every((car) => car.finished) ? 'finished' : state.race.phase;
  }

  state = makeState();
  const simulation = {
    step() {
      for (const car of state.cars) {
        if (car.finished) continue;
        const participant = car._participant;
        if (participant.isRemote) {
          const snapshot = remoteStates.get(car.id);
          if (snapshot) Object.assign(car, snapshot, { id: car.id, teamId: car.teamId, _participant: participant });
          continue;
        }
        const input = car.isAI ? aiInput(car, track, state.cars, physics) : participant.getInput?.() ?? remoteInputs.get(car.id);
        stepCar(car, { ...participant, getInput: () => input }, STEP, physics, teamById.get(car.teamId), track, bus);
        const info = track?.locate?.(car.x, car.y);
        if (info) recordProgress(car, car._lastTrackIndex, info);
        else car.progress += car.speed * STEP;
      }
      state.tick += 1;
      state.t = state.tick * STEP;
      refreshClassification();
      bus.emit('sim:tick', { tick: state.tick, t: state.t });
      return state;
    },
    state() { return state; },
    reset(options = {}) {
      if (options.seed !== undefined) currentSeed = options.seed;
      if (options.laps !== undefined) laps = options.laps;
      remoteInputs.clear(); remoteStates.clear();
      state = makeState();
      refreshClassification();
      return state;
    },
    setRemoteInput(carId, input) { remoteInputs.set(carId, { steer: clamp(Number(input?.steer) || 0, -1, 1), throttle: clamp(Number(input?.throttle) || 0, 0, 1), brake: clamp(Number(input?.brake) || 0, 0, 1) }); },
    setRemoteState(carId, snapshot) { remoteStates.set(carId, { ...snapshot }); },
    on: bus.on.bind(bus), off: bus.off.bind(bus),
  };
  refreshClassification();
  return simulation;
}

export { STEP };
