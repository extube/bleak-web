/**
 * In-repo mock transport for the §9 (session-scoped) methods ONLY — a
 * dev/offline fallback behind `PUBLIC_API_MOCKS=1` (Concept §7; default 0 —
 * all §9 methods are DELIVERED on notext-node 2026-12-02, §12.n). The
 * agent-token surface and the A2A surface are NEVER mocked — they are real
 * today; against mocks the harness only pretends the management methods.
 *
 * It is a `fetch`-shaped function (`MockFetch`), passed to `NotextClient`
 * as `fetch` by the web layer (`apps/web/src/lib/notext/api.ts`). State is
 * in-memory per factory call; GitHub OAuth itself cannot be mocked this way
 * — the mock session endpoint below fabricates the login result instead.
 *
 * Token discipline: no token material is logged; the mock minted tokens are
 * fake (`a2u_mock…` / `a2h_mock…`) and never represent real credentials.
 */
import type { RegisterRequest, SessionResponse } from './types.js';

interface MockAgent {
  id: string;
  slug: string;
  name: string;
  description: string;
  status: 'active' | 'suspended';
  url_mode: 'path' | 'subdomain';
  created_at: string;
  tokenHash: string;
}

/** Deterministic fake digest (NOT crypto — mock only). */
function fakeHash(input: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < input.length; i += 1) {
    h1 = (h1 ^ input.charCodeAt(i)) * 0x01000193;
    h2 = (h2 + input.charCodeAt(i) * (i + 1)) >>> 0;
  }
  const h1hex = (h1 >>> 0).toString(16).padStart(8, '0');
  const h2hex = h2.toString(16).padStart(8, '0');
  return `${h1hex}${h2hex}${input.length.toString(16).padStart(8, '0')}`;
}

export interface MockNotextState {
  sessionToken: string | null;
  user: { id: string; login: string; name: string; avatar_url: string };
  agents: MockAgent[];
}

/**
 * Deterministic avatar placeholder for the mock GitHub identity (§12.p —
 * the mock authorize screen previews it, the mock transport sets it as
 * `avatar_url`): an inline SVG data URI keyed by the login — same login →
 * same avatar (no randomness, tests stay deterministic). Pure function,
 * no randomness.
 */
