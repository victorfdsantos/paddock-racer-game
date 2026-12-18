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
              <span class="badge">${params?.mode === 'time-trial' ? 'Contra o relógio' : 'Corrida'}</span>
            </div>
            <div class="race-notice" hidden></div>
          </div>
        </div>
      `;

      const canvas = container.querySelector('.race-canvas');
      const hud = container.querySelector('.race-hud');
      const notice = container.querySelector('.race-notice');

      for (const pedal of container.querySelectorAll('[data-pedal]')) {
        const down = (event) => {
          event.preventDefault();
          const input = container.__paddockInput;
          if (!input) return;
          const { holdPedal } = window.__paddockInputHelpers || {};
          holdPedal?.(input.pedals, pedal.dataset.pedal, event.pointerId, true);
          pedal.setPointerCapture?.(event.pointerId);
        };
        const up = (event) => {
          const input = container.__paddockInput;
          const { holdPedal } = window.__paddockInputHelpers || {};
          holdPedal?.(input?.pedals, pedal.dataset.pedal, event.pointerId, false);
        };
        pedal.addEventListener('pointerdown', down);
        pedal.addEventListener('pointerup', up);
        pedal.addEventListener('pointercancel', up);
      }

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
