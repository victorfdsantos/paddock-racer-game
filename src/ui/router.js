export function createRouter({ bus, container }) {
  const screens = new Map();
  let current = null;
  let currentName = null;

  function register(name, factory) {
    screens.set(name, factory);
  }

  function go(name, params = {}) {
    const factory = screens.get(name);
    if (!factory) {
      throw new Error(`Tela nao registrada: ${name}`);
    }

    if (current && typeof current.unmount === 'function') {
      current.unmount();
    }

    container.innerHTML = '';
    currentName = name;
    current = factory({ bus, container, params, router: api }) || {};
    if (typeof current.mount === 'function') {
      current.mount(container, params);
    }
    bus?.emit?.('ui:route', { name, params });
  }

  const api = {
    register,
    go,
    current: () => currentName
  };

  return api;
}