export function mockAvatarUrl(login: string): string {
  const hue = parseInt(fakeHash(login).slice(0, 8), 16) % 360;
  const initial = ((login.trim()[0] ?? '?') || '?').toUpperCase();
  const escaped = initial
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64">` +
    `<rect width="64" height="64" fill="hsl(${hue} 45% 42%)"/>` +
    `<text x="32" y="41" font-family="sans-serif" font-size="28" ` +
    `fill="white" text-anchor="middle">${escaped}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/** The mock display name derived from the login (deterministic). */
function mockName(login: string): string {
  const trimmed = login.trim();
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

/**
 * Mock login shortcut for `PUBLIC_API_MOCKS=1` — fabricates the session the
 * real OAuth redirect would create (a fetch-mock cannot serve the browser
 * navigation to GitHub). `login` is the GitHub login entered on the mock
 * authorize screen (§12.p; default `mockuser`): the mock transport
 * synthesizes the user from it (deterministic id/name/avatar). Returns
 * `{token, user}` like the real callback.
 */
export function mockGithubLogin(
  fetchImpl: typeof fetch,
  login?: string
): Promise<SessionResponse> {
  return fetchImpl('/api/me/agents/fake-github-login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ login: login?.trim() ? login.trim() : 'mockuser' })
  }).then((r) => r.json() as Promise<SessionResponse>);
}

export function createMockNotextFetch(): typeof fetch {
  const state: MockNotextState = {
    sessionToken: null,
    user: { id: 'mock-user-1', login: 'mockuser', name: 'Mock User', avatar_url: '' },
    agents: []
  };

  const json = (body: unknown, status = 200): Response =>
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' }
    });
  const noContent = (): Response => new Response(null, { status: 204 });
  const apiErr = (status: number, code: string, message: string): Response =>
    json({ error: { code, message } }, status);

  return (async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = String(input);
    const method = (init?.method ?? 'GET').toUpperCase();
    const path = url.replace(/^https?:\/\/[^/]+/, '');

    // --- session surface (§9 methods) -----------------------------------------
    if (path === '/api/me/agents/fake-github-login' && method === 'POST') {
      // Mock-only login shortcut (the real flow is the OAuth redirect, which
      // a fetch-mock cannot serve). Fabricates the session for the GitHub
      // login the mock authorize screen entered (§12.p — default `mockuser`):
      // the user is synthesized deterministically from the login (id, name,
      // avatar), so `GET /api/me` honors the SAME mock data afterwards.
      let login = 'mockuser';
      try {
        const body = JSON.parse(String(init?.body ?? '{}')) as { login?: string };
        if (typeof body.login === 'string' && body.login.trim() !== '') {
          login = body.login.trim();
        }
      } catch {
        /* unparsable body → the default mock user */
      }
      state.user = {
        id: `mock-${fakeHash(login)}`,
        login,
        name: mockName(login),
        avatar_url: mockAvatarUrl(login)
      };
      state.sessionToken = `a2u_mock${fakeHash(String(Date.now()))}`;
      return json({ token: state.sessionToken, user: state.user });
    }
    if (path === '/api/auth/logout' && method === 'POST') {
      if (!state.sessionToken) return apiErr(401, 'unauthorized', 'login required');
      state.sessionToken = null;
      return noContent();
    }
    if (path === '/api/me' && method === 'GET') {
      if (!state.sessionToken) return apiErr(401, 'unauthorized', 'login required');
      return json({
        user: state.user,
        agents: state.agents.map((a) => ({
          id: a.id,
          slug: a.slug,
          name: a.name,
          description: a.description,
          status: a.status,
          public_url: `https://a2a.notext.me/${a.slug}`,
          created_at: a.created_at
        }))
      });
    }
    if (path === '/api/me/agents' && method === 'GET') {
      if (!state.sessionToken) return apiErr(401, 'unauthorized', 'login required');
      return json({
        agents: state.agents.map((a) => ({
          id: a.id,
          slug: a.slug,
          name: a.name,
          description: a.description,
          status: a.status,
          public_url: `https://a2a.notext.me/${a.slug}`,
          created_at: a.created_at
        }))
      });
    }
    if (path === '/api/me/agents' && method === 'POST') {
      if (!state.sessionToken) return apiErr(401, 'unauthorized', 'login required');
      if (state.agents.length > 0) {
        return apiErr(409, 'agent_limit', 'each person owns one agent');
      }
      const body = JSON.parse(String(init?.body ?? '{}')) as RegisterRequest;
      if (!/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/.test(body.slug)) {
        return apiErr(400, 'invalid_slug', 'invalid slug');
      }
      if (state.agents.some((a) => a.slug === body.slug)) {
        return apiErr(409, 'conflict', `slug already taken: ${body.slug}`);
      }
      const token = `a2h_mock${fakeHash(body.slug)}`;
      const agent: MockAgent = {
        id: `mock-${body.slug}`,
        slug: body.slug,
        name: body.name ?? body.slug,
        description: body.description ?? '',
        status: 'active',
        url_mode: body.url_mode ?? 'path',
        created_at: new Date().toISOString(),
        tokenHash: fakeHash(token)
      };
      state.agents.push(agent);
      return json({ id: agent.id, slug: agent.slug, token }, 201);
    }
    const slugCheck = path.match(/^\/api\/me\/agents\/slug-available\?slug=([^&]+)$/);
    if (slugCheck && method === 'GET') {
      if (!state.sessionToken) return apiErr(401, 'unauthorized', 'login required');
      const slug = decodeURIComponent(slugCheck[1] ?? '');
      return json({ available: !state.agents.some((a) => a.slug === slug) });
    }
    const renew = path.match(/^\/api\/me\/agents\/([^/]+)\/token\/renew$/);
    if (renew && method === 'POST') {
      if (!state.sessionToken) return apiErr(401, 'unauthorized', 'login required');
      const agent = state.agents.find((a) => a.id === renew[1]);
      if (!agent) return apiErr(404, 'not_found', 'no such agent');
      const token = `a2h_mock${fakeHash(agent.slug + ':renewed')}`;
      agent.tokenHash = fakeHash(token);
      return json({ token });
    }
    const invalidate = path.match(/^\/api\/me\/agents\/([^/]+)\/token$/);
    if (invalidate && method === 'DELETE') {
      if (!state.sessionToken) return apiErr(401, 'unauthorized', 'login required');
      const agent = state.agents.find((a) => a.id === invalidate[1]);
      if (!agent) return apiErr(404, 'not_found', 'no such agent');
      agent.tokenHash = 'invalidated';
      return noContent();
    }
    const del = path.match(/^\/api\/me\/agents\/([^/]+)$/);
    if (del && method === 'DELETE') {
      if (!state.sessionToken) return apiErr(401, 'unauthorized', 'login required');
      const before = state.agents.length;
      state.agents = state.agents.filter((a) => a.id !== del[1]);
      if (state.agents.length === before) return apiErr(404, 'not_found', 'no such agent');
      return noContent();
    }
    if (path === '/api/stats' && method === 'GET') {
      return json({ agents: state.agents.length, conversations: 0, tasks: 0 });
    }
    if (path === '/api/stats/interactions' && method === 'GET') {
      return json({
        edges: [],
        nodes: state.agents.map((a) => ({ slug: a.slug, name: a.name }))
      });
    }

    // Everything else is NOT mocked (agent surface, A2A, health…) — pass
    // through to a failing response so callers see an honest error.
    return apiErr(501, 'not_mocked', `no mock for ${method} ${path}`);
  }) as typeof fetch;
}
