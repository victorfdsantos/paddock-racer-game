import { updateSave } from '../../storage/save.js';

export function createCalibrationScreen({ router }) {
  return {
    mount(container) {
      container.innerHTML = `
        <div class="screen">
          <h2>Calibração</h2>
          <p style="color:var(--muted)">Tela de calibração em construção (M3).</p>
          <button type="button" class="btn btn-primary" data-action="continue">Continuar para o menu</button>
        </div>
      `;
      container.querySelector('[data-action="continue"]')?.addEventListener('click', () => {
        updateSave({ calibration: { savedAt: Date.now() } });
        router.go('menu');
      });
    },
    unmount() {}
  };
}
