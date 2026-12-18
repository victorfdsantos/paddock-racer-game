export function createGridScreen({ router }) {
  return {
    mount(container) {
      container.innerHTML = `
        <div class="screen">
          <h2>Largada</h2>
          <p style="color:var(--muted)">Grid de largada em construção (M4).</p>
          <button type="button" class="btn" data-action="back">Voltar</button>
        </div>
      `;
      container.querySelector('[data-action="back"]')?.addEventListener('click', () => router.go('menu'));
    },
    unmount() {}
  };
}
