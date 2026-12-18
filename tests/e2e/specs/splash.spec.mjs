// A1 (parte automatizavel no Chromium headless):
//  - o splash aparece em menos de 1 s depois de abrir;
//  - "Toque para comecar" so aparece depois das 5 luzes (min. 0,4 s cada);
//  - o toque no convite sai do splash e leva ao menu (na 1a execucao, passa
//    pelo tutorial de calibracao, conforme contrato 8, e segue ao menu).
// O que so o aparelho real prova (sensores, tela cheia, instalacao) esta em
// docs/qa/roteiros-dispositivos.md.
import { test, expect } from '@playwright/test';
import { PROJECT_ROOT, arquivosAusentes } from '../tools/project.mjs';
import { installSplashRecorder } from '../helpers/splash-recorder.mjs';
import { analisarTimeline } from '../helpers/timeline.mjs';

const AUSENTES = arquivosAusentes();
const PENDENTE = `PENDENTE T1.1: faltam ${AUSENTES.join(', ')} em ${PROJECT_ROOT} (aguardando entrega da UI/PWA)`;

const SEL_SPLASH = '.splash-screen, [data-screen="splash"], [data-tela="splash"], #splash';
const SEL_MENU = '.menu-screen, [data-screen="menu"], [data-tela="menu"], #menu';
const SEL_CALIBRACAO =
  '[data-screen="calibration"], [data-tela="calibration"], .calibration-screen, #calibration';

// Tolerancias: o relogio da pagina pode atrasar a amostra em ~1 quadro (25 ms de
// amostragem + MutationObserver). Nao afrouxa o requisito de 0,4 s por luz.
const TOLERANCIA_MS = 25;
const LIMITE_SPLASH_MS = 1000;
const INTERVALO_MIN_LUZ_MS = 400;
const ABERTURA_MIN_CONVITE_MS = 400 + 5 * 400; // logo (0,4 s) + 5 luzes x 0,4 s
const ESPERA_CONVITE_MS = 15_000;

function ligarDiagnostico(page) {
  const diag = { erros: [], falhas: [] };
  page.on('pageerror', (e) => diag.erros.push(String(e.message || e)));
  page.on('console', (m) => {
    if (m.type() === 'error') diag.erros.push(`console.error: ${m.text()}`);
  });
  page.on('response', (r) => {
    if (r.status() >= 400) diag.falhas.push(`${r.status()} ${r.url()}`);
  });
  page.on('requestfailed', (r) => {
    diag.falhas.push(`falhou ${r.url()} (${r.failure()?.errorText || 'sem detalhe'})`);
  });
  return diag;
}

async function abrirSplash(page) {
  const diag = ligarDiagnostico(page);
  await page.addInitScript(installSplashRecorder);
  const resp = await page.goto('/index.html', { waitUntil: 'domcontentloaded', timeout: 15_000 });
  expect(resp, 'resposta de /index.html').toBeTruthy();
  expect(resp.status(), `GET /index.html devolveu ${resp.status()}`).toBe(200);

  try {
    await page.waitForFunction(
      () => Boolean(window.__qa?.samples?.some((s) => s.promptVisible)),
      null,
      { timeout: ESPERA_CONVITE_MS }
    );
  } catch {
    const ultimas = await page
      .evaluate(() => (window.__qa?.samples || []).slice(-8))
      .catch(() => []);
    throw new Error(
      `"Toque para comecar" nao apareceu em ${ESPERA_CONVITE_MS / 1000} s. ` +
        `Ultimas amostras: ${JSON.stringify(ultimas)}. ` +
        `Erros da pagina: ${JSON.stringify(diag.erros)}. ` +
        `Falhas de rede: ${JSON.stringify(diag.falhas)}.`
    );
  }
  const samples = await page.evaluate(() => window.__qa.samples);
  return { samples, timeline: analisarTimeline(samples), diag };
}

function resumo(tl) {
  return (
    `splash=${tl.splashAtMs?.toFixed(0) ?? '?'} ms, ` +
    `luzes=[${tl.lightsOnAtMs.map((t) => (t === null ? '-' : t.toFixed(0))).join(', ')}] ms, ` +
    `convite=${tl.promptAtMs?.toFixed(0) ?? '?'} ms, texto="${tl.promptText}"`
  );
}

