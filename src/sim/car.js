import { advanceCar } from './physics.js';

export function createCar(participant, position = {}) {
  const car = {
    id: participant.id,
    teamId: participant.teamId,
    seat: participant.seat ?? 1,
    isLocal: Boolean(participant.isLocal),
    isRemote: Boolean(participant.isRemote),
    x: position.x ?? 0, y: position.y ?? 0, heading: position.heading ?? 0,
    vx: 0, vy: 0, speed: 0, steer: 0, throttle: 0, brake: 0, wheelAngle: 0, gear: 1,
    surface: 'asphalt', lap: 0, checkpoint: -1, progress: 0, finished: false,
    totalMs: null, bestLapMs: null, lastLapMs: null, sectors: [null, null, null], onTrack: true,
  };
  Object.defineProperty(car, '_participant', { value: participant, writable: true, enumerable: false });
  return car;
}

export function stepCar(car, participant, dt, physics, team, track, bus) {
  const input = participant.isRemote ? {} : participant.getInput?.() ?? {};
  const previousSurface = car.surface;
  advanceCar(car, input, dt, physics, team?.stats ?? team ?? {}, track, bus);
  if (car.surface !== previousSurface) bus?.emit('car:surface', { carId: car.id, surface: car.surface });
  const gears = physics.race.gearCount;
  const gearRatio = car.speed / (physics.car.topSpeed * (team?.stats?.topSpeed ?? 1));
  car.gear = Math.max(1, Math.min(gears, Math.floor(gearRatio * gears) + 1));
}
