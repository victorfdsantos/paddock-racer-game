/**
 * Pipeline de esterçamento e fachada createInput.
 * A origem (sensor, toque, teclado) não sai daqui: sample() devolve só {steer, throttle, brake}.
 */

export const STEER_HZ = 60;
export const STEER_DEFAULTS = {
  emaAlpha: 0.25,
  deadzoneDeg: 3,
  fullDeg: 60,
  exponent: 1.3,
  maxRate: 6,
};

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/** Ajustes dentro dos limites da especificação (zona 0–8°, expoente 1–2, fundo 30–90°). */
export function resolveSteerSettings(settings = {}) {
  const s = { ...STEER_DEFAULTS, ...settings };
  return {
    emaAlpha: clamp(Number(s.emaAlpha) || STEER_DEFAULTS.emaAlpha, 0, 1),
    deadzoneDeg: clamp(Number(s.deadzoneDeg), 0, 8),
    fullDeg: clamp(Number(s.fullDeg) || STEER_DEFAULTS.fullDeg, 30, 90),
    exponent: clamp(Number(s.exponent) || STEER_DEFAULTS.exponent, 1, 2),
    maxRate: Math.max(0, Number(s.maxRate) || STEER_DEFAULTS.maxRate),
  };
}

/** Um passo de média exponencial. alpha 0,25 é o passo a 60 Hz. */
export function emaStep(previous, sample, alpha = STEER_DEFAULTS.emaAlpha) {
  const a = clamp(alpha, 0, 1);
  const prev = Number.isFinite(previous) ? previous : sample;
  return prev + a * (sample - prev);
}

/**
 * Alpha equivalente a vários quadros de 60 Hz com constante 0,25.
 * 1 - (1-0,25)^(dt*60).
 */
export function emaAlphaForDt(dt, alpha = STEER_DEFAULTS.emaAlpha) {
  const frames = Math.max(0, dt) * STEER_HZ;
  if (frames === 0) return 0;
  return 1 - Math.pow(1 - clamp(alpha, 0, 1), frames);
}

/** Ângulo filtrado (graus) → esterçamento em [-1, 1], com zona morta e curva. Sem limite de taxa. */
export function mapAngleToSteer(angleDeg, settings) {
  const s = resolveSteerSettings(settings);
  const angle = Number(angleDeg) || 0;
  const magnitude = Math.abs(angle);
  if (magnitude <= s.deadzoneDeg) return 0;
  const span = Math.max(1e-6, s.fullDeg - s.deadzoneDeg);
  const normalized = clamp((magnitude - s.deadzoneDeg) / span, 0, 1);
  const curved = Math.pow(normalized, s.exponent);
  const signed = (angle < 0 ? -1 : 1) * curved;
  return clamp(signed, -1, 1);
}

/** Limita a variação a maxRate unidades por segundo. Saída permanece em [-1, 1]. */
export function rateLimit(previous, target, dt, maxRate = STEER_DEFAULTS.maxRate) {
  const prev = clamp(Number(previous) || 0, -1, 1);
  const next = clamp(Number(target) || 0, -1, 1);
  const maxDelta = Math.max(0, maxRate) * Math.max(0, dt);
  return clamp(prev + clamp(next - prev, -maxDelta, maxDelta), -1, 1);
}

/**
 * Um passo completo do volante por ângulo.
 * state: { filtered, steer } em graus filtrados e esterçamento anterior.
 */
export function stepSteer(state, angleDeg, dt, settings) {
  const s = resolveSteerSettings(settings);
  const filtered = emaStep(
    state?.filtered ?? angleDeg,
    Number(angleDeg) || 0,
    emaAlphaForDt(dt, s.emaAlpha),
  );
  const target = mapAngleToSteer(filtered, s);
  const steer = rateLimit(state?.steer ?? 0, target, dt, s.maxRate);
  return { filtered, steer };
}

function sensorPresent(settings) {
  if (settings && Object.prototype.hasOwnProperty.call(settings, 'sensorAvailable')) {
    return Boolean(settings.sensorAvailable);
  }
  return typeof globalThis.DeviceMotionEvent !== 'undefined';
}

function emit(bus, name, payload) {
  if (bus && typeof bus.emit === 'function') bus.emit(name, payload);
}

/**
 * @param {{ bus?: { emit:(n:string,p:unknown)=>void }, mode?: string, target?: EventTarget, settings?: object, now?: ()=>number }} options
 */
