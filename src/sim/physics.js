import { getSurfacePhysics, locateSurface } from './surfaces.js';

const DEG_TO_RAD = Math.PI / 180;

export function normalizeInput(input = {}) {
  return {
    steer: Math.max(-1, Math.min(1, Number(input.steer) || 0)),
    throttle: Math.max(0, Math.min(1, Number(input.throttle) || 0)),
    brake: Math.max(0, Math.min(1, Number(input.brake) || 0)),
  };
}

export function advanceCar(car, input, dt, physics, modifiers = {}, track = null, bus = null) {
  const cfg = physics.car;
  const controls = normalizeInput(input);
  const surfaceInfo = locateSurface(track, car.x, car.y);
  let surface = surfaceInfo.surface;
  const beforeSpeed = Math.hypot(car.vx, car.vy);
  if (surface === 'wall') {
    const wall = getSurfacePhysics(physics, surface);
    const loss = wall.speedLoss;
    car.vx *= -(1 - loss);
    car.vy *= -(1 - loss);
    car.heading = Math.atan2(car.vy, car.vx);
    car.x += car.vx * dt;
    car.y += car.vy * dt;
    car.surface = surface;
    car.onTrack = false;
    car.speed = Math.hypot(car.vx, car.vy);
    bus?.emit('car:wall', { carId: car.id, speedBefore: beforeSpeed });
    return;
  }
  const surfaceCfg = getSurfacePhysics(physics, surface);
  const grip = surfaceCfg.grip * (modifiers.grip ?? 1);
  const topSpeed = cfg.topSpeed * (modifiers.topSpeed ?? 1);
  const speed = beforeSpeed;
  const speedRatio = Math.min(speed / cfg.steerMaxAtSpeed, 1);
  const steerLimit = cfg.steerMaxLowDeg + (cfg.steerMaxHighDeg - cfg.steerMaxLowDeg) * speedRatio;
  const desiredSteer = controls.steer * steerLimit * DEG_TO_RAD;
  const maxSteerDelta = cfg.steerRateLimit * dt;
  const wheelAngle = car.wheelAngle + Math.max(-maxSteerDelta, Math.min(maxSteerDelta, desiredSteer - car.wheelAngle));
  car.wheelAngle = wheelAngle;
  car.steer = controls.steer;
  car.throttle = controls.throttle;
  car.brake = controls.brake;

  const headingX = Math.cos(car.heading);
  const headingY = Math.sin(car.heading);
  const forwardSpeed = car.vx * headingX + car.vy * headingY;
  const lateralSpeed = -car.vx * headingY + car.vy * headingX;
  const aeroGrip = cfg.lateralGrip * cfg.gravity * (1 + cfg.downforceEffect * speed * speed * (modifiers.downforce ?? 1));
  const lateralLimit = Math.max(0, aeroGrip * grip * (1 - controls.brake * cfg.brakeSteerPenalty));
  const demandedLateral = forwardSpeed * forwardSpeed * Math.abs(Math.tan(wheelAngle)) / cfg.wheelbase;
  const understeer = demandedLateral > lateralLimit && demandedLateral > 0 ? lateralLimit / demandedLateral : 1;
  const yawRate = forwardSpeed / cfg.wheelbase * Math.tan(wheelAngle) * understeer;
  car.heading += yawRate * dt;

  const acceleration = cfg.accel * (modifiers.accel ?? 1) * controls.throttle;
  const braking = cfg.brakeDecel * (modifiers.brake ?? 1) * controls.brake;
  const drag = (cfg.drag * speed * speed + surfaceCfg.drag * speed) * grip;
  const longitudinal = acceleration - braking - drag;
  let nextForward = Math.max(0, forwardSpeed + longitudinal * dt);
  nextForward = Math.min(topSpeed, nextForward);
  const lateralDamping = Math.min(1, lateralLimit * dt / Math.max(Math.abs(lateralSpeed), Number.EPSILON));
  const nextLateral = lateralSpeed * (1 - lateralDamping);
  const nextHeadingX = Math.cos(car.heading);
  const nextHeadingY = Math.sin(car.heading);
  car.vx = nextForward * nextHeadingX - nextLateral * nextHeadingY;
  car.vy = nextForward * nextHeadingY + nextLateral * nextHeadingX;
  car.x += car.vx * dt;
  car.y += car.vy * dt;
  car.speed = Math.hypot(car.vx, car.vy);
  car.surface = surface;
  car.onTrack = surfaceInfo.onTrack && surface !== 'grass' && surface !== 'gravel';
}
