#!/usr/bin/env node
// Varredura de identidade do Paddock (criterio A12).
// Procura nomes reais de equipes, marcas, patrocinadores, campeonatos e
// circuitos, nomes provisorios vetados pela decisao D4 e o nome antigo
// "Volante GP" em textos, nomes de arquivo e metadados de PNG.
//
// NAO le documentos (docs/) nem testes; nao e OCR: logotipos/pinturas em
// imagens raster ainda exigem revisao visual humana (ver docs/qa/criterios.md).
//
// Uso (a partir de tests/e2e):
//   node scripts/scan-identity.mjs            varredura padrao das pastas do jogo
//   node scripts/scan-identity.mjs --json     saida JSON
//   node scripts/scan-identity.mjs --roots src,index.html
// Saida: 0 = sem bloqueios (avisos podem existir); 1 = achou bloqueio; 2 = erro.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = process.env.QA_ROOT ? path.resolve(process.env.QA_ROOT) : path.resolve(HERE, '..', '..', '..');

// Raizes padrao: tudo o que pode chegar ao jogo. docs/, tests/ e vendor/ ficam
// de fora (documentos citam nomes reais de proposito; vendor e codigo de terceiro).
const DEFAULT_ROOTS = ['index.html', 'manifest.webmanifest', 'sw.js', 'src', 'data', 'assets', 'design'];
const DESIGN_SKIP_EXT = new Set(['.md']);

