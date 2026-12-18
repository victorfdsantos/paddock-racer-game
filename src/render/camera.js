// Câmera de cockpit 3D (primeira pessoa) e modo alternativo 'north'.
// Valores iniciais documentados para ajuste fino após teste visual:
export const CAMERA_CONFIG = {
  baseFovDeg: 62,        // FOV em repouso (graus)
  maxFovDeg: 78,         // FOV na velocidade máxima (graus)
  maxSpeedMs: 92,        // Velocidade de referência para abertura de FOV (m/s)
  eyeHeightM: 0.72,      // Altura dos olhos do piloto acima do solo (m)
  eyeForwardM: -0.15,    // Deslocamento longitudinal do cockpit (m, negativo = atrás do centro)
  pitchAccelFactor: 0.012, // Inclinação longitudinal (rad) por m/s² de aceleração/freio
  rollSteerFactor: 0.035,  // Inclinação lateral (rad) nas curvas
  northHeightM: 55,      // Altura da câmera alternativa 'north' (m)
};

export function lerp(a, b, alpha) {
  return a + (b - a) * alpha;
}

export function lerpAngle(a, b, alpha) {
  let diff = (b - a) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * alpha;
}

export function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export function computeFov(speedMs, config = CAMERA_CONFIG) {
  const ratio = clamp((speedMs || 0) / config.maxSpeedMs, 0, 1);
  return lerp(config.baseFovDeg, config.maxFovDeg, ratio);
}

export function interpolateCarState(prevCar, curCar, alpha) {
  if (!prevCar) return curCar;
  if (!curCar) return prevCar;
  const t = clamp(alpha ?? 1, 0, 1);
  return {
    ...curCar,
    x: lerp(prevCar.x, curCar.x, t),
    y: lerp(prevCar.y, curCar.y, t),
    heading: lerpAngle(prevCar.heading, curCar.heading, t),
    speed: lerp(prevCar.speed || 0, curCar.speed || 0, t),
    steer: lerp(prevCar.steer || 0, curCar.steer || 0, t),
    throttle: lerp(prevCar.throttle || 0, curCar.throttle || 0, t),
    brake: lerp(prevCar.brake || 0, curCar.brake || 0, t),
  };
}

/**
 * Calcula posição, rotação e FOV da câmera no espaço 3D (x, y_up, z).
 * Mundo 2D da simulação (x, y) mapeia para (x, 0, -y) em Three.js.
 */
export function computeCockpitTransform(car, mode = 'cockpit', config = CAMERA_CONFIG) {
  if (!car) {
    return {
      position: [0, config.eyeHeightM, 0],
      lookAt: [10, config.eyeHeightM, 0],
      roll: 0,
      fov: config.baseFovDeg,
    };
  }

  const worldX = car.x || 0;
  const worldZ = -(car.y || 0);
  const heading = car.heading || 0;
  const cosH = Math.cos(heading);
  const sinH = Math.sin(heading);

  if (mode === 'north') {
    return {
      position: [worldX, config.northHeightM, worldZ + 12],
      lookAt: [worldX, 0, worldZ],
      roll: 0,
      fov: 50,
    };
  }

  const speed = car.speed || 0;
  const fov = computeFov(speed, config);
  const accelProxy = (car.throttle || 0) - (car.brake || 0) * 1.4;
  const pitchOffset = accelProxy * config.pitchAccelFactor;
  const roll = -(car.steer || 0) * clamp(speed / 40, 0.2, 1) * config.rollSteerFactor;

  const camX = worldX + cosH * config.eyeForwardM;
  const camZ = worldZ - sinH * config.eyeForwardM;
  const camY = config.eyeHeightM + pitchOffset * 0.15;

  const lookDist = 25;
  const lookX = camX + cosH * lookDist;
  const lookZ = camZ - sinH * lookDist;
  const lookY = camY - 0.35 + pitchOffset * 1.5;

  return {
    position: [camX, camY, camZ],
    lookAt: [lookX, lookY, lookZ],
    roll,
    fov,
  };
}
