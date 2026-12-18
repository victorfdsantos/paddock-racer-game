export function createTeamScreen({ router }) {
  return {
    mount(container) {
      container.innerHTML = `
        <div class="screen">
          <h2>Escolha de equipe</h2>
          <p style="color:var(--muted)">Seleção de equipe em construção (M4).</p>
          <button type="button" class="btn" data-action="back">Voltar</button>
        </div>
      `;
      container.querySelector('[data-action="back"]')?.addEventListener('click', () => router.go('menu'));
    },
    unmount() {}
  };
}