// severidade "bloqueado": nome real de equipe/marca/campeonato/circuito ou nome
// vetado por decisao do PM. "revisar": pode ser coincidencia (sobrenome comum,
// nome de curva que tambem e palavra comum); o PM decide.
const RULES = [
  {
    id: 'equipe-real',
    severity: 'bloqueado',
    termos: [
      'ferrari', 'scuderia ferrari', 'mclaren', 'mercedes', 'mercedes benz', 'mercedes amg',
      'red bull', 'red bull racing', 'aston martin', 'alpine', 'williams', 'haas', 'sauber',
      'alfa romeo', 'audi', 'cadillac', 'honda', 'toyota', 'renault', 'bmw', 'porsche',
      'lotus', 'maserati', 'cooper', 'brabham', 'tyrrell', 'benetton', 'brawn gp',
      'force india', 'racing point', 'toro rosso', 'alphatauri', 'minardi', 'jordan',
      'ligier', 'surtees', 'shadow racing', 'hrt', 'hispania racing', 'virgin racing',
      'marussia', 'manor racing', 'caterham', 'super aguri', 'spyker', 'midland',
      'jaguar racing', 'stewart grand prix', 'andretti'
    ]
  },
  {
    id: 'marca-real',
    severity: 'bloqueado',
    termos: [
      'pirelli', 'michelin', 'bridgestone', 'goodyear', 'dunlop', 'firestone', 'hankook',
      'yokohama', 'dhl', 'rolex', 'tudor', 'tag heuer', 'richard mille', 'hublot', 'iwc',
      'aramco', 'saudi aramco', 'petronas', 'etihad', 'emirates', 'flydubai', 'vodafone',
      'santander', 'marlboro', 'philip morris', 'mission winnow', 'monster energy',
      'heineken', 'crypto.com', 'bybit', 'lenovo', 'motorola', 'exxonmobil', 'mobil 1',
      'esso', 'castrol', 'totalenergies', 'repsol', 'ibm', 'salesforce', 'crowdstrike',
      'accenture', 'cognizant', 'infosys', 'american express', 'hilton', 'samsung',
      'coca-cola', 'pepsi', "mcdonald's", 'uber', 'spotify', 'netflix', 'nike', 'adidas',
      'teamviewer', '1password', 'ray-ban', 'oakley', 'alpinestars', 'sparco', 'sabelt',
      'brembo', 'bbs', 'enkei', 'magneti marelli', 'bosch', 'workday', 'duracell',
      'tommy hilfiger', 'armani', 'mastercard', 'tumi', 'globe', 'ford', 'chevrolet',
      'dodge', 'corvette', 'mustang', 'camaro', 'nissan', 'subaru', 'mitsubishi', 'mazda',
      'peugeot', 'citroen', 'opel', 'skoda', 'hyundai', 'kia', 'lexus', 'acura', 'infiniti',
      'volvo', 'polestar', 'tesla', 'rimac', 'pagani', 'koenigsegg', 'bugatti', 'bentley',
      'lamborghini', 'jaguar', 'land rover', 'rolls royce', 'fiat'
    ]
  },
  {
    id: 'campeonato-real',
    severity: 'bloqueado',
    termos: [
      'formula 1', 'formula1', 'formula um', 'formula one', 'f1', 'formula 2', 'formula 3',
      'formula e', 'fia', 'abb fia', 'indycar', 'indy 500', 'nascar', 'motogp', 'moto2',
      'moto3', 'world endurance championship', 'wec', 'imsa', 'wrc', 'world rally championship',
      'dakar', 'rally dakar', 'stock car pro series', 'stock car brasil', 'copa truck',
      'super formula', 'superbike', 'world superbike'
    ]
  },
  {
    id: 'circuito-real',
    severity: 'bloqueado',
    termos: [
      'interlagos', 'autodromo jose carlos pace', 'jose carlos pace', 'autodromo de interlagos',
      'monza', 'autodromo nazionale', 'monaco', 'monte carlo', 'silverstone', 'spa francorchamps',
      'suzuka', 'nurburgring', 'hockenheim', 'imola', 'mugello', 'yas marina',
      'circuit of the americas', 'zandvoort', 'hungaroring', 'sepang', 'marina bay',
      'albert park', 'gilles villeneuve', 'red bull ring', 'losail', 'lusail', 'istambul park',
      'portimao', 'estoril', 'jacarepagua', 'goiania', 'cascavel', 'velocitta', 'velo citta',
      'potenza', 'guapore'
    ]
  },
  {
    id: 'nome-antigo',
    severity: 'bloqueado',
    termos: ['volante gp', 'vgp', 'vgpsave', 'vgp-', 'vgp_']
  },
  {
    id: 'provissorio-d4',
    severity: 'bloqueado',
    termos: ['ariferra', 'mcrenla', 'desmerce', 'bluebull', 'wallaces']
  },
  {
    id: 'piloto-real',
    severity: 'revisar',
    termos: [
      'senna', 'ayrton senna', 'schumacher', 'michael schumacher', 'verstappen', 'max verstappen',
      'hamilton', 'lewis hamilton', 'vettel', 'sebastian vettel', 'alonso', 'fernando alonso',
      'raikkonen', 'kimi raikkonen', 'hakkinen', 'mika hakkinen', 'lauda', 'niki lauda',
      'fangio', 'juan manuel fangio', 'mansell', 'nigel mansell', 'alain prost', 'piquet',
      'nelson piquet', 'fittipaldi', 'emerson fittipaldi', 'barrichello', 'rubens barrichello',
      'felipe massa', 'sainz', 'carlos sainz', 'leclerc', 'charles leclerc', 'norris',
      'lando norris', 'piastri', 'oscar piastri', 'russell', 'george russell', 'antonelli',
      'andrea kimi antonelli', 'bortoleto', 'gabriel bortoleto', 'hulkenberg', 'nico hulkenberg',
      'gasly', 'pierre gasly', 'albon', 'alex albon', 'tsunoda', 'yuki tsunoda', 'lawson',
      'liam lawson', 'hadjar', 'isack hadjar', 'bearman', 'oliver bearman', 'colapinto',
      'franco colapinto', 'bottas', 'valtteri bottas', 'perez', 'sergio perez', 'ricciardo',
      'daniel ricciardo', 'kubica', 'robert kubica', 'rosberg', 'nico rosberg', 'villeneuve',
      'jacques villeneuve', 'mario andretti', 'ascari', 'alberto ascari', 'farina',
      'nino farina', 'john surtees', 'rindt', 'jochen rindt', 'hulme', 'denny hulme',
      'scheckter', 'jody scheckter', 'jim clark', 'graham hill', 'damon hill', 'jackie stewart',
      'stirling moss', 'jenson button', 'coulthard', 'david coulthard', 'webber', 'mark webber',
      'irvine', 'eddie irvine', 'alesi', 'jean alesi', 'berger', 'gerhard berger',
      'patrese', 'riccardo patrese'
    ]
  },
  {
    id: 'trecho-pista-real',
    severity: 'revisar',
    termos: [
      's do senna', 'curva do sol', 'reta oposta', 'descida do lago', 'ferradura',
      'laranjinha', 'pinheirinho', 'bico de pato', 'mergulho', 'juncao', 'subida dos boxes'
    ]
  }
];

const TEXT_EXT = new Set([
  '.html', '.htm', '.js', '.mjs', '.cjs', '.css', '.json', '.webmanifest', '.svg', '.txt',
  '.xml', '.md', '.csv', '.ts', '.map'
]);
const RASTER_EXT = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.ico', '.bmp', '.avif']);
// Design exports may bundle runtime helpers that are not part of the app and
// are never served. Keep source assets in the identity scan, skip archived vendor runtimes.
const SKIP_DIRS = new Set(['.git', 'node_modules', '_runtime']);