export function createInput(options = {}) {
  const bus = options.bus ?? null;
  const requested = options.mode ?? 'keyboard';
  const settings = options.settings ?? {};
  const now = options.now ?? (() => (typeof performance !== 'undefined' ? performance.now() : Date.now()));

  const tiltWanted = requested === 'tilt';
  const sensorOk = tiltWanted && sensorPresent(settings);
  const mode = requested === 'tilt' && !sensorOk ? 'touch' : requested;

  const keys = createKeyState();
  const pedals = createPedalState();
  let steerState = { filtered: 0, steer: 0 };
  let lastSampleMs = now();
  let unlistenKeys = () => {};
  let unlistenTouch = () => {};
  let destroyed = false;

  if (mode === 'keyboard' || mode === 'auto' || mode === 'touch') {
    unlistenKeys = bindKeyboard(options.target, keys);
  }

  emit(bus, 'input:changed', {
    source: mode,
    available: mode !== 'touch' || !tiltWanted ? true : false,
  });
  if (tiltWanted && !sensorOk) {
    emit(bus, 'input:changed', { source: 'touch', available: false });
  }

  function readPedals() {
    const auto = mode === 'auto' || settings.autoThrottle === true;
    const keyThrottle = keys.throttle ? 1 : 0;
    const keyBrake = keys.brake ? 1 : 0;
    return {
      throttle: auto && pedals.brake <= 0 ? 1 : clamp(Math.max(pedals.throttle, keyThrottle), 0, 1),
      brake: clamp(Math.max(pedals.brake, keyBrake), 0, 1),
    };
  }

  return {
    mode,
    requestedMode: requested,
    sensorOk,
    keys,
    pedals,
    settings,
    /** Liga pedais no container. Teclado puro não mexe no DOM. */
    attach(container) {
      if (destroyed) return;
      const wantsPedals = mode === 'touch' || mode === 'auto' || (tiltWanted && !sensorOk);
      if (wantsPedals) unlistenTouch = mountPedals(container, pedals, settings);
    },
    sample() {
      const t = now();
      const dt = Math.max(0, (t - lastSampleMs) / 1000);
      lastSampleMs = t;
      let steer = 0;
      if (mode === 'keyboard' || mode === 'auto' || mode === 'touch') {
        steer = keys.steer;
      } else if (sensorOk) {
        // M3 lê o acelerômetro. No M1 o sensor presente ainda não move o carro.
        steerState = stepSteer(steerState, 0, dt, settings);
        steer = steerState.steer;
      } else {
        steer = 0;
      }
      const { throttle, brake } = readPedals();
      return {
        steer: clamp(steer, -1, 1),
        throttle,
        brake,
      };
    },
    /** Valor para o ícone do volante no HUD. Só leitura. */
    visualSteer() {
      if (mode === 'keyboard' || mode === 'auto' || mode === 'touch') return clamp(keys.steer, -1, 1);
      return clamp(steerState.steer, -1, 1);
    },
    destroy() {
      destroyed = true;
      unlistenKeys();
      unlistenTouch();
      keys.left = false;
      keys.right = false;
      keys.throttle = false;
      keys.brake = false;
    },
  };
}

export function createKeyState() {
  return {
    left: false,
    right: false,
    throttle: false,
    brake: false,
    get steer() {
      if (this.left === this.right) return 0;
      return this.right ? 1 : -1;
    },
  };
}

const STEER_LEFT = new Set(['ArrowLeft', 'KeyA', 'a', 'A']);
const STEER_RIGHT = new Set(['ArrowRight', 'KeyD', 'd', 'D']);
const THROTTLE_KEYS = new Set(['ArrowUp', 'KeyW', 'w', 'W']);
const BRAKE_KEYS = new Set(['ArrowDown', 'KeyS', 's', 'S']);

/** Aplica um keydown/keyup sem depender de DOM. Ignora repetição do sistema. */
export function applyKeyEvent(state, event) {
  if (!event || event.repeat) return state;
  const down = event.type === 'keydown';
  const code = event.code || event.key || '';
  if (STEER_LEFT.has(code)) state.left = down;
  else if (STEER_RIGHT.has(code)) state.right = down;
  else if (THROTTLE_KEYS.has(code)) state.throttle = down;
  else if (BRAKE_KEYS.has(code)) state.brake = down;
  return state;
}

export function bindKeyboard(target, state) {
  if (!target || typeof target.addEventListener !== 'function') return () => {};
  const onDown = (event) => applyKeyEvent(state, event);
  const onUp = (event) => applyKeyEvent(state, event);
  target.addEventListener('keydown', onDown);
  target.addEventListener('keyup', onUp);
  return () => {
    target.removeEventListener('keydown', onDown);
    target.removeEventListener('keyup', onUp);
  };
}

export function createPedalState() {
  return { throttle: 0, brake: 0, pointers: new Map() };
}

/**
 * Qual pedal um ponto aperta. Fora da margem de 24 px não conta.
 * Acelerador na metade direita; modo canhoto inverte.
 */
