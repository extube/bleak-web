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
 * Listens on 0.0.0.0:PORT (default 3000).
 *
 * API proxy mode: when NOTEXT_NODE_URL is set (docker-compose sets it),
 * /api/* and /a2a/* are reverse-proxied to that upstream — this makes the
 * bare http://<ip>:3000 deployment work end-to-end (no host nginx needed).
 * Without the var (or on a host-nginx deployment) the SPA-only behavior
 * applies and /api routing stays on the host's nginx:
 *   https://<site>          -> http://127.0.0.1:3000  (this container)
 *   https://api.notext.tech -> http://127.0.0.1:8989  (the REST API)
 */

import { createServer } from 'node:http';
import { createReadStream, readFileSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { extname, join, normalize, resolve, sep } from 'node:path';

const ROOT = resolve(process.env.STATIC_ROOT || 'public');
const PORT = Number(process.env.PORT || 3000);

// API upstream (optional): /api/* and /a2a/* are proxied here when set.
const UPSTREAM = (process.env.NOTEXT_NODE_URL || '').replace(/\/+$/, '');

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

// Hop-by-hop headers must not be forwarded in either direction.
const DROP_REQ = new Set([
  'host', 'connection', 'keep-alive', 'transfer-encoding', 'upgrade',
  'proxy-authenticate', 'proxy-authorization', 'te', 'trailer'
]);
const DROP_RES = new Set([
  'connection', 'keep-alive', 'transfer-encoding', 'content-encoding',
  'content-length'
]);

/**
 * Reverse-proxy /api/* and /a2a/* to NOTEXT_NODE_URL (undici fetch).
 * Buffers request and response bodies — API payloads are small, and
 * buffering sidesteps duplex/stream edge cases in a ~30-line proxy.
 */
async function proxyApi(req, res, url) {
  const target = UPSTREAM + url.pathname + url.search;

  const headers = {};
  for (const [k, v] of Object.entries(req.headers)) {
    if (!DROP_REQ.has(k.toLowerCase())) headers[k] = v;
  }
  // Tell the backend who the real client is.
  headers['x-forwarded-for'] = req.socket.remoteAddress || '';
  headers['x-forwarded-proto'] = 'http';

  const init = { method: req.method, headers, redirect: 'manual' };
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const body = Buffer.concat(chunks);
    if (body.length) {
      init.body = body;
      headers['content-length'] = String(body.length);
    }
  }

  try {
    const upstream = await fetch(target, init);
    const resHeaders = {};
    upstream.headers.forEach((v, k) => {
      if (!DROP_RES.has(k.toLowerCase())) resHeaders[k] = v;
    });
    const body = Buffer.from(await upstream.arrayBuffer());
    resHeaders['content-length'] = String(body.length);
    res.writeHead(upstream.status, resHeaders);
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch {
    send(res, 502, { 'Content-Type': 'text/plain; charset=utf-8' },
      'API upstream unreachable');
  }
}

const server = createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    send(res, 400, { 'Content-Type': 'text/plain' }, 'Bad request');
    return;
  }

  // API proxy mode: /api/* and /a2a/* go to the upstream, never to the SPA.
  // (Checked before the static GET/HEAD gate — the API accepts any method.)
  if (UPSTREAM && /^\/(api|a2a)\//.test(pathname)) {
    void proxyApi(req, res, url);
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    send(res, 405, { Allow: 'GET, HEAD', 'Content-Length': 0 }, '');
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