function normalize(s) {
  return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function termToRegex(term) {
  const norm = normalize(term);
  const body = norm.split(/\s+/).map(escapeRegex).join('[\\s._-]+');
  const lead = /^[a-z0-9]/.test(norm) ? '(?<![a-z0-9])' : '';
  const trail = /[a-z0-9]$/.test(norm) ? '(?![a-z0-9])' : '';
  return new RegExp(lead + body + trail, 'g');
}

const COMPILED = RULES.map((rule) => ({
  id: rule.id,
  severity: rule.severity,
  patterns: rule.termos.map((term) => ({ term: normalize(term), regex: termToRegex(term) }))
}));

function parseArgs(argv) {
  const opts = { json: false, roots: DEFAULT_ROOTS.slice(), help: false };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--json') opts.json = true;
    else if (a === '--help' || a === '-h') opts.help = true;
    else if (a === '--roots') {
      const v = argv[i + 1];
      if (!v) throw new Error('--roots exige lista separada por virgula');
      opts.roots = v.split(',').map((s) => s.trim()).filter(Boolean);
      i += 1;
    } else throw new Error(`opcao desconhecida: ${a}`);
  }
  return opts;
}

function listFiles(rootRel) {
  const out = [];
  const abs = path.join(ROOT, rootRel);
  if (!fs.existsSync(abs)) return out;
  const st = fs.statSync(abs);
  if (st.isFile()) return [abs];
  if (!st.isDirectory()) return out;
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        if (SKIP_DIRS.has(entry.name)) continue;
        walk(path.join(dir, entry.name));
      } else if (entry.isFile()) {
        out.push(path.join(dir, entry.name));
      }
    }
  };
  walk(abs);
  return out;
}

function rel(abs) {
  return path.relative(ROOT, abs).split(path.sep).join('/');
}

function excerptLine(line) {
  const t = line.replace(/\s+/g, ' ').trim();
  return t.length > 140 ? `${t.slice(0, 137)}...` : t;
}

function scanTextForMatches(text, add, file, lineNo, rawLine) {
  const norm = normalize(text);
  for (const rule of COMPILED) {
    const found = [];
    for (const { term, regex } of rule.patterns) {
      regex.lastIndex = 0;
      if (regex.test(norm)) found.push(term);
    }
    if (!found.length) continue;
    // Se mais de um termo da mesma regra casa na mesma linha (ex.: "vgp" e
    // "vgp-"), reporta so o mais especifico.
    found.sort((a, b) => b.length - a.length);
    add({
      file,
      line: lineNo,
      rule: rule.id,
      severity: rule.severity,
      term: found[0],
      excerpt: rawLine === null ? '' : excerptLine(rawLine)
    });
  }
}

function pngTextChunks(buf) {
  const out = [];
  const SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (buf.length < 8 || !buf.subarray(0, 8).equals(SIG)) return out;
  let off = 8;
  while (off + 8 <= buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.toString('latin1', off + 4, off + 8);
    const dataStart = off + 8;
    const dataEnd = dataStart + len;
    if (dataEnd + 4 > buf.length) break;
    if (type === 'tEXt') {
      const s = buf.toString('latin1', dataStart, dataEnd);
      const zero = s.indexOf('\u0000');
      out.push(zero >= 0 ? s.slice(zero + 1) : s);
    } else if (type === 'iTXt') {
      const s = buf.toString('utf8', dataStart, dataEnd);
      // keyword \0 compFlag compMethod lang \0 translated \0 text
      const parts = s.split('\u0000');
      if (parts.length >= 5) out.push(parts.slice(4).join(' '));
      else out.push(s);
    }
    // zTXt e comprimido: nao decodificamos aqui.
    if (type === 'IEND') break;
    off = dataEnd + 4;
  }
  return out;
}