export function pedalFromPoint(x, y, width, height, options = {}) {
  const margin = options.margin ?? 24;
  const leftHanded = Boolean(options.leftHanded);
  if (width <= margin * 2 || height <= margin * 2) return null;
  if (x < margin || y < margin || x > width - margin || y > height - margin) return null;
  const onRight = x >= width / 2;
  const accelSide = leftHanded ? !onRight : onRight;
  return accelSide ? 'throttle' : 'brake';
}

export function syncPedalsFromPointers(pedals, width, height, options) {
  let throttle = 0;
  let brake = 0;
  for (const point of pedals.pointers.values()) {
    const zone = point.zone || pedalFromPoint(point.x, point.y, width, height, options);
    if (zone === 'throttle') throttle = 1;
    if (zone === 'brake') brake = 1;
  }
  pedals.throttle = throttle;
  pedals.brake = brake;
}

/** Segura ou solta um pedal por ponteiro. Vários dedos ao mesmo tempo. */
export function holdPedal(pedals, zone, pointerId, held) {
  const id = `${zone}:${pointerId}`;
  if (held) pedals.pointers.set(id, { zone });
  else pedals.pointers.delete(id);
  syncPedalsFromPointers(pedals, 0, 0, {});
}

const PEDAL_LOOK = {
  brake: { label: 'Freio', color: '#c62828', side: 'left' },
  throttle: { label: 'Acelerar', color: '#2e7d32', side: 'right' },
};

/** Descrição dos dois pedais visíveis. Canhoto troca os lados. */
export function pedalLayout(options = {}) {
  const leftHanded = Boolean(options.leftHanded);
  return ['brake', 'throttle'].map((zone) => {
    const look = PEDAL_LOOK[zone];
    const visualSide = leftHanded
      ? (look.side === 'left' ? 'right' : 'left')
      : look.side;
    return { zone, label: look.label, color: look.color, side: visualSide };
  });
}

function paintPressed(button, held) {
  button.dataset.pressed = held ? '1' : '0';
  button.style.transform = held ? 'scale(0.94)' : 'scale(1)';
  button.style.filter = held ? 'brightness(1.35)' : 'none';
}

function mountPedals(container, pedals, settings) {
  const doc = container?.ownerDocument || globalThis.document;
  if (!container || !doc?.createElement) return () => {};
  const margin = settings.pedalMargin ?? 24;
  const buttons = [];

  const layer = doc.createElement('div');
  layer.setAttribute('data-pedals', 'paddock');
  layer.style.cssText = [
    'position:absolute',
    'inset:0',
    'z-index:20',
    'pointer-events:none',
    'user-select:none',
    '-webkit-user-select:none',
  ].join(';');

  for (const pedal of pedalLayout(settings)) {
    const button = doc.createElement('button');
    button.type = 'button';
    button.textContent = pedal.label;
    button.setAttribute('data-pedal', pedal.zone);
    button.setAttribute('aria-label', pedal.label);
    button.style.cssText = [
      'position:absolute',
      'bottom:' + margin + 'px',
      pedal.side + ':' + margin + 'px',
      'width:112px',
      'height:112px',
      'border-radius:56px',
      'border:0',
      'pointer-events:auto',
      'touch-action:none',
      'color:#fff',
      'font:700 16px sans-serif',
      'background:' + pedal.color,
      'box-shadow:0 6px 16px rgba(0,0,0,.35)',
    ].join(';');

    const down = (event) => {
      event.preventDefault?.();
      event.stopPropagation?.();
      button.setPointerCapture?.(event.pointerId);
      holdPedal(pedals, pedal.zone, event.pointerId, true);
      paintPressed(button, true);
    };
    const up = (event) => {
      holdPedal(pedals, pedal.zone, event.pointerId, false);
      const still = [...pedals.pointers.values()].some((point) => point.zone === pedal.zone);
      paintPressed(button, still);
    };
    button.addEventListener('pointerdown', down);
    button.addEventListener('pointerup', up);
    button.addEventListener('pointercancel', up);
    button.addEventListener('lostpointercapture', up);
    layer.appendChild(button);
    buttons.push({ button, down, up });
  }

  if (getComputedStyleSafe(container) === 'static') container.style.position = 'relative';
  container.appendChild(layer);

  return () => {
    for (const item of buttons) {
      item.button.removeEventListener('pointerdown', item.down);
      item.button.removeEventListener('pointerup', item.up);
      item.button.removeEventListener('pointercancel', item.up);
      item.button.removeEventListener('lostpointercapture', item.up);
    }
    layer.remove?.();
    pedals.pointers.clear();
    pedals.throttle = 0;
    pedals.brake = 0;
  };
}

function getComputedStyleSafe(element) {
  try {
    return element.ownerDocument?.defaultView?.getComputedStyle?.(element)?.position;
  } catch {
    return '';
  }
}
