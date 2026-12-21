/**
 * bleak-web static SPA server — dependency-free Node replacement for the
 * old nginx runtime stage. Serves the adapter-static output (apps/web/build)
 * with the same behavior the nginx config provided:
 *
 *   - /_app/immutable/*  -> Cache-Control: public, max-age=31536000, immutable
 *   - SPA fallback       -> every unknown, extension-less path serves
 *                           index.html (client-side routing, Concept §5)
 *   - gzip               -> text-heavy assets, when the client sends
 *                           Accept-Encoding: gzip
 *
 * Listens on 0.0.0.0:PORT (default 3000). TLS termination and the same-origin
 * /api/* routing stay on the host's nginx:
 *   https://<site>          -> http://127.0.0.1:3000  (this container)
 *   https://api.notext.tech -> http://127.0.0.1:8989  (the REST API)
 */

import { createServer } from 'node:http';
import { createReadStream, readFileSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { extname, join, normalize, resolve, sep } from 'node:path';

const ROOT = resolve(process.env.STATIC_ROOT || 'public');
const PORT = Number(process.env.PORT || 3000);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.map': 'application/json; charset=utf-8'
};

// Text types worth gzipping on the wire (mirrors the old nginx gzip_types).
const GZIP = new Set([
  '.html',
  '.js',
  '.mjs',
  '.css',
  '.json',
  '.webmanifest',
  '.svg',
  '.txt',
  '.xml',
  '.map'
]);

const IMMUTABLE = '/_app/immutable/';

function cacheControl(ext, filePath) {
  if (filePath.includes(IMMUTABLE)) return 'public, max-age=31536000, immutable';
  if (ext === '.html') return 'no-cache'; // SPA shell: routes change per deploy
  return 'public, max-age=3600';
}

/** Send a file. For HEAD: headers only, no body. */
function serveFile(res, filePath, { headOnly, acceptsGzip }) {
  const ext = extname(filePath).toLowerCase();
  const type = MIME[ext] || 'application/octet-stream';
  const headers = {
    'Content-Type': type,
    'Cache-Control': cacheControl(ext, filePath)
  };

  if (headOnly) {
    headers['Content-Length'] = statSync(filePath).size;
    res.writeHead(200, headers);
    res.end();
    return;
  }

  if (acceptsGzip && GZIP.has(ext)) {
    headers['Content-Encoding'] = 'gzip';
    headers['Vary'] = 'Accept-Encoding';
    // gzipSync needs the full buffer; build output files are small enough.
    const body = gzipSync(readFileSync(filePath));
    headers['Content-Length'] = body.length;
    res.writeHead(200, headers);
    res.end(body);
    return;
  }

  headers['Content-Length'] = statSync(filePath).size;
  res.writeHead(200, headers);
  createReadStream(filePath).pipe(res);
}

function send(res, status, headers, body) {
  res.writeHead(status, headers);
  res.end(body);
}

const server = createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    send(res, 405, { Allow: 'GET, HEAD', 'Content-Length': 0 }, '');
    return;
  }

  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    send(res, 400, { 'Content-Type': 'text/plain' }, 'Bad request');
    return;
  }

  // Resolve inside ROOT only (traversal-safe).
  const target = normalize(join(ROOT, pathname));
  if (!target.startsWith(ROOT + sep) && target !== ROOT) {
    send(res, 403, { 'Content-Type': 'text/plain' }, 'Forbidden');
    return;
  }

  const opts = {
    headOnly: req.method === 'HEAD',
    acceptsGzip: (req.headers['accept-encoding'] || '').includes('gzip')
  };

  try {
    let filePath = target;
    if (statSync(filePath).isDirectory()) {
      filePath = join(filePath, 'index.html');
      statSync(filePath);
    }
    serveFile(res, filePath, opts);
    return;
  } catch {
    // fall through to the SPA fallback
  }

  // SPA fallback: any unknown, extension-less path client-side-routes via
  // index.html (adapter-static fallback, Concept §5). Paths WITH an
  // extension that miss are genuine 404s (stale hashed assets).
  if (extname(pathname) === '') {
    try {
      const index = join(ROOT, 'index.html');
      statSync(index);
      serveFile(res, index, opts);
      return;
    } catch {
      /* no index.html — broken build */
    }
  }

  send(res, 404, { 'Content-Type': 'text/plain; charset=utf-8' }, 'Not found');
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`bleak-web SPA serving ${ROOT} on http://0.0.0.0:${PORT}`);
});
