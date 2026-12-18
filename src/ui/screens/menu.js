export function createMenuScreen({ router, version = '0.1.0' }) {
  return {
    mount(container) {
      container.innerHTML = `
        <div class="screen menu-screen">
          <header class="menu-header">
            <div class="menu-title">PAD<span style="color:var(--accent)">DOCK</span></div>
            <span class="badge">v${version}</span>
          </header>

          <nav class="menu-actions" aria-label="Menu principal">
            <button type="button" class="btn btn-primary" data-action="time-trial">
              Contra o relogio
            </button>
            <button type="button" class="btn" data-action="multiplayer" disabled aria-disabled="true">
              Dois jogadores <span class="badge">em breve</span>
            </button>
            <button type="button" class="btn" data-action="settings">
              Configuracoes
            </button>
          </nav>

          <footer class="menu-footer">
            <span>5 equipes prontas para o grid</span>
            <span>Paddock v${version}</span>
          </footer>
        </div>
      `;

      container.querySelector('[data-action="time-trial"]')?.addEventListener('click', () => {
        router.go('race', { mode: 'time-trial' });
      });

      container.querySelector('[data-action="settings"]')?.addEventListener('click', () => {
        router.go('settings');
      });
    },
    unmount() {}
  };
}
