export function createBus() {
  const listeners = new Map();
  return {
    on(name, fn) {
      if (typeof fn !== 'function') throw new TypeError('O listener precisa ser uma função.');
      if (!listeners.has(name)) listeners.set(name, new Set());
      listeners.get(name).add(fn);
      return () => this.off(name, fn);
    },
    off(name, fn) {
      const group = listeners.get(name);
      if (!group) return;
      group.delete(fn);
      if (group.size === 0) listeners.delete(name);
    },
    emit(name, payload) {
      for (const fn of [...(listeners.get(name) ?? [])]) fn(payload);
    },
  };
}
