import { STEP } from '../core/config.js';
import { createBus } from '../core/events.js';
import { createCar, stepCar } from './car.js';

function cleanInput(input) {
  return {
    steer: Math.max(-1, Math.min(1, Number(input?.steer) || 0)),
    throttle: Math.max(0, Math.min(1, Number(input?.throttle) || 0)),
    brake: Math.max(0, Math.min(1, Number(input?.brake) || 0)),
  };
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
    const selectedLaps = Math.max(physics.race.lapsMin, Math.min(physics.race.lapsMax, laps ?? physics.race.lapsDefault));
    const cars = participants.map((participant) => {
      const start = track?.startLine?.grid?.[participant.seat - 1] ?? {};
      return createCar(participant, start);
    });
    const local = cars.find((car) => car.isLocal) ?? cars[0];
    return {
      tick: 0, t: 0, cars, localCarId: local?.id ?? null,
      race: {
        phase: startAtMs > 0 ? 'countdown' : 'racing', laps: selectedLaps,
        startAtMs, lapTimes: [], bestLapMs: null, fastestLap: null,
        positions: cars.map((car) => car.id), seed: currentSeed,
      },
    };
  };
  state = makeState();

  const simulation = {
    step() {
      for (const car of state.cars) {
        const participant = car._participant;
        if (participant.isRemote) {
          const snapshot = remoteStates.get(car.id);
          if (snapshot) Object.assign(car, snapshot, { id: car.id, teamId: car.teamId, _participant: participant });
          continue;
        }
        const input = participant.getInput ? participant.getInput() : remoteInputs.get(car.id);
        stepCar(car, { ...participant, getInput: () => input }, STEP, physics, teamById.get(car.teamId), track, bus);
        if (track?.startLine?.index != null && Number.isFinite(track.length)) {
          car.progress += car.speed * STEP;
        }
      }
      state.tick += 1;
      state.t = state.tick * STEP;
      state.race.positions = [...state.cars].sort((a, b) => b.progress - a.progress).map((car) => car.id);
      bus.emit('sim:tick', { tick: state.tick, t: state.t });
      return state;
    },
    state() { return state; },
    reset(options = {}) {
      if (options.seed !== undefined) currentSeed = options.seed;
      if (options.laps !== undefined) laps = options.laps;
      remoteInputs.clear();
      remoteStates.clear();
      state = makeState();
      return state;
    },
    setRemoteInput(carId, input) { remoteInputs.set(carId, cleanInput(input)); },
    setRemoteState(carId, snapshot) { remoteStates.set(carId, { ...snapshot }); },
    on: bus.on.bind(bus),
    off: bus.off.bind(bus),
  };
  return simulation;
}

export { STEP };
