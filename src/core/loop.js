import { STEP } from './config.js';
import { createClock } from './clock.js';

export function createLoop({ fixedUpdate, render, clock = createClock(), requestFrame = globalThis.requestAnimationFrame?.bind(globalThis), cancelFrame = globalThis.cancelAnimationFrame?.bind(globalThis), maxFrameDt = 0.25 } = {}) {
  if (typeof fixedUpdate !== 'function' || typeof render !== 'function') throw new TypeError('fixedUpdate e render são obrigatórios.');
  let accumulator = 0;
  let ticks = 0;
  let frameHandle = null;
  let running = false;
  const frame = () => {
    if (!running) return;
    accumulator += Math.min(clock.delta(), maxFrameDt);
    while (accumulator >= STEP) {
      fixedUpdate(STEP, ticks);
      ticks += 1;
      accumulator -= STEP;
    }
    render(accumulator / STEP, ticks);
    frameHandle = requestFrame(frame);
  };
  return {
    start() {
      if (running) return;
      if (!requestFrame) throw new Error('requestAnimationFrame não está disponível.');
      running = true;
      clock.reset();
      frameHandle = requestFrame(frame);
    },
    stop() {
      running = false;
      if (frameHandle !== null) cancelFrame?.(frameHandle);
      frameHandle = null;
      clock.reset();
    },
    frame,
    get ticks() { return ticks; },
    get alpha() { return accumulator / STEP; },
    get running() { return running; },
  };
}
