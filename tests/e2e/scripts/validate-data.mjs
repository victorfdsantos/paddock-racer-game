#!/usr/bin/env node
// Validacao de QA dos JSON do Paddock contra docs/contratos.md (secoes 10 e 11).
// E uma checagem externa de esquema e invariantes basicas; os testes de dono
// (tests/data, tests/sim...) continuam sendo a fonte detalhada de cada pasta.
//
// Uso (a partir de tests/e2e): node scripts/validate-data.mjs [--json]
// Saida: 0 = tudo valido; 1 = ha erro; 2 = sem erros, mas falta arquivo da fundacao.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = process.env.QA_ROOT ? path.resolve(process.env.QA_ROOT) : path.resolve(HERE, '..', '..', '..');
const JSON_MODE = process.argv.includes('--json');
const NAME = 'Paddock';

const results = [];
function novo(file, status = 'ok', pendencia = '') {
  const r = { file, status, pendencia, errors: [], warnings: [] };
  results.push(r);
  return r;
}
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const isStr = (v) => typeof v === 'string' && v.trim().length > 0;
const isHex = (v) => typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v);

function readJson(relFile, r) {
  try {
    return JSON.parse(fs.readFileSync(path.join(ROOT, relFile), 'utf8'));
  } catch (err) {
    r.errors.push(`JSON invalido: ${err.message}`);
    return null;
  }
}

