export function createResultScreen({ router }) {
  return {
    mount(container) {
      container.innerHTML = `
        <div class="screen">
          <h2>Resultado</h2>
          <p style="color:var(--muted)">Resultado da corrida em construção (M4).</p>
          <button type="button" class="btn" data-action="back">Voltar</button>
        </div>
      `;
      container.querySelector('[data-action="back"]')?.addEventListener('click', () => router.go('menu'));
    },
    unmount() {}
  };
}
