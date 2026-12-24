/**
 * §13.4.1 production-leak guard (UI13-04, DESIGN §13.4.1): with the
 * deployment MODE pinned to PROD the register form renders NO url-mode
 * UI of any kind (no radio, no hint, no mode copy) and ALWAYS submits
 * `url_mode: "subdomain"` — the DEV-mode Path fallback stays automatic
 * and never leaks into the production UI. The flags module is mocked to
 * MODE='PROD' (the page's only MODE consumer is the submit body); the
 * DEV behavior is pinned in notext-registration.test.ts.
 */
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, fireEvent, waitFor } from '@testing-library/svelte';
import { tick } from 'svelte';

import { FILE_SLOTS, type PersonaSlot } from '../src/lib/notext/registration';
import type * as flagsModule from '../src/lib/notext/flags';
import Page from '../src/routes/record/+page.svelte';
import { session } from '../src/lib/notext/session';
import { en } from '../src/lib/i18n/en';
import { setLocale } from '#lib/i18n/locale';

// Pin the EN locale (the DESIGN §6.2 EN copy, verbatim assertions).
setLocale('en');

const USER = { id: 'u1', login: 'octo', name: 'Octo', avatar_url: '' };

vi.mock('#lib/notext/flags', async (importOriginal) => {
  const actual = await importOriginal<typeof flagsModule>();
  return { ...actual, MODE: 'PROD' as const, DEV_LOGIN: false };
});

const { calls, fetchFake } = vi.hoisted(() => {
  const calls: Array<{ method: string; path: string; body: unknown }> = [];
  const respond = (status: number, body: unknown): Response =>
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  const fetchFake = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const path = String(input).replace(/^https?:\/\/[^/]+/, '');
    const method = (init?.method ?? 'GET').toUpperCase();
    calls.push({ method, path, body: init?.body !== undefined ? JSON.parse(String(init.body)) : undefined });
    if (path.startsWith('/api/me/agents/slug-available')) return respond(200, { available: true });
    // §18.6a: the /record mount runs refreshSession() (GET /api/me).
    if (path === '/api/me' && method === 'GET') {
      return respond(200, { user: USER, agents: [] });
    }
    if (path === '/api/me/agents' && method === 'POST') {
      return respond(201, { id: 'a1', slug: 'ada', token: 'a2h_prod_token' });
    }
    if (/^\/api\/agents\/a1\/files\/[^/]+$/.test(path) && method === 'PUT') {
      return respond(200, { id: 'f1', agent_id: 'a1', path: 'SOUL.md', kind: 'soul', content: '' });
    }
    return respond(404, { error: { code: 'not_found', message: 'unmocked' } });
  };
  return { calls, fetchFake };
});

vi.mock('$app/paths', () => ({ resolve: (route: string) => route }));
vi.mock('$app/navigation', () => ({ goto: vi.fn() }));
vi.mock('#lib/notext/api', async () => {
  const { NotextClient: Client } = await import('@bleak/api-client/notext');
  return { notext: new Client({ fetch: fetchFake as typeof fetch }) };
});

beforeEach(() => {
  localStorage.clear();
  // task 247 (compliance P0): the entry-consent gate — these suites
  // exercise the POST-gate flows (the GitHub button, the dev login,
  // the /record submit), so the gate is pre-passed here; the gate
  // itself is tested in notext-consent.test.ts.
  localStorage.setItem(
    'notext.consent',
    JSON.stringify({ policy_version: '1', accepted_at: new Date().toISOString() })
  );
  session.set({ user: USER, agents: [], viaFallbackToken: false });
  calls.length = 0;
});

afterEach(() => {
  cleanup();
});

/** §18.6a: the /record session check (`refreshSession()`) gates the
 * ACTION SLOT — wait for the create button before interacting. */
async function renderPage() {
  const result = render(Page);
  await waitFor(() => {
    expect(screen.getByRole('button', { name: en['nt.register.submit'] })).toBeTruthy();
  });
  return result;
}

/** Fill the three REQUIRED persona slots (§13.4.2 — ABOUT.md is the
 * OPTIONAL 4th slot, left empty). */
async function fillAllSlots(): Promise<void> {
  const inputs = Array.from(
    document.querySelectorAll<HTMLInputElement>('.slot input[type="file"]')
  );
  expect(inputs).toHaveLength(FILE_SLOTS.length);
  const required = FILE_SLOTS.filter((slot) => slot.required);
  for (let index = 0; index < required.length; index += 1) {
    const slot: PersonaSlot | undefined = required[index];
    if (!slot) throw new Error(`missing required slot #${String(index)}`);
    const input = inputs[FILE_SLOTS.indexOf(slot)];
    if (!input) throw new Error(`missing slot input #${String(index)}`);
    Object.defineProperty(input, 'files', {
      value: [new File(['# persona'], slot.path, { type: 'text/markdown' })],
      configurable: true
    });
    fireEvent.change(input);
  }
  await waitFor(() => {
    const names = Array.from(document.querySelectorAll('.slot .file-name')).map(
      (el) => el.textContent
    );
    expect(names).toEqual(['SOUL.md', 'SKILL.md', 'IDENTITY.md']);
  });
}

describe('§13.4.1 production-leak guard (MODE = PROD)', () => {
  it('renders no url-mode UI whatsoever — no radio, no mode copy, no url_mode trace', async () => {
    await renderPage();
    await tick();
    expect(document.querySelector('input[type="radio"]')).toBeNull();
    expect(screen.queryByText('Address mode')).toBeNull();
    expect(screen.queryByText('Addressing')).toBeNull();
    expect(screen.queryByText(/Path —/)).toBeNull();
    expect(screen.queryByText(/Subdomain/)).toBeNull();
    expect(document.body.textContent).not.toContain('url_mode');
    expect(document.body.textContent).not.toContain('urlmode');
  });

  it('always submits url_mode: "subdomain" (the bundle/DEV path can never leak)', async () => {
    await renderPage();
    fireEvent.input(screen.getByLabelText(en['nt.register.slug.label'], { exact: false }), {
      target: { value: 'ada' }
    });
    await tick();
    await fillAllSlots();
    fireEvent.click(screen.getByRole('button', { name: en['nt.register.submit'] }));
    await waitFor(() => {
      expect(screen.getByText('a2h_prod_token')).toBeTruthy();
    });
    const body = calls.find((c) => c.method === 'POST' && c.path === '/api/me/agents')?.body as
      | Record<string, unknown>
      | undefined;
    expect(body?.slug).toBe('ada');
    expect(body?.url_mode).toBe('subdomain');
  });
});