function checkManifest() {
  const relFile = 'manifest.webmanifest';
  const abs = path.join(ROOT, relFile);
  if (!fs.existsSync(abs)) {
    novo(relFile, 'pendente', 'aguardando T1.1 (manifest)');
    return;
  }
  const r = novo(relFile);
  const m = readJson(relFile, r);
  if (!m) return;
  if (m.name !== NAME) r.errors.push(`name deve ser "${NAME}" (veio ${JSON.stringify(m.name)})`);
  if (m.short_name !== NAME) r.errors.push(`short_name deve ser "${NAME}" (veio ${JSON.stringify(m.short_name)})`);
  if (m.display !== 'fullscreen') r.errors.push(`display deve ser "fullscreen" (veio ${JSON.stringify(m.display)})`);
  if (m.orientation !== 'landscape') r.errors.push(`orientation deve ser "landscape" (veio ${JSON.stringify(m.orientation)})`);
  if (!isStr(m.start_url)) r.errors.push('start_url ausente');
  for (const key of ['theme_color', 'background_color']) {
    if (!isHex(m[key])) r.errors.push(`${key} deve ser #RRGGBB (veio ${JSON.stringify(m[key])})`);
  }
  if (!Array.isArray(m.icons) || m.icons.length === 0) {
    r.errors.push('icons deve ser uma lista nao vazia');
    return;
  }
  for (const [i, ic] of m.icons.entries()) {
    const rot = `icons[${i}]`;
    if (!ic || typeof ic !== 'object') {
      r.errors.push(`${rot} invalido`);
      continue;
    }
    if (!isStr(ic.src)) {
      r.errors.push(`${rot}.src ausente`);
      continue;
    }
    const iconAbs = path.resolve(ROOT, ic.src.replace(/^\.\//, ''));
    if (!iconAbs.startsWith(ROOT + path.sep)) r.errors.push(`${rot}.src fora da raiz do projeto`);
    else if (!fs.existsSync(iconAbs)) r.errors.push(`${rot}.src nao existe no disco: ${ic.src}`);
    if (typeof ic.sizes !== 'string' || !/^\d+x\d+$/.test(ic.sizes)) r.errors.push(`${rot}.sizes deve ser "LxA"`);
    if (typeof ic.purpose !== 'string' || !/^(any|maskable|monochrome)( (any|maskable|monochrome))*$/.test(ic.purpose)) {
      r.errors.push(`${rot}.purpose invalido: ${JSON.stringify(ic.purpose)}`);
    }
    // Confere as dimensoes reais do PNG contra o declarado.
    if (ic.sizes && iconAbs.endsWith('.png') && fs.existsSync(iconAbs)) {
      const buf = fs.readFileSync(iconAbs);
      if (buf.length >= 24 && buf.toString('latin1', 1, 4) === 'PNG') {
        const w = buf.readUInt32BE(16);
        const h = buf.readUInt32BE(20);
        if (`${w}x${h}` !== ic.sizes) r.errors.push(`${rot} (${ic.src}) declara ${ic.sizes} mas o PNG tem ${w}x${h}`);
      } else {
        r.errors.push(`${rot} (${ic.src}) nao e um PNG valido`);
      }
    }
  }
}

function checkPhysics() {
  const relFile = 'data/physics.json';
  const r = novo(relFile, 'ok');
  if (!fs.existsSync(path.join(ROOT, relFile))) {
    r.status = 'pendente';
    r.pendencia = 'aguardando T1.2/T1.4 (physics.json)';
    return null;
  }
  const p = readJson(relFile, r);
  if (!p) return null;
  if (!isNum(p.version)) r.errors.push('version deve ser numero');
  if (!isNum(p.step) || Math.abs(p.step - 1 / 120) > 1e-9) {
    r.errors.push(`step deve ser 1/120 s (0.008333333333333333); veio ${JSON.stringify(p.step)}`);
  }
  const car = p.car;
  if (!car || typeof car !== 'object') {
    r.errors.push('car ausente');
  } else {
    const positivos = ['wheelbase', 'steerMaxLowDeg', 'steerMaxHighDeg', 'steerMaxAtSpeed', 'topSpeed', 'accel', 'brakeDecel', 'lateralGrip', 'steerRateLimit'];
    for (const k of positivos) {
      if (!isNum(car[k]) || car[k] <= 0) r.errors.push(`car.${k} deve ser numero > 0 (veio ${JSON.stringify(car[k])})`);
    }
    for (const k of ['drag', 'downforceEffect']) {
      if (!isNum(car[k]) || car[k] < 0) r.errors.push(`car.${k} deve ser numero >= 0 (veio ${JSON.stringify(car[k])})`);
    }
    if (isNum(car.steerMaxLowDeg) && isNum(car.steerMaxHighDeg) && car.steerMaxLowDeg <= car.steerMaxHighDeg) {
      r.errors.push('car.steerMaxLowDeg deve ser maior que car.steerMaxHighDeg (ângulo diminui com a velocidade)');
    }
    if (!isNum(car.brakeSteerPenalty) || car.brakeSteerPenalty < 0 || car.brakeSteerPenalty > 1) {
      r.errors.push('car.brakeSteerPenalty deve estar em [0, 1]');
    }
  }
  const surf = p.surfaces;
  if (!surf || typeof surf !== 'object') {
    r.errors.push('surfaces ausente');
  } else {
    for (const nome of ['asphalt', 'kerb', 'grass', 'gravel', 'wall']) {
      const s = surf[nome];
      if (!s || typeof s !== 'object') {
        r.errors.push(`surfaces.${nome} ausente`);
        continue;
      }
      if (!isStr(s.effect)) r.errors.push(`surfaces.${nome}.effect ausente`);
      if (nome === 'wall') {
        if (!isNum(s.speedLoss) || s.speedLoss < 0 || s.speedLoss > 1) r.errors.push('surfaces.wall.speedLoss deve estar em [0, 1]');
      } else {
        if (!isNum(s.grip) || s.grip <= 0) r.errors.push(`surfaces.${nome}.grip deve ser numero > 0`);
        if (!isNum(s.drag) || s.drag < 0) r.errors.push(`surfaces.${nome}.drag deve ser numero >= 0`);
      }
    }
  }
  const race = p.race;
  if (!race || typeof race !== 'object') {
    r.errors.push('race ausente');
  } else {
    for (const k of ['lapsDefault', 'lapsMin', 'lapsMax', 'gridSize']) {
      if (!Number.isInteger(race[k])) r.errors.push(`race.${k} deve ser inteiro`);
    }
    if (Number.isInteger(race.lapsMin) && Number.isInteger(race.lapsDefault) && Number.isInteger(race.lapsMax)) {
      if (!(race.lapsMin <= race.lapsDefault && race.lapsDefault <= race.lapsMax)) {
        r.errors.push('race: esperado lapsMin <= lapsDefault <= lapsMax');
      }
      if (race.lapsMin < 1) r.errors.push('race.lapsMin deve ser >= 1');
    }
  }
  if (!p.teams || !isNum(p.teams.statSum) || p.teams.statSum <= 0) r.errors.push('teams.statSum deve ser numero > 0');
  return { data: p, result: r };
}

function checkTeams(statSum) {
  const relFile = 'data/teams.json';
  const r = novo(relFile);
  if (!fs.existsSync(path.join(ROOT, relFile))) {
    r.status = 'pendente';
    r.pendencia = 'aguardando T1.4 (teams.json)';
    return;
  }
  const raw = readJson(relFile, r);
  if (raw === null) return;
  const teams = Array.isArray(raw) ? raw : raw?.teams;
  if (!Array.isArray(teams)) {
    r.errors.push('esperado um array de equipes (ou { teams: [...] })');
    return;
  }
  if (teams.length !== 5) r.errors.push(`devem existir exatamente 5 equipes (veio ${teams.length})`);
  const ids = new Set();
  const nomes = new Set();
  const shorts = new Set();
  const alvo = isNum(statSum) ? statSum : 5.0;
  const stats = ['topSpeed', 'accel', 'brake', 'grip', 'downforce'];
  teams.forEach((t, i) => {
    const rot = `equipe[${i}]${t?.id ? ` (${t.id})` : ''}`;
    if (!t || typeof t !== 'object') {
      r.errors.push(`${rot} invalida`);
      return;
    }
    if (!isStr(t.id) || !/^[a-z0-9][a-z0-9_-]*$/.test(t.id)) r.errors.push(`${rot}: id deve ser slug minusculo`);
    else if (ids.has(t.id)) r.errors.push(`${rot}: id repetido`);
    else ids.add(t.id);
    if (!isStr(t.name)) r.errors.push(`${rot}: name ausente`);
    else if (nomes.has(t.name.trim().toLowerCase())) r.errors.push(`${rot}: name repetido`);
    else nomes.add(t.name.trim().toLowerCase());
    if (typeof t.shortName !== 'string' || t.shortName.length !== 3) r.errors.push(`${rot}: shortName deve ter 3 letras`);
    else if (shorts.has(t.shortName)) r.errors.push(`${rot}: shortName repetido`);
    else shorts.add(t.shortName);
    for (const c of ['primary', 'secondary', 'accent']) {
      if (!isHex(t.colors?.[c])) r.errors.push(`${rot}: colors.${c} deve ser #RRGGBB`);
    }
    let soma = 0;
    let somaOk = true;
    for (const k of stats) {
      const v = t.stats?.[k];
      if (!isNum(v) || v <= 0) {
        r.errors.push(`${rot}: stats.${k} deve ser numero > 0`);
        somaOk = false;
      } else soma += v;
    }
    if (somaOk && Math.abs(soma - alvo) > 0.005) {
      r.errors.push(`${rot}: soma dos 5 multiplicadores = ${soma.toFixed(3)} (esperado ${alvo.toFixed(2)} ±0,005)`);
    }
    if (!Array.isArray(t.drivers)) r.errors.push(`${rot}: drivers deve ser lista (vazia na V1)`);
    if (!t.career || typeof t.career !== 'object') r.errors.push(`${rot}: career ausente`);
    else {
      for (const k of ['budget', 'reputation', 'upgrades']) {
        if (!(k in t.career)) r.errors.push(`${rot}: career.${k} ausente`);
      }
    }
  });
}

function checkDrivers() {
  const relFile = 'data/drivers.json';
  const r = novo(relFile);
  if (!fs.existsSync(path.join(ROOT, relFile))) {
    r.status = 'pendente';
    r.pendencia = 'aguardando T1.4 (drivers.json)';
    return;
  }
  const raw = readJson(relFile, r);
  if (raw === null) return;
  let lista;
  if (Array.isArray(raw)) lista = raw;
  else if (raw && typeof raw === 'object' && Array.isArray(raw.drivers)) lista = raw.drivers;
  else if (raw && typeof raw === 'object' && Object.keys(raw).length === 0) lista = [];
  else {
    r.errors.push('drivers.json deve ser [] na V1 (ou lista de pilotos / { drivers: [...] })');
    return;
  }
  if (lista.length > 0) r.warnings.push(`V1 prevê drivers.json vazio; ha ${lista.length} piloto(s) — conferir se e intencional`);
  lista.forEach((d, i) => {
    const rot = `piloto[${i}]${d?.id ? ` (${d.id})` : ''}`;
    if (!isStr(d?.id)) r.errors.push(`${rot}: id ausente`);
    if (!isStr(d?.name)) r.errors.push(`${rot}: name ausente`);
    for (const k of ['pace', 'consistency', 'racecraft']) {
      if (!d?.ratings || !(k in d.ratings)) r.errors.push(`${rot}: ratings.${k} ausente`);
    }
    if (!d || !('contract' in d)) r.errors.push(`${rot}: contract ausente`);
  });
}

function checkTrackFile(relFile) {
  const r = novo(relFile);
  const t = readJson(relFile, r);
  if (t === null) return;
  const base = path.basename(relFile, '.json');
  if (t.id !== base) r.errors.push(`id deve ser "${base}" (veio ${JSON.stringify(t.id)})`);
  if (typeof t.approximate !== 'boolean') r.errors.push('approximate deve ser booleano');
  const nPts = Array.isArray(t.centerline) ? t.centerline.length : 0;
  if (nPts < 3) r.errors.push('centerline deve ter pelo menos 3 pontos [x,y]');
  else {
    let ptsOk = true;
    for (const [i, p] of t.centerline.entries()) {
      if (!Array.isArray(p) || p.length !== 2 || !isNum(p[0]) || !isNum(p[1])) {
        r.errors.push(`centerline[${i}] deve ser [x, y] numerico`);
        ptsOk = false;
      }
    }
    const a = t.centerline[0];
    const b = t.centerline[nPts - 1];
    if (ptsOk && Array.isArray(a) && Array.isArray(b) && a[0] === b[0] && a[1] === b[1]) {
      r.errors.push('centerline nao pode repetir o primeiro ponto no fim (o circuito e fechado pela spline)');
    }
  }
  const lista = (v) => (Array.isArray(v) ? v : null);
  // width
  const width = lista(t.width);
  if (!width || width.length === 0) r.errors.push('width deve ser lista [[s0,s1,w], ...] nao vazia');
  else {
    width.forEach((w, i) => {
      if (!Array.isArray(w) || w.length !== 3 || !w.every(isNum)) {
        r.errors.push(`width[${i}] deve ser [s0, s1, largura] numerico`);
        return;
      }
      if (!(w[0] < w[1])) r.errors.push(`width[${i}]: s0 deve ser menor que s1`);
      if (w[2] < 12) r.errors.push(`width[${i}]: largura ${w[2]} m < 12 m (minimo do contrato)`);
      else if (w[2] > 15) r.errors.push(`width[${i}]: largura ${w[2]} m > 15 m (faixa do contrato: 12 a 15 m)`);
    });
  }
  // kerbs
  if (!Array.isArray(t.kerbs)) r.errors.push('kerbs deve ser lista (pode ser vazia)');
  else {
    t.kerbs.forEach((k, i) => {
      if (!k || !['inner', 'outer'].includes(k.side)) r.errors.push(`kerbs[${i}].side deve ser "inner" ou "outer"`);
      if (!isNum(k?.from) || !isNum(k?.to) || k.from > k.to) r.errors.push(`kerbs[${i}]: from/to invalidos`);
      if ('width' in (k || {}) && (!isNum(k.width) || k.width <= 0)) r.errors.push(`kerbs[${i}].width deve ser > 0`);
    });
  }
  // runoff
  if (!Array.isArray(t.runoff)) r.errors.push('runoff deve ser lista');
  else {
    t.runoff.forEach((o, i) => {
      if (!o || !['grass', 'gravel'].includes(o.surface)) r.errors.push(`runoff[${i}].surface deve ser "grass" ou "gravel"`);
      if (!isNum(o?.from) || !isNum(o?.to) || o.from > o.to) r.errors.push(`runoff[${i}]: from/to invalidos`);
      if (!isNum(o?.width) || o.width <= 0) r.errors.push(`runoff[${i}].width deve ser > 0`);
    });
  }
  // walls
  if (!Array.isArray(t.walls)) r.errors.push('walls deve ser lista');
  else {
    t.walls.forEach((w, i) => {
      if (!isNum(w?.from) || !isNum(w?.to) || w.from > w.to) r.errors.push(`walls[${i}]: from/to invalidos`);
      if (!isNum(w?.distance) || w.distance < 0) r.errors.push(`walls[${i}].distance deve ser >= 0`);
    });
  }
  // sectors
  if (!Array.isArray(t.sectors) || t.sectors.length !== 2 || !t.sectors.every((s) => Number.isInteger(s) && s > 0)) {
    r.errors.push('sectors deve ser [s1, s2] com dois indices inteiros positivos');
  } else if (!(t.sectors[0] < t.sectors[1])) {
    r.errors.push('sectors devem estar em ordem crescente');
  }
  // startLine
  if (!t.startLine || typeof t.startLine !== 'object') r.errors.push('startLine ausente');
  else {
    if (!Number.isInteger(t.startLine.index) || t.startLine.index < 0) r.errors.push('startLine.index deve ser inteiro >= 0');
    if (!Array.isArray(t.startLine.grid) || t.startLine.grid.length < 2) {
      r.errors.push('startLine.grid deve ter pelo menos 2 posicoes (V1)');
    } else {
      t.startLine.grid.forEach((g, i) => {
        if (!g || !isNum(g.x) || !isNum(g.y) || !isNum(g.heading)) r.errors.push(`startLine.grid[${i}] deve ter x, y, heading numericos`);
      });
    }
  }
  // checkpoints
  if (!Array.isArray(t.checkpoints) || t.checkpoints.length === 0) r.errors.push('checkpoints deve ser lista nao vazia');
  else {
    let anterior = -Infinity;
    t.checkpoints.forEach((c, i) => {
      if (!c || !Number.isInteger(c.index) || c.index < 0 || !isNum(c.x) || !isNum(c.y) || !isNum(c.heading)) {
        r.errors.push(`checkpoints[${i}] deve ter index inteiro >= 0, x, y, heading numericos`);
        return;
      }
      if (c.index <= anterior) r.errors.push(`checkpoints fora de ordem no indice ${i} (index ${c.index} depois de ${anterior})`);
      anterior = c.index;
    });
  }
  // elevation
  if (!Array.isArray(t.elevation) || t.elevation.length === 0 || !t.elevation.every(isNum)) {
    r.errors.push('elevation deve ser lista nao vazia de numeros');
  } else if (t.elevation.length !== 1 && t.elevation.length !== nPts) {
    r.warnings.push(`elevation tem ${t.elevation.length} valores para ${nPts} pontos de centerline (aceito: 1 constante ou 1 por ponto)`);
  }
  // pitLane (opcional em pista de desenvolvimento)
  if ('pitLane' in t) {
    const pl = t.pitLane;
    if (!pl || !Array.isArray(pl.points) || !pl.points.every((p) => Array.isArray(p) && p.length === 2 && p.every(isNum))) {
      r.errors.push('pitLane.points deve ser lista de [x, y]');
    }
    if (!isNum(pl?.width) || pl.width <= 0) r.errors.push('pitLane.width deve ser > 0');
  }
}

function main() {
  if (!fs.existsSync(ROOT)) {
    console.error(`[dados] raiz do projeto nao existe: ${ROOT}`);
    process.exit(1);
  }
  checkManifest();
  const phys = checkPhysics();
  checkTeams(phys?.data?.teams?.statSum);
  checkDrivers();

  const tracksDir = path.join(ROOT, 'data/tracks');
  const tracks = fs.existsSync(tracksDir)
    ? fs.readdirSync(tracksDir).filter((f) => f.toLowerCase().endsWith('.json')).sort()
    : [];
  if (!tracks.length) {
    novo('data/tracks/*.json', 'pendente', 'aguardando T1.4 (pista de teste)');
  } else {
    for (const f of tracks) checkTrackFile(`data/tracks/${f}`);
    if (!tracks.includes('intermares.json')) {
      novo('data/tracks/intermares.json', 'info', 'so e exigido a partir de M2/T2.1; ausente agora');
    }
  }

  const erros = results.filter((r) => r.status === 'erro' || r.errors.length > 0);
  const pendentes = results.filter((r) => r.status === 'pendente');
  const exitCode = erros.length > 0 ? 1 : pendentes.length > 0 ? 2 : 0;

  if (JSON_MODE) {
    console.log(JSON.stringify({ root: ROOT, results, exitCode }, null, 2));
    process.exit(exitCode);
  }

  console.log(`[dados] Validacao dos JSON do Paddock — raiz: ${ROOT}`);
  for (const r of results) {
    const temErro = r.errors.length > 0;
    const tag = temErro ? 'ERRO' : r.status === 'ok' ? 'OK' : r.status.toUpperCase();
    console.log(`\n${tag}  ${r.file}${r.pendencia ? ` — ${r.pendencia}` : ''}`);
    for (const e of r.errors) console.log(`  - ${e}`);
    for (const w of r.warnings) console.log(`  ~ aviso: ${w}`);
  }
  console.log(
    `\nRESULTADO: ${erros.length} arquivo(s) com erro, ${pendentes.length} pendente(s), ` +
      `${results.length - erros.length - pendentes.length} sem erro.` +
      `${results.some((r) => r.status === 'info') ? ' (arquivos informativos nao contam)' : ''}`
  );
  process.exit(exitCode);
}

main();
