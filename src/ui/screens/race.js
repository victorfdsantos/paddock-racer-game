export function createRaceScreen({ router, startRace }) {
  let cleanup = null;

  return {
    mount(container, params) {
      container.innerHTML = `
        <div class="screen race-screen">
          <canvas class="race-canvas"></canvas>
          <div class="race-hud">
            <div class="race-topbar">
              <button type="button" class="btn" data-action="exit">Sair</button>
              <span class="badge">Contra o relógio</span>
            </div>
            <div class="race-notice" hidden></div>
          </div>
        </div>
      `;

      const canvas = container.querySelector('.race-canvas');
      const hud = container.querySelector('.race-hud');
      const notice = container.querySelector('.race-notice');

      container.querySelector('[data-action="exit"]')?.addEventListener('click', () => {
        router.go('menu');
      });

      if (typeof startRace === 'function') {
        Promise.resolve(startRace({ canvas, hud, notice, params })).then((stop) => {
          if (typeof stop === 'function') cleanup = stop;
        }).catch((err) => {
          if (notice) {
            notice.hidden = false;
            notice.textContent = err?.message || 'Módulo de corrida ainda não disponível.';
          }
        });
      }
    },
    unmount() {
      if (typeof cleanup === 'function') {
        cleanup();
        cleanup = null;
      }
    }
  };
}
