export function createPairingScreen({ router }) {
  return {
    mount(container) {
      container.innerHTML = `
        <div class="screen">
          <h2>Pareamento</h2>
          <p style="color:var(--muted)">Multiplayer em construção (M5).</p>
          <button type="button" class="btn" data-action="back">Voltar</button>
        </div>
      `;
      container.querySelector('[data-action="back"]')?.addEventListener('click', () => router.go('menu'));
    },
    unmount() {}
  };
}
