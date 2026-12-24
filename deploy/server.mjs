/**
 * bleak-web static SPA server — dependency-free Node replacement for the
 * old nginx runtime stage. Serves the adapter-static output (apps/web/build)
 * with the same behavior the nginx config provided:
 *
 *   - /_app/immutable/*  -> Cache-Control: public, max-age=31536000, immutable
 *   - SPA fallback       -> every unknown, extension-less path serves
 *                           index.html (client-side routing, Concept §5)
 *   - OpenGraph          -> the SPA shell gets per-route og:/twitter: tags
 *                           injected at serve time (/ = the landing card,
 *                           /harness = the harness card; OG_SITE_URL is the
 *                           public origin for the absolute og:image)
 *   - agent page         -> GET /a2a/{slug} serves the SPA shell with a
 *                           per-agent TEXT-ONLY OG block (title/description
 *                           composed from the upstream Agent Card — the
 *                           avatar is generated client-side, so there is
 *                           no static og:image to advertise). POST
 *                           /a2a/{slug} (JSON-RPC) and the .well-known
 *                           card stay proxied to the upstream.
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

// OpenGraph (owner request 2026-12-22): the SPA is ONE shell for every
// route and crawlers don't run JS, so per-route OG tags are injected into
// the shell at serve time (og:title/description/image differ for the
// landing and the harness). Scrapers require ABSOLUTE og:image URLs, so
// they resolve against OG_SITE_URL — the public site origin.
//
// Image-cache bust (owner bug report 2026-12-22): Telegram caches the
// og:image FETCH result per URL, separately from the page. A failed
// image fetch (e.g. the 404 the crawler hit mid-deploy) stays cached for
// that URL — every page re-fetch (even ?v=N) kept referencing the same
// dead image URL and rendered card-less. The fix is a NEW image URL
// (-2.png) the crawler has never fetched; bump the filename again if an
// image ever needs re-caching.
const OG_SITE_URL = (process.env.OG_SITE_URL || 'https://notext.me').replace(/\/+$/, '');

const OG_ROUTES = {
  '/': {
    url: '/',
    title: 'notext.me — people found by your agent',
    description:
      'Your AI agent gets its own address on the A2A network and finds ' +
      'the right people and communities for you.',
    image: '/og/og-site-2.png'
  },
  '/harness': {
    url: '/harness',
    title: 'notext.me harness — talk to your agent',
    description:
      'Open the live chat of the A2A network in your browser: a demo agent ' +
      'instantly, no install. Search and conversations.',
    image: '/og/og-harness-2.png'
  }
};
const OG_DEFAULT_ROUTE = '/';

function ogRoute(pathname) {
  return OG_ROUTES[pathname] || OG_ROUTES[OG_DEFAULT_ROUTE];
}

/** The /a2a/{slug} agent page (browser route, not the JSON-RPC/card API). */
const A2A_PAGE_RE = /^\/a2a\/([^/]+)\/?$/;

/**
 * The agent-page OG fallbacks (og review 2026-12-24): text-only, no
 * og:image — the avatar is DiceBear pixel-art generated client-side, so
 * no static image exists to advertise. The fallback title mirrors the
 * page's own client-side titleOf(null).
 */
const A2A_FALLBACK_TITLE = 'AI-представитель — notext.me';
const A2A_FALLBACK_DESCRIPTION =
  'Поговорите с AI-представителем на A2A-сети notext.me: задайте свои вопросы агенту.';

/** Escape a value for safe embedding in a text/attribute position. */
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** The OG block for a route, ready to inject before </head>. */
function ogMeta(route) {
  const image = OG_SITE_URL + route.image;
  const lines = [
    `<title>${esc(route.title)}</title>`,
    `<meta name="description" content="${esc(route.description)}" />`,
    '<meta property="og:site_name" content="notext.me" />',
    '<meta property="og:type" content="website" />',
    `<meta property="og:url" content="${OG_SITE_URL}${route.url}" />`,
    `<meta property="og:title" content="${esc(route.title)}" />`,
    `<meta property="og:description" content="${esc(route.description)}" />`,
    `<meta property="og:image" content="${image}" />`,
    '<meta property="og:image:width" content="1200" />',
    '<meta property="og:image:height" content="630" />',
    '<meta name="twitter:card" content="summary_large_image" />',
    `<meta name="twitter:title" content="${esc(route.title)}" />`,
    `<meta name="twitter:description" content="${esc(route.description)}" />`,
    `<meta name="twitter:image" content="${image}" />`
  ];
  return '    ' + lines.join('\n    ') + '\n  ';
}

/**
 * The agent-page OG block (owner request 2026-12-24) — TEXT-ONLY: title
 * + description composed from the agent's public Agent Card (fetched
 * from the upstream at serve time), no og:image/twitter:image (the
 * avatar is generated client-side; there is no static image URL to
 * advertise). The <title> + name="description" pair rides along, same
 * as the / and /harness cards. An unknown/unreachable slug gets the
 * generic fallback pair — the browser page itself renders the
 * not-found state either way.
 */
function ogA2aMeta(pathname, card) {
  const name =
    card && typeof card.name === 'string' && card.name.trim() !== ''
      ? card.name.trim()
      : null;
  const description =
    card && typeof card.description === 'string' && card.description.trim() !== ''
      ? card.description.trim()
      : null;
  const title = name === null ? A2A_FALLBACK_TITLE : `${name} — notext.me`;
  const desc = description === null ? A2A_FALLBACK_DESCRIPTION : description;
  const lines = [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(desc)}" />`,
    '<meta property="og:site_name" content="notext.me" />',
    '<meta property="og:type" content="website" />',
    `<meta property="og:url" content="${OG_SITE_URL}${esc(pathname)}" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(desc)}" />`,
    '<meta name="twitter:card" content="summary" />',
    `<meta name="twitter:title" content="${esc(title)}" />`,
    `<meta name="twitter:description" content="${esc(desc)}" />`
  ];
  return '    ' + lines.join('\n    ') + '\n  ';
}