test.describe('A1 - splash e primeiro toque (Chromium headless)', () => {
  test('o splash fica visivel em menos de 1 s depois de abrir', async ({ page }) => {
    test.skip(AUSENTES.length > 0, PENDENTE);
    const { timeline: tl } = await abrirSplash(page);
    console.log(`[A1] ${resumo(tl)}`);
    expect(tl.splashAtMs, 'o splash nao foi encontrado no DOM (seletores de hooks em README.md)').not.toBeNull();
    expect(
      tl.splashAtMs,
      `splash visivel so em ${tl.splashAtMs?.toFixed(0)} ms (limite ${LIMITE_SPLASH_MS} ms). ${resumo(tl)}`
    ).toBeLessThan(LIMITE_SPLASH_MS);
  });

  test('"Toque para comecar" so aparece depois das 5 luzes, com pelo menos 0,4 s entre elas', async ({ page }) => {
    test.skip(AUSENTES.length > 0, PENDENTE);
    const { timeline: tl } = await abrirSplash(page);
    console.log(`[A1] ${resumo(tl)}`);

    expect(tl.lightCount, 'o splash precisa ter 5 elementos de luz (hook .light-dot / [data-light])').toBe(5);
    expect(tl.todasAsCincoAcenderam, `nem todas as 5 luzes acenderam. ${resumo(tl)}`).toBe(true);

    for (let i = 1; i < 5; i += 1) {
      const delta = tl.lightsOnAtMs[i] - tl.lightsOnAtMs[i - 1];
      expect(delta, `intervalo entre a luz ${i} e a luz ${i + 1} = ${delta.toFixed(0)} ms (min. 400 ms)`).toBeGreaterThanOrEqual(
        INTERVALO_MIN_LUZ_MS - TOLERANCIA_MS
      );
    }

    expect(
      tl.promptApareceuAntesDasCinco,
      `"Toque para comecar" apareceu antes de as 5 luzes acenderem. ${resumo(tl)}`
    ).toBe(false);
    expect(tl.promptAtMs, 'instante do convite').not.toBeNull();
    expect(
      tl.promptAtMs,
      `convite visivel em ${tl.promptAtMs?.toFixed(0)} ms, antes do minimo de ${ABERTURA_MIN_CONVITE_MS} ms (0,4 s de logo + 5 x 0,4 s de luz). ${resumo(tl)}`
    ).toBeGreaterThanOrEqual(ABERTURA_MIN_CONVITE_MS - TOLERANCIA_MS);
    expect(
      tl.promptAtMs,
      `convite (${tl.promptAtMs?.toFixed(0)} ms) nao veio depois da 5a luz (${tl.lightsOnAtMs[4]?.toFixed(0)} ms). ${resumo(tl)}`
    ).toBeGreaterThan(tl.lightsOnAtMs[4]);

    expect(tl.promptText, 'texto do convite').toMatch(/^toque para come[cç]ar$/i);
    const comCedilha = /Toque para começar/i.test(tl.promptText);
    test.info().annotations.push({
      type: 'texto-do-convite',
      description: comCedilha
        ? 'ok: "Toque para começar"'
        : `divergencia de acentuacao: o botao mostra "${tl.promptText}" (esperado "Toque para começar")`
    });
  });

  test('tocar em "Toque para comecar" sai do splash e chega ao menu', async ({ page }) => {
    test.skip(AUSENTES.length > 0, PENDENTE);
    const diag = ligarDiagnostico(page);
    await page.addInitScript(installSplashRecorder);
    await page.goto('/index.html', { waitUntil: 'domcontentloaded', timeout: 15_000 });
    await page.waitForFunction(
      () => Boolean(window.__qa?.samples?.some((s) => s.promptVisible)),
      null,
      { timeout: ESPERA_CONVITE_MS }
    );
    const tl = analisarTimeline(await page.evaluate(() => window.__qa.samples));

    const convite = page.getByText(/^toque para come[cç]ar$/i).first();
    await expect(convite, 'convite visivel para tocar').toBeVisible();
    // O convite pulsa (animacao CSS infinita); por isso o clique e por coordenada,
    // como um dedo de verdade: nao espera o elemento ficar "estavel".
    const caixa = await convite.boundingBox();
    expect(caixa, 'caixa do convite na tela').not.toBeNull();
    await page.mouse.click(caixa.x + caixa.width / 2, caixa.y + caixa.height / 2);

    const detectar = ({ menu, calibracao, splash }) => {
      const vis = (sel) => {
        for (const el of document.querySelectorAll(sel)) {
          if (el.hidden) continue;
          const cs = getComputedStyle(el);
          const r = el.getBoundingClientRect();
          if (cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0) return true;
        }
        return false;
      };
      const tituloCalibracao = Array.from(document.querySelectorAll('h1, h2, .screen-title')).some((el) => {
        const cs = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        return (
          r.width > 0 &&
          r.height > 0 &&
          cs.display !== 'none' &&
          /^calibra[cç][aã]o$/i.test((el.textContent || '').trim())
        );
      });
      const app = document.getElementById('app') || document.body;
      return {
        splash: vis(splash),
        menu: vis(menu),
        calibracao: vis(calibracao) || tituloCalibracao,
        texto: (app.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 240)
      };
    };
    const seletores = { menu: SEL_MENU, calibracao: SEL_CALIBRACAO, splash: SEL_SPLASH };

    try {
      await page.waitForFunction(
        ({ menu, calibracao, splash }) => {
          const vis = (sel) => {
            for (const el of document.querySelectorAll(sel)) {
              if (el.hidden) continue;
              const cs = getComputedStyle(el);
              const r = el.getBoundingClientRect();
              if (cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0) return true;
            }
            return false;
          };
          const titulo = Array.from(document.querySelectorAll('h1, h2, .screen-title')).some((el) => {
            const cs = getComputedStyle(el);
            const r = el.getBoundingClientRect();
            return (
              r.width > 0 &&
              r.height > 0 &&
              cs.display !== 'none' &&
              /^calibra[cç][aã]o$/i.test((el.textContent || '').trim())
            );
          });
          return vis(menu) || vis(calibracao) || titulo;
        },
        seletores,
        { timeout: 8_000 }
      );
    } catch {
      const estado = await page.evaluate(detectar, seletores).catch(() => null);
      throw new Error(
        `depois do toque em "${tl.promptText}" o jogo nao chegou ao menu nem a calibracao em 8 s. ` +
          `Estado: ${JSON.stringify(estado)}. Erros: ${JSON.stringify(diag.erros)}.`
      );
    }

    let estado = await page.evaluate(detectar, seletores);
    test.info().annotations.push({
      type: 'rota-apos-toque',
      description: estado.menu ? 'menu' : estado.calibracao ? 'calibracao (primeira execucao)' : 'desconhecida'
    });

    if (estado.calibracao && !estado.menu) {
      // Contrato 8: na primeira execucao o toque leva ao tutorial de calibracao.
      const continuar = page
        .locator('[data-action="continue"], [data-action="skip"], [data-action="calibration-done"]')
        .first();
      const porTexto = page.getByRole('button', { name: /continuar|pular|ir para o menu|menu/i }).first();
      const alvo = (await continuar.count()) > 0 ? continuar : porTexto;
      await expect(alvo, 'botao para avancar da calibracao ao menu').toBeVisible();
      await alvo.click();
      await page.waitForFunction(
        (menu) => {
          for (const el of document.querySelectorAll(menu)) {
            if (el.hidden) continue;
            const cs = getComputedStyle(el);
            const r = el.getBoundingClientRect();
            if (cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0) return true;
          }
          return false;
        },
        SEL_MENU,
        { timeout: 5_000 }
      );
      estado = await page.evaluate(detectar, seletores);
    }

    expect(estado.menu, `menu nao ficou visivel depois do toque. Tela atual: "${estado.texto}"`).toBe(true);
    expect(estado.splash, 'o splash continuou visivel depois do toque').toBe(false);
  });
});
