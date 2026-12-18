import { loadSave, updateSave } from '../../storage/save.js';

export function createSettingsScreen({ router, bus }) {
  return {
    mount(container) {
      const save = loadSave();
      const s = save.settings;

      container.innerHTML = `
        <div class="screen settings-screen">
          <div style="width:min(560px,100%);display:flex;justify-content:space-between;align-items:center;">
            <h2 style="margin:0;">Configurações</h2>
            <button type="button" class="btn" data-action="back">Voltar</button>
          </div>

          <div class="settings-panel">
            <label class="setting-row">
              <span>Sensibilidade (${s.sensitivity.toFixed(2)})</span>
              <input type="range" min="0.5" max="2" step="0.05" value="${s.sensitivity}" data-field="sensitivity">
            </label>
            <label class="setting-row">
              <span>Ângulo máximo (${s.maxAngleDeg}°)</span>
              <input type="range" min="20" max="90" step="5" value="${s.maxAngleDeg}" data-field="maxAngleDeg">
            </label>
            <label class="setting-row">
              <span>Zona morta (${s.deadZoneDeg}°)</span>
              <input type="range" min="0" max="10" step="1" value="${s.deadZoneDeg}" data-field="deadZoneDeg">
            </label>
            <label class="setting-row">
              <span>Câmera</span>
              <select data-field="camera">
                <option value="cockpit" ${s.camera === 'cockpit' ? 'selected' : ''}>Cockpit</option>
                <option value="north" ${s.camera === 'north' ? 'selected' : ''}>Norte</option>
              </select>
            </label>
            <label class="setting-row">
              <span>Áudio</span>
              <input type="checkbox" ${s.audio ? 'checked' : ''} data-field="audio">
            </label>
            <label class="setting-row">
              <span>Volume (${Math.round((s.volume ?? 0.8) * 100)}%)</span>
              <input type="range" min="0" max="100" step="5" value="${Math.round((s.volume ?? 0.8) * 100)}" data-field="volume">
            </label>
            <label class="setting-row">
              <span>Modo canhoto</span>
              <input type="checkbox" ${s.leftHanded ? 'checked' : ''} data-field="leftHanded">
            </label>
            <label class="setting-row">
              <span>Acelerador automático</span>
              <input type="checkbox" ${s.autoThrottle ? 'checked' : ''} data-field="autoThrottle">
            </label>
            <label class="setting-row">
              <span>Depuração</span>
              <input type="checkbox" ${s.debug ? 'checked' : ''} data-field="debug">
            </label>
          </div>
        </div>
      `;

      container.querySelector('[data-action="back"]')?.addEventListener('click', () => {
        router.go('menu');
      });

      container.querySelectorAll('[data-field]').forEach((el) => {
        el.addEventListener('change', () => {
          const field = el.dataset.field;
          let value;
          if (el.type === 'checkbox') {
            value = el.checked;
          } else if (field === 'volume') {
            value = Number(el.value) / 100;
          } else if (el.type === 'range') {
            value = Number(el.value);
          } else {
            value = el.value;
          }
          const updated = updateSave({ settings: { [field]: value } });
          bus?.emit?.('audio:settings', updated.settings);
        });
      });
    },
    unmount() {}
  };
}
