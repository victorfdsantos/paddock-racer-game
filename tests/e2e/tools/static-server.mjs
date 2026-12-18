// Servidor estatico local e somente leitura para os testes de QA.
// Uso: node tools/static-server.mjs   (QA_PORT=4173, QA_ROOT=<pasta do projeto>)
// Rotas: /__qa_health responde 200 para o Playwright saber que subiu.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { PROJECT_ROOT } from './project.mjs';

const PORT = Number(process.env.QA_PORT || 4173);
const ROOT = PROJECT_ROOT;
const HOST = '127.0.0.1';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.wasm': 'application/wasm',
  '.map': 'application/json; charset=utf-8'
};

function send(res, status, body, type = 'text/plain; charset=utf-8') {
  res.writeHead(status, {
    'Content-Type': type,
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*'
  });
  res.end(body);
}

const server = http.createServer((req, res) => {
  try {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      return send(res, 405, 'metodo nao permitido');
    }
    const url = new URL(req.url, `http://${HOST}:${PORT}`);
    if (url.pathname === '/__qa_health') return send(res, 200, 'ok');

    let rel;
    try {
      rel = decodeURIComponent(url.pathname);
    } catch {
      return send(res, 400, 'url invalida');
    }
    if (rel.endsWith('/')) rel += 'index.html';

    const file = path.resolve(ROOT, '.' + rel);
    if (file !== ROOT && !file.startsWith(ROOT + path.sep)) {
      return send(res, 403, 'fora da raiz');
    }

    let stat;
    try {
      stat = fs.statSync(file);
    } catch {
      return send(res, 404, `nao encontrado: ${rel}`);
    }
    if (stat.isDirectory()) {
      const idx = path.join(file, 'index.html');
      if (fs.existsSync(idx)) return redirect(res, path.posix.join(url.pathname, 'index.html'));
      return send(res, 404, 'diretorio sem index.html');
    }
    const type = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
    res.writeHead(200, {
      'Content-Type': type,
      'Content-Length': stat.size,
      'Cache-Control': 'no-store'
    });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file).pipe(res);
  } catch (err) {
    return send(res, 500, `erro interno: ${err.message}`);
  }
});

function redirect(res, location) {
  res.writeHead(302, { Location: location });
  res.end();
}

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`[qa] porta ${PORT} ja em uso; reutilizando o servidor existente.`);
    process.exit(0);
  }
  console.error(`[qa] falha no servidor estatico: ${err.message}`);
  process.exit(1);
});

server.listen(PORT, HOST, () => {
  console.log(`[qa] servidor estatico em http://${HOST}:${PORT} (raiz: ${ROOT})`);
});