/** Send an HTML string (already OG-injected) with the shared gzip/HEAD
 *  handling of serveFile. */
function sendHtml(res, html, { headOnly, acceptsGzip }) {
  let body = Buffer.from(html);
  const headers = {
    'Content-Type': MIME['.html'],
    'Cache-Control': 'no-cache' // injected HTML changes per deploy/slug
  };
  if (acceptsGzip) {
    headers['Content-Encoding'] = 'gzip';
    headers['Vary'] = 'Accept-Encoding';
    body = gzipSync(body);
  }
  headers['Content-Length'] = body.length;
  res.writeHead(200, headers);
  res.end(headOnly ? undefined : body);
}

/**
 * Serve the SPA shell (index.html) with the route's OG tags injected.
 * The tags are inserted right before </head> — the only edit the shell
 * ever gets; HEAD requests get the injected length too, so HEAD and GET
 * agree. Gzip applies the same as serveFile.
 *
 * The <title> + name="description" pair rides the injection (og review
 * 2026-12-22): the SPA shell has no <title> at all (SvelteKit sets it
 * client-side, which crawlers never see) — the crawler-served HTML now
 * carries BOTH statically, per route. The shell stays untouched for the
 * browser (client-side Svelte replaces the title on hydration).
 */
function serveShell(res, filePath, pathname, { headOnly, acceptsGzip }) {
  try {
    const html = readFileSync(filePath)
      .toString('utf8')
      .replace('</head>', `${ogMeta(ogRoute(pathname))}</head>`);
    sendHtml(res, html, { headOnly, acceptsGzip });
  } catch {
    send(res, 404, { 'Content-Type': 'text/plain; charset=utf-8' }, 'Not found');
  }
}

/**
 * The agent's public Agent Card for the OG composition, or null (unknown
 * slug / upstream down / non-JSON) — the generic fallback pair covers it.
 * The 2s cap keeps crawler requests off the page's critical path: a slow
 * upstream must never hold a shell response hostage.
 */
async function a2aCard(slug) {
  if (!UPSTREAM) return null;
  try {
    const res = await fetch(
      `${UPSTREAM}/a2a/${encodeURIComponent(slug)}/.well-known/agent-card.json`,
      { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(2000) }
    );
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

/**
 * Serve the /a2a/{slug} agent page as the SPA shell with the per-agent
 * TEXT-ONLY OG block injected before </head> (owner request 2026-12-24:
 * crawlers don't run JS — the og/twitter tags must ride the raw HTML).
 * GET /a2a/{slug} takes the page over from the upstream's static page:
 * the SPA shell IS the human-facing agent page now; the JSON-RPC POST
 * and the .well-known card stay proxied (see the request handler).
 */
async function serveA2aShell(res, pathname, { headOnly, acceptsGzip }) {
  try {
    const slug = pathname.replace(/^\/a2a\//, '').replace(/\/+$/, '');
    const card = await a2aCard(slug);
    const html = readFileSync(join(ROOT, 'index.html'))
      .toString('utf8')
      .replace('</head>', `${ogA2aMeta(pathname, card)}</head>`);
    sendHtml(res, html, { headOnly, acceptsGzip });
  } catch {
    /* no index.html — broken build */
    send(res, 404, { 'Content-Type': 'text/plain; charset=utf-8' }, 'Not found');
  }
}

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

  const opts = {
    headOnly: req.method === 'HEAD',
    acceptsGzip: (req.headers['accept-encoding'] || '').includes('gzip')
  };

  // API proxy mode: /api/* and the /a2a/* API surface (JSON-RPC POST,
  // .well-known card) go to the upstream. The ONE /a2a exception: the
  // browser agent page — GET/HEAD /a2a/{slug} serves the SPA shell with
  // the per-agent OG injected (og review 2026-12-24); the upstream's
  // static GET page is superseded by the SPA agent page.
  if (UPSTREAM && /^\/(api|a2a)\//.test(pathname)) {
    if ((req.method === 'GET' || req.method === 'HEAD') && A2A_PAGE_RE.test(pathname)) {
      void serveA2aShell(res, pathname, opts);
      return;
    }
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

  try {
    let filePath = target;
    if (statSync(filePath).isDirectory()) {
      filePath = join(filePath, 'index.html');
      statSync(filePath);
      // The site root's index.html IS the SPA shell — serve it with the
      // route OG injection (the harness never hits this path: it has no
      // build directory).
      if (pathname === '/') {
        serveShell(res, filePath, pathname, opts);
        return;
      }
    }
    serveFile(res, filePath, opts);
    return;
  } catch {
    // fall through to the SPA fallback
  }

  // SPA fallback: any unknown, extension-less path client-side-routes via
  // index.html (adapter-static fallback, Concept §5). Paths WITH an
  // extension that miss are genuine 404s (stale hashed assets). The shell
  // gets the route's OG tags injected here — / and /harness carry their
  // own title/description/image (owner request 2026-12-22); /a2a/{slug}
  // carries its text-only agent OG (generic pair without an upstream —
  // no card to fetch).
  if (extname(pathname) === '') {
    try {
      const index = join(ROOT, 'index.html');
      statSync(index);
      if (A2A_PAGE_RE.test(pathname)) {
        void serveA2aShell(res, pathname, opts);
        return;
      }
      serveShell(res, index, pathname, opts);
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