function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(`[identidade] ${err.message}`);
    process.exit(2);
  }
  if (opts.help) {
    console.log('Uso: node scripts/scan-identity.mjs [--json] [--roots arquivo1,pasta2,...]');
    console.log('Raizes padrao: ' + DEFAULT_ROOTS.join(', '));
    process.exit(0);
  }
  if (!fs.existsSync(ROOT)) {
    console.error(`[identidade] raiz do projeto nao existe: ${ROOT}`);
    process.exit(2);
  }

  const seen = new Set();
  const findings = [];
  const missingRoots = [];
  let textFiles = 0;
  let rasterFiles = 0;
  let scannedFiles = 0;

  const add = (f) => {
    const k = `${f.file}|${f.line}|${f.term}|${f.severity}`;
    if (seen.has(k)) return;
    seen.add(k);
    findings.push(f);
  };

  for (const rootRel of opts.roots) {
    const absRoot = path.join(ROOT, rootRel);
    if (!fs.existsSync(absRoot)) {
      missingRoots.push(rootRel);
      continue;
    }
    for (const abs of listFiles(rootRel)) {
      scannedFiles += 1;
      const r = rel(abs);
      const ext = path.extname(abs).toLowerCase();
      const base = path.basename(abs);
      // 1) nome do arquivo / pastas
      scanTextForMatches(r, add, r, 0, null);
      // 2) conteudo
      if (RASTER_EXT.has(ext)) {
        rasterFiles += 1;
        if (ext === '.png' && scannedFiles <= 100000) {
          try {
            const buf = fs.readFileSync(abs);
            const chunks = pngTextChunks(buf);
            for (const txt of chunks) {
              for (const ln of txt.split(/\r?\n/)) scanTextForMatches(ln, add, r, 0, `[metadado PNG] ${ln}`);
            }
          } catch {
            // imagem ilegivel: o nome ja foi verificado
          }
        }
        continue;
      }
      if (!TEXT_EXT.has(ext)) continue;
      if (rootRel === 'design' && DESIGN_SKIP_EXT.has(ext)) continue;
      let text;
      try {
        const st = fs.statSync(abs);
        if (st.size > 4 * 1024 * 1024) continue; // arquivo gigante: fora do escopo
        text = fs.readFileSync(abs, 'utf8');
      } catch {
        continue;
      }
      if (text.includes('\u0000')) continue; // binario disfarcado de texto
      textFiles += 1;
      const lines = text.split(/\r?\n/);
      for (let i = 0; i < lines.length; i += 1) {
        if (!lines[i]) continue;
        scanTextForMatches(lines[i], add, r, i + 1, lines[i]);
      }
    }
  }

  findings.sort(
    (a, b) =>
      (a.severity === b.severity ? 0 : a.severity === 'bloqueado' ? -1 : 1) ||
      a.file.localeCompare(b.file) ||
      a.line - b.line ||
      a.rule.localeCompare(b.rule) ||
      a.term.localeCompare(b.term)
  );
  const blocked = findings.filter((f) => f.severity === 'bloqueado');
  const review = findings.filter((f) => f.severity === 'revisar');
  const byRule = {};
  for (const f of findings) {
    const k = `${f.severity}:${f.rule}`;
    byRule[k] = (byRule[k] || 0) + 1;
  }
  const exitCode = blocked.length > 0 ? 1 : 0;

  if (opts.json) {
    console.log(
      JSON.stringify(
        {
          root: ROOT,
          scannedFiles,
          textFiles,
          rasterFiles,
          missingRoots,
          blocked,
          review,
          exitCode
        },
        null,
        2
      )
    );
    process.exit(exitCode);
  }

  console.log('[identidade] Varredura A12 do Paddock');
  console.log(`Raiz: ${ROOT}`);
  console.log(`Raizes: ${opts.roots.join(', ')}${missingRoots.length ? ` (ausentes: ${missingRoots.join(', ')})` : ''}`);
  console.log(
    `Arquivos: ${scannedFiles} (${textFiles} de texto, ${rasterFiles} imagens raster; ` +
      `imagens raster: nome e metadados PNG, sem OCR)`
  );
  if (blocked.length) {
    console.log(`\nBLOQUEADOS (${blocked.length}) - nome real/vetado no jogo:`);
    for (const f of blocked) {
      console.log(`  ${f.file}:${f.line} [${f.rule}] "${f.term}"${f.excerpt ? ` - ${f.excerpt}` : ''}`);
    }
  }
  if (review.length) {
    console.log(`\nREVISAR (${review.length}) - possível coincidência, o PM decide:`);
    for (const f of review) {
      console.log(`  ${f.file}:${f.line} [${f.rule}] "${f.term}"${f.excerpt ? ` - ${f.excerpt}` : ''}`);
    }
  }
  const resumo = Object.entries(byRule)
    .map(([k, n]) => `${k}=${n}`)
    .join(', ');
  console.log(
    `\nRESULTADO: ${blocked.length} bloqueado(s), ${review.length} a revisar` +
      `${resumo ? ` (${resumo})` : ''}.`
  );
  console.log(
    blocked.length
      ? 'A12: REPROVADO nesta varredura (corrigir os bloqueados e revisar os avisos).'
      : 'A12: varredura textual sem bloqueios; ainda exige revisão visual das imagens e teste nos aparelhos.'
  );
  process.exit(exitCode);
}

main();
