/**
 * REPRO (owner report 2026-12-15): after SPA-navigating /harness/agents
 * → /record, /record stays vertically unscrollable until a reload.
 * This test mounts the REAL harness LAYOUT (via the fixture) on a shell
 * route, unmounts it, and asserts the document locks are restored —
 * isolating whether the layout's effect lifecycle leaks.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, waitFor } from '@testing-library/svelte';
import { get } from 'svelte/store';
import { join, sep } from 'node:path';
import { readFileSync } from 'node:fs';

const WEB_ROOT = process.cwd().endsWith(`${sep}apps${sep}web`)
  ? process.cwd()
  : join(process.cwd(), 'apps', 'web');

const { pageMock } = vi.hoisted(() => ({
  pageMock: { url: new URL('http://localhost/harness/agents') }
}));

vi.mock('$app/state', () => ({ page: pageMock }));
vi.mock('$app/navigation', () => ({ goto: vi.fn(), replaceState: vi.fn() }));
vi.mock('$app/paths', () => ({ resolve: (route: string) => route }));

const { fakeHubFetch } = vi.hoisted(() => {
  const hubState = { token: 'a2u_t12345678' };
  const json = (body: unknown, status = 200): Response =>
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  const fakeHubFetch = (async (
    input: RequestInfo | URL,
    init?: RequestInit
  ): Promise<Response> => {
    const url = String(input);
    const method = (init?.method ?? 'GET').toUpperCase();
    if (url === '/api/me' && method === 'GET') {
      if (!hubState.token) return json({ error: { code: 'unauthorized' } }, 401);
      return json({
        user: { id: 'u1', login: 'guest-x', name: 'Guest', kind: 'guest' },
        agents: [{ id: 'a1', slug: 'guest-x', name: 'Guest', status: 'active', public_url: 'u' }],
        usage: null
      });
    }
    if (url === '/api/auth/guest' && method === 'POST') {
      hubState.token = 'a2u_guest1';
      return json({
        token: hubState.token,
        user: { id: 'u1', login: 'guest-x', name: 'Guest', kind: 'guest' },
        agent_token: 'a2h_sandboxtoken1234',
        agent: { id: 'a1', slug: 'guest-x', name: 'Guest' }
      });
    }
    if (url === '/a2a/ada' && method === 'POST') {
      // the A2A ask surface — an empty tasks/list (JSON-RPC result)
      return json({ jsonrpc: '2.0', id: 1, result: { tasks: [], nextCursor: null } });
    }
    if (url === '/api/health') return json({ status: 'ok' });
    return json({ error: { code: 'not_found' } }, 404);
  }) as typeof fetch;
  return { fakeHubFetch };
});

vi.mock('#lib/notext/api', async () => {
  const { NotextClient } = await import('@bleak/api-client/notext');
  return { notext: new NotextClient({ fetch: fakeHubFetch }) };
});

import Fixture from './fixtures/HarnessLayoutFixture.svelte';
import { session } from '../src/lib/notext/session';
import { sessions, sessionsStatus } from '../src/lib/notext/chatState';

function source(rel: string): string {
  return readFileSync(join(WEB_ROOT, rel), 'utf8');
}

beforeEach(() => {
  localStorage.clear();
  session.set(null);
  sessions.set([]);
  sessionsStatus.set('ready');
  document.body.style.overflow = '';
  document.documentElement.style.overflow = '';
  document.documentElement.style.height = '';
  document.body.style.height = '';
});

describe('REPRO: the harness LAYOUT teardown (shell route mount → unmount)', () => {
  it('mount → unmount restores the document scroll locks', async () => {
    const { unmount } = render(Fixture);
    // wait for the boot to finish (ready=true → the driver starts)
    await waitFor(
      () => {
        expect(document.querySelector('[data-testid="layout-child"]')).not.toBeNull();
        expect(get(session)).not.toBeNull();
      },
      { timeout: 3000 }
    );
    await new Promise((r) => setTimeout(r, 30));
    unmount();
    await new Promise((r) => setTimeout(r, 20));
    expect(document.body.style.overflow).toBe('');
    expect(document.documentElement.style.overflow).toBe('');
    expect(document.documentElement.style.height).toBe('');
    expect(document.body.style.height).toBe('');
  });
});

describe('the document-lock invariant (the owner-bug fix, 2026-12-15)', () => {
  it('the driver module owns the clearer: clearDocumentLocks() wipes the exact driver surface', () => {
    const src = source('src/lib/notext/appHeight.ts');
    expect(src).toMatch(/export function clearDocumentLocks\(\)/);
    expect(src).toMatch(/removeProperty\('--app-height'\)/);
    expect(src).toMatch(/removeProperty\('--app-top'\)/);
    expect(src).toMatch(/removeProperty\('--app-kb'\)/);
    expect(src).toMatch(/delete root\.dataset\.keyboardOpen/);
    expect(src).toMatch(/body\.style\.overflow = ''/);
    expect(src).toMatch(/root\.style\.overflow = ''/);
    expect(src).toMatch(/body\.style\.overscrollBehavior = ''/);
    expect(src).toMatch(/body\.style\.transform = ''/);
    expect(src).toMatch(/root\.style\.height = ''/);
    expect(src).toMatch(/body\.style\.height = ''/);
    expect(src).toMatch(/body\.style\.minHeight = ''/);
  });

  it('the root layout enforces the invariant: after a non-harness navigation the locks are cleared; inside /harness/* the driver is never fought', () => {
    const src = source('src/routes/+layout.svelte');
    expect(src).toMatch(/afterNavigate\(\(\{ to \}\) =>/);
    expect(src).toMatch(/if \(to\?\.url\.pathname\.startsWith\('\/harness'\)\) return;/);
    expect(src).toMatch(/clearDocumentLocks\(\)/);
    expect(src).toMatch(/import \{ clearDocumentLocks \} from '#lib\/notext\/appHeight';/);
  });

  it('clearDocumentLocks is a no-op-safe clearer: harness lock strings live ONLY in the driver module', () => {
    const root = source('src/routes/+layout.svelte');
    expect(root).not.toMatch(/--app-height/);
  });
});
