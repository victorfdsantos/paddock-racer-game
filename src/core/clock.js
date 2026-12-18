export function createClock({ now = () => globalThis.performance.now() } = {}) {
  let previous = null;
  return {
    now,
    reset() { previous = null; },
    delta() {
      const current = now();
      const dt = previous === null ? 0 : Math.max(0, (current - previous) / 1000);
      previous = current;
      return dt;
    },
  };
}
