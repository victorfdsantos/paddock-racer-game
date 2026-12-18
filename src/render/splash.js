export function createSplash({ container } = {}) {
  if (!container) {
    return { show() {}, dispose() {} };
  }

  const root = document.createElement('div');
  root.className = 'vgp-splash';
  root.style.cssText = 'position:absolute;inset:0;display:none;flex-direction:column;align-items:center;justify-content:center;background:#0B0D12;color:#F2F4F8;font-family:system-ui,sans-serif;z-index:20;';
  root.innerHTML = `
    <div style="font-size:28px;font-weight:800;letter-spacing:2px;margin-bottom:18px;">VOLANTE <span style="color:#D6232A;">GP</span></div>
    <div data-splash="lights" style="display:flex;gap:10px;margin-bottom:18px;">
      ${[0, 1, 2, 3, 4].map(() => '<span style="width:14px;height:14px;border-radius:50%;background:#262B36;display:inline-block;"></span>').join('')}
    </div>
    <div data-splash="status" style="font-size:14px;opacity:0.85;">Carregando pista e carros...</div>
  `;
  container.appendChild(root);

  const statusEl = root.querySelector('[data-splash="status"]');
  const lights = Array.from(root.querySelectorAll('[data-splash="lights"] span'));

  return {
    show(state) {
      if (state === 'hidden') {
        root.style.display = 'none';
        return;
      }
      root.style.display = 'flex';
      if (state === 'loading') {
        statusEl.textContent = 'Carregando pista e carros...';
        lights.forEach((l, i) => { l.style.background = i < 3 ? '#D6232A' : '#262B36'; });
      } else if (state === 'ready') {
        statusEl.textContent = 'Toque para começar';
        lights.forEach((l) => { l.style.background = '#FF3B3B'; });
      } else if (state === 'error') {
        statusEl.textContent = 'Erro ao inicializar gráficos WebGL.';
        lights.forEach((l) => { l.style.background = '#555'; });
      }
    },
    dispose() {
      root.remove();
    },
  };
}
