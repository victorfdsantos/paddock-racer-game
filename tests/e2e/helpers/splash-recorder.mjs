// Gravador injetado na pagina ANTES de qualquer script do jogo.
// Mede pelo relogio da propria pagina (performance.now()) o instante em que:
// - o splash fica visivel;
// - cada uma das 5 luzes acende;
// - "Toque para comecar" fica visivel.
// A fonte e o DOM (MutationObserver + amostragem a cada 25 ms), sem acoplar a
// variaveis internas do jogo. Hooks aceitos estao em tests/e2e/README.md.
//
// Esta funcao e serializada por page.addInitScript: nao pode usar nada de fora.
export function installSplashRecorder() {
  const SPLASH = '.splash-screen, [data-screen="splash"], [data-tela="splash"], #splash';
  const LIGHT = '.light-dot, [data-light], [data-luz], .luz, [id^="lamp-"]';
  const LIT_CLASSES = ['on', 'lit', 'acesa', 'aceso', 'active', 'is-lit'];
  const qa = (window.__qa = window.__qa || {});
  qa.timeOrigin = performance.now();
  qa.samples = [];
  qa.ultimo = null;

  function colapsar(texto) {
    return String(texto || '').replace(/\s+/g, ' ').trim();
  }

  function ehVisivel(el) {
    if (!el || !el.isConnected) return false;
    if (el.hidden) return false;
    // ancestral com [hidden]
    for (let p = el; p && p.nodeType === 1; p = p.parentElement) {
      if (p.hidden) return false;
    }
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || cs.visibility === 'collapse') return false;
    if (Number(cs.opacity) <= 0.05) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }

  function acharElemento(selector) {
    const lista = document.querySelectorAll(selector);
    for (const el of lista) {
      if (ehVisivel(el)) return el;
    }
    return lista[0] || null;
  }

  function acharPrompt(escopo) {
    const raiz = escopo || document;
    const candidatos = raiz.querySelectorAll(
      '[data-action="start"], .splash-prompt, [data-prompt], button, [role="button"], p, div, span'
    );
    let achado = null;
    for (const el of candidatos) {
      const txt = colapsar(el.textContent);
      if (!/^toque para come[cç]ar[.!]?$/i.test(txt)) continue;
      // prefere o elemento mais especifico (sem filhos com o mesmo texto)
      const filhos = Array.from(el.children || []);
      const temFilhoComTexto = filhos.some((f) => /toque para come/i.test(f.textContent || ''));
      if (temFilhoComTexto) continue;
      achado = el;
      break;
    }
    return achado;
  }

  function luzAcesa(el) {
    for (const c of LIT_CLASSES) if (el.classList && el.classList.contains(c)) return true;
    const dl = el.getAttribute && el.getAttribute('data-lit');
    if (dl === 'true' || dl === '1' || dl === 'on') return true;
    const ds = el.getAttribute && el.getAttribute('data-state');
    if (ds === 'on' || ds === 'lit' || ds === 'acesa') return true;
    if (el.getAttribute && el.getAttribute('aria-pressed') === 'true') return true;
    return false;
  }

  function amostrar() {
    const splashEl = document.querySelector(SPLASH);
    const splashVisible = ehVisivel(splashEl);
    const luzes = Array.from(document.querySelectorAll(LIGHT)).filter((el) =>
      splashEl ? splashEl.contains(el) : true
    );
    const lit = luzes.map(luzAcesa);
    const promptEl = acharPrompt(splashEl || document);
    const promptVisible = Boolean(promptEl) && ehVisivel(promptEl);
    const promptText = promptEl ? colapsar(promptEl.textContent) : '';
    const key = JSON.stringify([splashVisible, lit, promptVisible, promptText]);
    if (key === qa.ultimo) return;
    qa.ultimo = key;
    qa.samples.push({
      at: performance.now(),
      splashVisible,
      lightCount: luzes.length,
      lit,
      promptVisible,
      promptText
    });
  }

  function iniciar() {
    amostrar();
    const obs = new MutationObserver(amostrar);
    obs.observe(document.documentElement, {
      subtree: true,
      childList: true,
      attributes: true,
      characterData: true
    });
    qa.obs = obs;
    qa.timer = setInterval(amostrar, 25);
    window.addEventListener('resize', amostrar);
    window.addEventListener('orientationchange', amostrar);
    document.addEventListener('visibilitychange', amostrar);
  }

  if (document.documentElement) iniciar();
  else document.addEventListener('DOMContentLoaded', iniciar, { once: true });
}
