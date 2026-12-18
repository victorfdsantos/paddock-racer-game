// Smoke test de integracao da fundacao (M1):
// splash -> menu -> "Corrida" -> cockpit sobe com render + sim + input + Intermares
// Coleta erros de console/pagina/rede; se subir, salva a captura em
// docs/qa/evidencias/cockpit-prototipo.png. Nao altera codigo do jogo.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { PROJECT_ROOT, arquivosAusentes } from '../tools/project.mjs';
import { installSplashRecorder } from '../helpers/splash-recorder.mjs';

const AUSENTES = arquivosAusentes();
const PENDENTE = `PENDENTE T1.1: faltam ${AUSENTES.join(', ')} em ${PROJECT_ROOT}`;
const EVIDENCIA_DIR = path.join(PROJECT_ROOT, 'docs', 'qa', 'evidencias');
const EVIDENCIA = path.join(EVIDENCIA_DIR, 'cockpit-prototipo.png');
const EVIDENCIA_FALHA = path.join(EVIDENCIA_DIR, 'cockpit-prototipo-falha.png');

// Decodifica PNG 8 bits (RGB/RGBA, sem entrelacamento) o suficiente para medir
// a regiao do canvas na captura: quantas cores distintas e a cor media.
function analisarPng(buf, regiao) {
  const SIG = '89504e470d0a1a0a';
  if (buf.subarray(0, 8).toString('hex') !== SIG) throw new Error('captura nao e PNG');
  let off = 8;
  let w = 0;
  let h = 0;
  let bitDepth = 0;
  let colorType = 0;
  const idat = [];
  while (off + 8 <= buf.length) {
    const len = buf.readUInt32BE(off);
    const tipo = buf.toString('latin1', off + 4, off + 8);
    const dados = buf.subarray(off + 8, off + 8 + len);
    if (tipo === 'IHDR') {
      w = dados.readUInt32BE(0);
      h = dados.readUInt32BE(4);
      bitDepth = dados[8];
      colorType = dados[9];
    } else if (tipo === 'IDAT') idat.push(dados);
    else if (tipo === 'IEND') break;
    off += 12 + len;
  }
  if (bitDepth !== 8 || (colorType !== 2 && colorType !== 6)) {
    throw new Error(`PNG nao suportado: bitDepth=${bitDepth} colorType=${colorType}`);
  }
  const canais = colorType === 6 ? 4 : 3;
  const bruto = zlib.inflateSync(Buffer.concat(idat));
  const passo = w * canais;
  const pixels = Buffer.alloc(h * passo);
  let pos = 0;
  for (let y = 0; y < h; y += 1) {
    const filtro = bruto[pos];
    pos += 1;
    const linha = bruto.subarray(pos, pos + passo);
    pos += passo;
    const out = pixels.subarray(y * passo, (y + 1) * passo);
    const ant = y > 0 ? pixels.subarray((y - 1) * passo, y * passo) : null;
    for (let x = 0; x < passo; x += 1) {
      const a = x >= canais ? out[x - canais] : 0;
      const b = ant ? ant[x] : 0;
      const c = ant && x >= canais ? ant[x - canais] : 0;
      let v = linha[x];
      if (filtro === 1) v += a;
      else if (filtro === 2) v += b;
      else if (filtro === 3) v += (a + b) >> 1;
      else if (filtro === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      out[x] = v & 0xff;
    }
  }
  const r = regiao || { x: 0, y: 0, w, h };
  const cores = new Set();
  let soma = [0, 0, 0];
  let n = 0;
  let claros = 0;
  for (let y = r.y; y < Math.min(h, r.y + r.h); y += 1) {
    for (let x = r.x; x < Math.min(w, r.x + r.w); x += 1) {
      const i = y * passo + x * canais;
      const cr = pixels[i];
      const cg = pixels[i + 1];
      const cb = pixels[i + 2];
      soma[0] += cr;
      soma[1] += cg;
      soma[2] += cb;
      n += 1;
      // quantiza em 5 bits por canal para contar cores dominantes
      cores.add(((cr >> 3) << 10) | ((cg >> 3) << 5) | (cb >> 3));
      if (cr + cg + cb > 500) claros += 1;
    }
  }
  return {
    largura: w,
    altura: h,
    regiao: r,
    coresDistintas: cores.size,
    corMedia: n ? soma.map((s) => Math.round(s / n)) : [0, 0, 0],
    pixelsClaros: claros
  };
}

async function estadoDaTela(page) {
  return page.evaluate(() => {
    const txt = (sel) => document.querySelector(sel)?.textContent?.trim() ?? null;
    const vis = (sel) => {
      for (const el of document.querySelectorAll(sel)) {
        if (el.hidden) continue;
        const cs = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        if (cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0) return true;
      }
      return false;
    };
    const canvas = document.querySelector('canvas.race-canvas');
    const notice = document.querySelector('.race-notice');
    return {
      raceScreen: vis('.race-screen'),
      canvas: canvas
        ? { w: canvas.width, h: canvas.height, cssW: canvas.clientWidth, cssH: canvas.clientHeight }
        : null,
      hudRoot: Boolean(document.querySelector('.pdk-hud')),
      hudItens: Array.from(document.querySelectorAll('[data-hud]')).map((el) => el.getAttribute('data-hud')),
      hud: {
        pos: txt('[data-hud="pos"]'),
        lap: txt('[data-hud="lap"]'),
        time: txt('[data-hud="time"]'),
        speed: txt('[data-hud="speed"]'),
        gear: txt('[data-hud="gear"]'),
        wheelTransform: document.querySelector('[data-hud="wheel"]')?.style?.transform ?? null
      },
      notice: notice ? { hidden: notice.hidden, texto: (notice.textContent || '').trim() } : null,
      webglError: vis('.pdk-webgl-error') ? txt('.pdk-webgl-error') : null,
      textoCorrida: (document.querySelector('.race-screen')?.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 400)
    };
  });
}

test.describe('Smoke da fundacao (M1) - cockpit em Contra o relogio', () => {
  test('splash -> Contra o relogio sobe a corrida com renderer + sim + input + pista teste', async ({ page }) => {
    test.skip(AUSENTES.length > 0, PENDENTE);

    const diag = { console: [], pageErrors: [], http: [], requestFailed: [] };
    page.on('console', (m) => diag.console.push({ type: m.type(), text: m.text() }));
    page.on('pageerror', (e) => diag.pageErrors.push(String(e.stack || e.message || e)));
    page.on('response', (r) => {
      if (r.status() >= 400) diag.http.push(`${r.status()} ${r.url()}`);
    });
    page.on('requestfailed', (r) => diag.requestFailed.push(`${r.url()} (${r.failure()?.errorText || '?'})`));

    await page.addInitScript(() => {
      window.__qaWindowErrors = [];
      window.addEventListener('error', (e) => {
        window.__qaWindowErrors.push(`window.error: ${e.message || e.error?.message || e}`);
      });
      window.addEventListener('unhandledrejection', (e) => {
        window.__qaWindowErrors.push(`unhandledrejection: ${e.reason?.stack || e.reason?.message || e.reason}`);
      });
    });
    await page.addInitScript(installSplashRecorder);

    await page.goto('/index.html', { waitUntil: 'domcontentloaded', timeout: 15_000 });

    // 1) Splash: espera o convite e toca por coordenada (o botao pulsa).
    await page.waitForFunction(() => Boolean(window.__qa?.samples?.some((s) => s.promptVisible)), null, {
      timeout: 15_000
    });
    const convite = page.getByText(/^toque para come[cç]ar$/i).first();
    await expect(convite, 'convite do splash visivel').toBeVisible();
    const caixa = await convite.boundingBox();
    expect(caixa, 'caixa do convite').not.toBeNull();
    await page.mouse.click(caixa.x + caixa.width / 2, caixa.y + caixa.height / 2);

    // 2) Primeira execucao (sem save): calibracao -> "Continuar para o menu".
    await page.waitForFunction(
      () => {
        const vis = (sel) => {
          for (const el of document.querySelectorAll(sel)) {
            if (el.hidden) continue;
            const cs = getComputedStyle(el);
            const r = el.getBoundingClientRect();
            if (cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0) return true;
          }
          return false;
        };
        return vis('.menu-screen') || vis('[data-action="continue"], .calibration-screen');
      },
      null,
      { timeout: 10_000 }
    );
    let rota = 'menu';
    if (!(await page.locator('.menu-screen').isVisible().catch(() => false))) {
      rota = 'calibracao';
      const continuar = page.locator('[data-action="continue"]').first();
      await expect(continuar, 'botao Continuar para o menu (calibracao da 1a execucao)').toBeVisible();
      await continuar.click();
      await page.locator('.menu-screen').waitFor({ state: 'visible', timeout: 8_000 });
    }
    console.log(`[SMOKE] rota apos o splash: ${rota} -> menu`);

    // 3) Menu -> Corrida com grid completo.
    const botaoContra = page.locator('[data-action="race"]').first();
    await expect(botaoContra, 'botao Corrida no menu').toBeVisible();
    await botaoContra.click();

    // 4) A tela da corrida deve montar; os modulos carregam de forma assincrona.
    await expect(page.locator('.race-screen')).toBeVisible({ timeout: 8_000 });
    await page
      .waitForFunction(
        () => Boolean(document.querySelector('.pdk-hud') || document.querySelector('.pdk-webgl-error') || (document.querySelector('.race-notice') && !document.querySelector('.race-notice').hidden)),
        null,
        { timeout: 12_000 }
      )
      .catch(() => {});

    // Deixa o laco de quadros rodar: amostra o HUD em dois instantes.
    await page.waitForTimeout(1200);
    const t1 = await estadoDaTela(page);
    await page.waitForTimeout(2000);
    const t2 = await estadoDaTela(page);
    const gridCars = await page.evaluate(() => window.__paddockSimulation?.state?.().cars?.length ?? null).catch(() => null);

    const subiu =
      t2.raceScreen &&
      t2.canvas?.w > 0 &&
      t2.canvas?.h > 0 &&
      t2.hudRoot &&
      !t2.webglError &&
      !(t2.notice && !t2.notice.hidden) &&
      diag.pageErrors.length === 0;

    // Captura e analise da regiao do canvas: sucesso vira cockpit-prototipo.png;
    // falha vira cockpit-prototipo-falha.png (nao sobrescreve a evidencia boa).
    let captura = null;
    let evidencia = null;
    if (t2.canvas && t2.canvas.cssW > 0 && t2.canvas.cssH > 0) {
      fs.mkdirSync(EVIDENCIA_DIR, { recursive: true });
      evidencia = subiu ? EVIDENCIA : EVIDENCIA_FALHA;
      const png = await page.screenshot({ path: evidencia });
      const caixaCanvas = await page.locator('canvas.race-canvas').boundingBox();
      try {
        captura = analisarPng(png, caixaCanvas ? {
          x: Math.round(caixaCanvas.x), y: Math.round(caixaCanvas.y),
          w: Math.round(caixaCanvas.width), h: Math.round(caixaCanvas.height)
        } : null);
      } catch (err) {
        captura = { erro: String(err.message || err) };
      }
    }

    const relatorio = {
      rota,
      subiu,
      evidencia,
      t1,
      t2,
      simAvancou: Boolean(t1.hud.time && t2.hud.time && t1.hud.time !== t2.hud.time),
      captura,
      windowErrors: await page.evaluate(() => window.__qaWindowErrors || []),
      errosConsole: diag.console.filter((m) => m.type === 'error'),
      avisosConsole: diag.console.filter((m) => m.type === 'warning'),
      pageErrors: diag.pageErrors,
      http: diag.http,
      requestFailed: diag.requestFailed
    };
    console.log(`[SMOKE] ${JSON.stringify(relatorio, null, 2)}`);
    console.log(`[SMOKE] ${subiu ? 'SUBIU' : 'NAO SUBIU ate o cockpit'}; captura: ${evidencia || 'nenhuma'}`);

    expect(diag.pageErrors, `erros de pagina: ${JSON.stringify(diag.pageErrors)}`).toEqual([]);
    expect(relatorio.windowErrors, 'window.error/unhandledrejection').toEqual([]);
    expect(relatorio.errosConsole, `console.error: ${JSON.stringify(relatorio.errosConsole)}`).toEqual([]);
    expect(t2.webglError, 'erro de WebGL exibido na tela').toBeNull();
    expect(t2.notice && !t2.notice.hidden ? t2.notice.texto : null, 'aviso/erro no startRace').toBeFalsy();
    expect(t2.raceScreen, 'tela .race-screen visivel').toBe(true);
    expect(t2.canvas?.w > 0 && t2.canvas?.h > 0, 'canvas da corrida com tamanho').toBe(true);
    expect(t2.hudRoot, 'HUD .pdk-hud anexado (renderer.attachHud)').toBe(true);
    expect(relatorio.simAvancou, `tempo do HUD avancou (${t1.hud.time} -> ${t2.hud.time})`).toBe(true);
  });

  // A tela subir nao basta: o teclado precisa chegar a simulacao e mover o carro.
  // Segura W (acelerador) por ~2,4 s e exige velocidade > 0 no HUD.
  test('teclado acelera o carro na corrida (input -> sim -> HUD)', async ({ page }) => {
    test.skip(AUSENTES.length > 0, PENDENTE);

    const diag = { console: [], pageErrors: [], http: [], requestFailed: [] };
    page.on('console', (m) => diag.console.push({ type: m.type(), text: m.text() }));
    page.on('pageerror', (e) => diag.pageErrors.push(String(e.stack || e.message || e)));
    page.on('response', (r) => {
      if (r.status() >= 400) diag.http.push(`${r.status()} ${r.url()}`);
    });
    page.on('requestfailed', (r) => diag.requestFailed.push(`${r.url()} (${r.failure()?.errorText || '?'})`));
    await page.addInitScript(() => {
      window.__qaWindowErrors = [];
      window.addEventListener('error', (e) => {
        window.__qaWindowErrors.push(`window.error: ${e.message || e.error?.message || e}`);
      });
      window.addEventListener('unhandledrejection', (e) => {
        window.__qaWindowErrors.push(`unhandledrejection: ${e.reason?.stack || e.reason?.message || e.reason}`);
      });
    });
    await page.addInitScript(installSplashRecorder);

    await page.goto('/index.html', { waitUntil: 'domcontentloaded', timeout: 15_000 });

    await page.waitForFunction(() => Boolean(window.__qa?.samples?.some((s) => s.promptVisible)), null, {
      timeout: 15_000
    });
    const convite = page.getByText(/^toque para come[cç]ar$/i).first();
    await expect(convite, 'convite do splash visivel').toBeVisible();
    const caixa = await convite.boundingBox();
    expect(caixa, 'caixa do convite').not.toBeNull();
    await page.mouse.click(caixa.x + caixa.width / 2, caixa.y + caixa.height / 2);

    await page.waitForFunction(
      () => {
        const vis = (sel) => {
          for (const el of document.querySelectorAll(sel)) {
            if (el.hidden) continue;
            const cs = getComputedStyle(el);
            const r = el.getBoundingClientRect();
            if (cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0) return true;
          }
          return false;
        };
        return vis('.menu-screen') || vis('[data-action="continue"], .calibration-screen');
      },
      null,
      { timeout: 10_000 }
    );
    if (!(await page.locator('.menu-screen').isVisible().catch(() => false))) {
      const continuar = page.locator('[data-action="continue"]').first();
      await expect(continuar, 'botao Continuar para o menu (calibracao da 1a execucao)').toBeVisible();
      await continuar.click();
      await page.locator('.menu-screen').waitFor({ state: 'visible', timeout: 8_000 });
    }
    await page.locator('[data-action="race"]').first().click();
    await page.locator('.race-screen').waitFor({ state: 'visible', timeout: 8_000 });
    await page.locator('.pdk-hud').waitFor({ state: 'visible', timeout: 8_000 });
    await page.waitForTimeout(1200);

    const antes = await estadoDaTela(page);
    await page.keyboard.down('KeyW');
    const amostras = [];
    for (let i = 0; i < 4; i += 1) {
      await page.waitForTimeout(600);
      amostras.push({ ms: (i + 1) * 600, ...(await estadoDaTela(page)) });
    }
    await page.keyboard.up('KeyW');

    const comVelocidade = amostras.filter((s) => Number(s.hud.speed) > 0);
    const andou = comVelocidade.length > 0 && diag.pageErrors.length === 0;
    let evidencia = null;
    if (!andou) {
      fs.mkdirSync(EVIDENCIA_DIR, { recursive: true });
      evidencia = path.join(EVIDENCIA_DIR, 'cockpit-acelerador-falha.png');
      await page.screenshot({ path: evidencia });
    }
    const relatorio = { antes, amostras, andou, evidencia, errosConsole: diag.console.filter((m) => m.type === 'error'), pageErrors: diag.pageErrors, windowErrors: await page.evaluate(() => window.__qaWindowErrors || []) };
    console.log(`[SMOKE-TECLADO] ${JSON.stringify(relatorio, null, 2)}`);
    console.log(`[SMOKE-TECLADO] ${andou ? 'CARRO ACELEROU' : 'CARRO NAO SE MOVEU com W segurado'}; captura: ${evidencia || 'nenhuma'}`);

    expect(diag.pageErrors, `erros de pagina: ${JSON.stringify(diag.pageErrors)}`).toEqual([]);
    expect(relatorio.errosConsole, `console.error: ${JSON.stringify(relatorio.errosConsole)}`).toEqual([]);
    expect(relatorio.windowErrors, 'window.error/unhandledrejection').toEqual([]);
    expect(
      comVelocidade.length,
      `velocidade do HUD apos segurar W por 2,4 s (antes: ${antes.hud.speed} km/h; amostras: ${amostras.map((s) => `${s.ms}ms=${s.hud.speed}km/h`).join(', ')})`
    ).toBeGreaterThan(0);
  });
});
