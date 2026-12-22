/**
 * /record routing tests (DESIGN §18.6, Concept §17.6): the register page
 * implementation MOVED to the top-level /record route — OUTSIDE the harness
 * shell, accessible WITHOUT a session. Pinned here: (a) the unauthenticated
 * view — the full agent form PLUS the extracted GithubSignInButton in the
 * ACTION SLOT (no create button), the button navigating to
 * /login?next=%2Frecord (the safeNext-widened return target); (b) the
 * authenticated view — the create-agent submit button (no GitHub button);
 * (c) while the session check is in flight the slot is EMPTY (reserved row);
 * (d) the registerDraft lifecycle — saved on every form change, restored
 * before first render, cleared ONLY on successful agent creation (plus the
 * custody module's unit behavior: malformed payloads ignored, best-effort
 * writes); (e) the /harness/register 307 redirect stub; (f) the extraction
 * is real — /login and /record both consume the same component.
 * The transport is a controllable fake — no real network.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, fireEvent, waitFor } from '@testing-library/svelte';
import { tick } from 'svelte';
import { existsSync, readFileSync } from 'node:fs';
import { join, sep } from 'node:path';

import Page from '../src/routes/record/+page.svelte';
import GithubSignInButton from '../src/lib/components/notext/login/GithubSignInButton.svelte';
import {
  REGISTER_DRAFT_KEY,
  clearRegisterDraft,
  readRegisterDraft,
  saveRegisterDraft
} from '../src/lib/notext/registerDraft';
import { session } from '../src/lib/notext/session';
import { en } from '../src/lib/i18n/en';
import { setLocale } from '#lib/i18n/locale';

// TZ §8.7 sweep: the RU dictionary is fully translated — the EN copy is
// asserted verbatim (RU parity lives in i18n.test.ts).
setLocale('en');

const WEB_ROOT = process.cwd().endsWith(`${sep}apps${sep}web`)
  ? process.cwd()
  : join(process.cwd(), 'apps', 'web');
function source(relativePath: string): string {
  return readFileSync(join(WEB_ROOT, relativePath), 'utf8');
}

const USER = { id: 'u1', login: 'octo', name: 'Octo', avatar_url: '' };

const { state, calls, fetchFake, gotoMock } = vi.hoisted(() => {
  const state = {
    meStatus: 200,
    meAgents: [] as Array<{ id: string; slug: string }>,
    registerStatus: 201,
    slugAvailable: true
  };
  const calls: Array<{ method: string; path: string; body: unknown }> = [];
  const respond = (status: number, body: unknown): Response =>
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  const fetchFake = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const path = String(input).replace(/^https?:\/\/[^/]+/, '');
    const method = (init?.method ?? 'GET').toUpperCase();
    calls.push({ method, path, body: init?.body !== undefined ? JSON.parse(String(init.body)) : undefined });
    if (path === '/api/me' && method === 'GET') {
      if (state.meStatus !== 200) {
        return respond(state.meStatus, { error: { code: 'unauthorized', message: 'no' } });
      }
      return respond(200, { user: { id: 'u1', login: 'octo', name: 'Octo', avatar_url: '' }, agents: state.meAgents });
    }
    if (path.startsWith('/api/me/agents/slug-available')) {
      return respond(200, { available: state.slugAvailable });
    }
    if (path === '/api/me/agents' && method === 'POST') {
      return respond(state.registerStatus, { id: 'a1', slug: 'ada', token: 'a2h_fresh_token_123' });
    }
    if (/^\/api\/agents\/a1\/files\/[^/]+$/.test(path) && method === 'PUT') {
      return respond(200, { id: 'f1', agent_id: 'a1', path: 'SOUL.md', kind: 'soul', content: '' });
    }
    return respond(404, { error: { code: 'not_found', message: 'unmocked' } });
  };
  const gotoMock = vi.fn();
  return { state, calls, fetchFake, gotoMock };
});

vi.mock('$app/paths', () => ({ resolve: (route: string) => route }));
vi.mock('$app/navigation', () => ({ goto: gotoMock }));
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
  session.set(null);
  calls.length = 0;
  // Unauthenticated by default: GET /api/me → 401 (the session store stays
  // null — refreshSession is the source of truth, the /login pattern).
  state.meStatus = 401;
  state.meAgents = [];
  state.registerStatus = 201;
  state.slugAvailable = true;
  gotoMock.mockClear();
});

afterEach(() => {
  cleanup();
});

/** The GitHub sign-in affordance (the extracted component's button). */
function githubButton(): HTMLButtonElement {
  return screen.getByRole('button', { name: 'Sign in with GitHub' }) as HTMLButtonElement;
}

describe('§18.6a — /record is accessible WITHOUT a session', () => {
  it('unauthenticated: the full agent form renders (slug/name/bio/three slots) PLUS the GithubSignInButton in the ACTION SLOT — no create button', async () => {
    render(Page);
    await waitFor(() => expect(githubButton()).toBeTruthy());
    // the form is fully present
    expect(screen.getByLabelText(en['nt.register.slug.label'], { exact: false })).toBeTruthy();
    expect(screen.getByLabelText(en['nt.register.name.label'], { exact: false })).toBeTruthy();
    expect(screen.getByLabelText(en['nt.register.description.label'])).toBeTruthy();
    expect(document.querySelectorAll('.slot input[type="file"]')).toHaveLength(3);
    // and the create-agent button is REPLACED in the same slot
    expect(screen.queryByRole('button', { name: en['nt.register.submit'] })).toBeNull();
  });

  it('the GitHub button repeats the /login design: GitHub-blue (var(--accent-blue)), the 16px inline mark SVG, the nt.login.button label', async () => {
    render(Page);
    await waitFor(() => expect(githubButton()).toBeTruthy());
    expect(document.querySelector('button svg.mark')).not.toBeNull();
    const component = source('src/lib/components/notext/login/GithubSignInButton.svelte');
    expect(component).toMatch(/\.github\s*\{[^}]*background:\s*var\(--accent-blue\)/);
    // the .github rule itself carries no green token and no raw hex
    const githubRule = component.match(/\.github\s*\{[^}]*\}/)?.[0] ?? '';
    expect(githubRule).not.toMatch(/green|--success/);
    expect(githubRule).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(component).toContain('width="16"');
    expect(component).toContain('height="16"');
    expect(en['nt.login.button']).toBe('Sign in with GitHub');
  });

  it('the sign-in round-trip: clicking navigates (a plain client navigation) to /login?next=%2Frecord', async () => {
    render(Page);
    await waitFor(() => expect(githubButton()).toBeTruthy());
    fireEvent.click(githubButton());
    await tick();
    expect(gotoMock).toHaveBeenCalledWith('/login?next=%2Frecord');
  });

  it('while the session check is in flight the ACTION SLOT is EMPTY — no wrong-button flash for either audience', async () => {
    render(Page);
    // the form renders fully immediately, but NEITHER action button exists
    expect(screen.getByLabelText(en['nt.register.slug.label'], { exact: false })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Sign in with GitHub' })).toBeNull();
    expect(screen.queryByRole('button', { name: en['nt.register.submit'] })).toBeNull();
    // …and the unauthenticated view settles once refreshSession() resolves
    await waitFor(() => expect(githubButton()).toBeTruthy());
  });

  it('no drawer/harness-shell chrome: the page is a standalone top-level route (no .page inside routes/harness)', () => {
    // the implementation lives OUTSIDE the harness tree
    expect(existsSync(join(WEB_ROOT, 'src/routes/record/+page.svelte'))).toBe(true);
    // the old page file is gone (moved, not copied)
    expect(existsSync(join(WEB_ROOT, 'src/routes/harness/register/+page.svelte'))).toBe(false);
  });
});

describe('the guest entry speaks (owner bug report 2026-12-22 — no silent no-op)', () => {
  it('pressing the guest button with an EMPTY slug shows the invalid-slug card and sends NO /api/auth/guest call', async () => {
    render(Page);
    await waitFor(() =>
      expect(screen.getByRole('button', { name: en['nt.guest.button'] })).toBeTruthy()
    );
    fireEvent.click(screen.getByRole('button', { name: en['nt.guest.button'] }) as HTMLButtonElement);
    await waitFor(() => {
      expect(screen.getByText(en['nt.errors.invalid_slug'])).toBeTruthy();
    });
    // nothing was created: the click never reached the network
    expect(calls.some((c) => c.path === '/api/auth/guest')).toBe(false);
    // the failure is announced (role=alert — the ErrorCard)
    expect(screen.getByRole('alert')).toBeTruthy();
  });

  it('a shape-INVALID slug keeps the SlugField inline shape-error, gains NO duplicate card, sends NO call', async () => {
    render(Page);
    await waitFor(() =>
      expect(screen.getByRole('button', { name: en['nt.guest.button'] })).toBeTruthy()
    );
    fireEvent.input(screen.getByLabelText(en['nt.register.slug.label'], { exact: false }), {
      target: { value: 'Ada the Agent!' }
    });
    await waitFor(() => {
      // the SlugField's own inline error is the speaker for this case
      expect(document.querySelector('p.shape-error')).not.toBeNull();
    });
    fireEvent.click(screen.getByRole('button', { name: en['nt.guest.button'] }) as HTMLButtonElement);
    await tick();
    // exactly ONE copy of the message — the inline one; no ErrorCard dupe
    expect(screen.getAllByText(en['nt.errors.invalid_slug'])).toHaveLength(1);
    expect(calls.some((c) => c.path === '/api/auth/guest')).toBe(false);
    expect(gotoMock).not.toHaveBeenCalled();
  });

  it('a VALID slug with unfilled file slots shows the required-files alert (the guest button still speaks), no call', async () => {
    render(Page);
    await waitFor(() =>
      expect(screen.getByRole('button', { name: en['nt.guest.button'] })).toBeTruthy()
    );
    fireEvent.input(screen.getByLabelText(en['nt.register.slug.label'], { exact: false }), {
      target: { value: 'ada' }
    });
    fireEvent.click(screen.getByRole('button', { name: en['nt.guest.button'] }) as HTMLButtonElement);
    await waitFor(() => {
      expect(screen.getByText(en['nt.register.files.required'])).toBeTruthy();
    });
    expect(calls.some((c) => c.path === '/api/auth/guest')).toBe(false);
  });
});

describe('§18.6a — the authenticated view', () => {
  it('a session → the create-agent submit button renders (green) and the GitHub button does not', async () => {
    state.meStatus = 200; // the session check resolves authenticated
    session.set({ user: USER, agents: [], viaFallbackToken: false });
    render(Page);
    await waitFor(() => {
      expect(screen.getByRole('button', { name: en['nt.register.submit'] })).toBeTruthy();
    });
    expect(screen.queryByRole('button', { name: 'Sign in with GitHub' })).toBeNull();
    const page = source('src/routes/record/+page.svelte');
    expect(page).toMatch(/\.submit\s*\{[^}]*background:\s*var\(--accent-green\)/);
  });

  it('an agent already owned → the agent_limit note renders above the form (as today)', async () => {
    state.meStatus = 200; // the session check resolves with the owned agent
    state.meAgents = [{ id: 'a1', slug: 'ada' }]; // refreshSession's /api/me answer
    session.set({ user: USER, agents: [{ id: 'a1', slug: 'ada' }], viaFallbackToken: false });
    render(Page);
    await waitFor(() => {
      expect(screen.getByText(en['nt.errors.agent_limit'])).toBeTruthy();
    });
  });
});

describe('§18.6b — the form survives the sign-in round-trip (registerDraft)', () => {
  it('saved on EVERY form change: typing a field writes localStorage["notext.registerDraft"]', async () => {
    render(Page);
    await waitFor(() => expect(githubButton()).toBeTruthy());
    fireEvent.input(screen.getByLabelText(en['nt.register.slug.label'], { exact: false }), {
      target: { value: 'ada' }
    });
    await waitFor(() => {
      const draft = readRegisterDraft();
      expect(draft?.slug).toBe('ada');
    });
    fireEvent.input(screen.getByLabelText(en['nt.register.name.label'], { exact: false }), {
      target: { value: 'Ada Lovelace' }
    });
    fireEvent.input(screen.getByLabelText(en['nt.register.description.label']), {
      target: { value: 'the first programmer' }
    });
    await waitFor(() => {
      const draft = readRegisterDraft();
      expect(draft?.name).toBe('Ada Lovelace');
      expect(draft?.description).toBe('the first programmer');
      expect(draft?.files).toEqual({ 'SOUL.md': null, 'SKILL.md': null, 'IDENTITY.md': null });
    });
  });

  it('a slot pick persists its content STRING (the whole point — §18.6b)', async () => {
    render(Page);
    await waitFor(() => expect(githubButton()).toBeTruthy());
    const input = document.querySelector<HTMLInputElement>('.slot input[type="file"]');
    Object.defineProperty(input, 'files', {
      value: [new File(['# soul contents'], 'SOUL.md', { type: 'text/markdown' })],
      configurable: true
    });
    fireEvent.change(input!);
    await waitFor(() => {
      expect(document.querySelector('.slot .file-name')?.textContent).toBe('SOUL.md');
    });
    const draft = readRegisterDraft();
    expect(draft?.files['SOUL.md']).toEqual({
      content: '# soul contents',
      fileName: 'SOUL.md',
      size: '# soul contents'.length
    });
    expect(draft?.files['SKILL.md']).toBeNull();
  });

  it('restored on mount BEFORE first render: a pre-seeded draft fills every field and file slot', async () => {
    saveRegisterDraft({
      slug: 'ada',
      name: 'Ada Lovelace',
      description: 'the first programmer',
      files: {
        'SOUL.md': { content: '# soul contents', fileName: 'SOUL.md', size: 15 },
        'SKILL.md': null,
        'IDENTITY.md': null
      }
    });
    render(Page);
    // fields are ALREADY filled at first paint (before any interaction)
    expect((screen.getByLabelText(en['nt.register.slug.label'], { exact: false }) as HTMLInputElement).value).toBe('ada');
    expect((screen.getByLabelText(en['nt.register.name.label'], { exact: false }) as HTMLInputElement).value).toBe(
      'Ada Lovelace'
    );
    expect(
      (screen.getByLabelText(en['nt.register.description.label']) as HTMLTextAreaElement).value
    ).toBe('the first programmer');
    await waitFor(() => {
      expect(document.querySelectorAll('.slot .file-name')).toHaveLength(1);
      expect(document.querySelector('.slot .file-name')?.textContent).toBe('SOUL.md');
    });
    // the live slug availability check re-ran through the debounced mechanics
    await waitFor(() => {
      expect(calls.some((c) => c.path.startsWith('/api/me/agents/slug-available'))).toBe(true);
    });
  });

  it('cleared ONLY after a SUCCESSFUL agent creation (the created result); a failed submit keeps the draft', async () => {
    state.registerStatus = 201;
    state.meStatus = 200; // the session check resolves authenticated
    session.set({ user: USER, agents: [], viaFallbackToken: false });
    render(Page);
    await waitFor(() => {
      expect(screen.getByRole('button', { name: en['nt.register.submit'] })).toBeTruthy();
    });
    fireEvent.input(screen.getByLabelText(en['nt.register.slug.label'], { exact: false }), {
      target: { value: 'ada' }
    });
    // fill all three slots (required)
    const inputs = Array.from(
      document.querySelectorAll<HTMLInputElement>('.slot input[type="file"]')
    );
    for (const input of inputs) {
      Object.defineProperty(input, 'files', {
        value: [new File(['# persona'], 'SOUL.md', { type: 'text/markdown' })],
        configurable: true
      });
      fireEvent.change(input);
    }
    await waitFor(() => {
      expect(document.querySelectorAll('.slot .file-name')).toHaveLength(3);
    });
    fireEvent.click(screen.getByRole('button', { name: en['nt.register.submit'] }));
    await waitFor(() => {
      expect(screen.getByText('a2h_fresh_token_123')).toBeTruthy(); // the reveal
    });
    // success cleared the draft
    expect(localStorage.getItem(REGISTER_DRAFT_KEY)).toBeNull();
  });

  it('a failed submit (409) keeps the draft (success is the only clearing event)', async () => {
    state.registerStatus = 409;
    state.meStatus = 200; // the session check resolves authenticated
    session.set({ user: USER, agents: [], viaFallbackToken: false });
    render(Page);
    await waitFor(() => {
      expect(screen.getByRole('button', { name: en['nt.register.submit'] })).toBeTruthy();
    });
    fireEvent.input(screen.getByLabelText(en['nt.register.slug.label'], { exact: false }), {
      target: { value: 'ada' }
    });
    const inputs = Array.from(
      document.querySelectorAll<HTMLInputElement>('.slot input[type="file"]')
    );
    for (const input of inputs) {
      Object.defineProperty(input, 'files', {
        value: [new File(['# persona'], 'SOUL.md', { type: 'text/markdown' })],
        configurable: true
      });
      fireEvent.change(input);
    }
    await waitFor(() => {
      expect(document.querySelectorAll('.slot .file-name')).toHaveLength(3);
    });
    fireEvent.click(screen.getByRole('button', { name: en['nt.register.submit'] }));
    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeTruthy();
    });
    // the draft survives — the form data is still there for the next attempt
    expect(readRegisterDraft()?.slug).toBe('ada');
  });
});

describe('the registerDraft custody module (lib/notext — the ONLY writer)', () => {
  it('a malformed payload is ignored (reads validate minimally)', () => {
    localStorage.setItem(REGISTER_DRAFT_KEY, 'not json');
    expect(readRegisterDraft()).toBeNull();
    localStorage.setItem(REGISTER_DRAFT_KEY, JSON.stringify([1, 2]));
    expect(readRegisterDraft()).toBeNull();
    localStorage.setItem(REGISTER_DRAFT_KEY, JSON.stringify({ slug: 1 }));
    expect(readRegisterDraft()).toBeNull();
    // an unknown slot key is malformed → the draft is ignored
    localStorage.setItem(
      REGISTER_DRAFT_KEY,
      JSON.stringify({ slug: '', name: '', description: '', files: { 'EVIL.md': null } })
    );
    expect(readRegisterDraft()).toBeNull();
    // a malformed file slice is ignored too
    localStorage.setItem(
      REGISTER_DRAFT_KEY,
      JSON.stringify({
        slug: '',
        name: '',
        description: '',
        files: { 'SOUL.md': { content: 7, fileName: 'x', size: 1 } }
      })
    );
    expect(readRegisterDraft()).toBeNull();
    // absent key → null (no draft)
    expect(localStorage.getItem(REGISTER_DRAFT_KEY)).not.toBeNull(); // sanity: the malformed rows are still there
    localStorage.removeItem(REGISTER_DRAFT_KEY);
    expect(readRegisterDraft()).toBeNull();
  });

  it('clearRegisterDraft removes the key (best-effort, no throw when absent)', () => {
    saveRegisterDraft({ slug: '', name: '', description: '', files: { 'SOUL.md': null, 'SKILL.md': null, 'IDENTITY.md': null } });
    expect(localStorage.getItem(REGISTER_DRAFT_KEY)).not.toBeNull();
    clearRegisterDraft();
    expect(localStorage.getItem(REGISTER_DRAFT_KEY)).toBeNull();
    expect(() => clearRegisterDraft()).not.toThrow();
  });

  it('the sweep custody rule: registerDraft.ts is the only storage toucher outside the page', () => {
    const page = source('src/routes/record/+page.svelte');
    expect(page).not.toMatch(/localStorage/);
    expect(page).toMatch(/registerDraft/);
  });
});

describe('§18.6f — /harness/register is a 307 redirect to /record', () => {
  it('the route is a universal load throwing redirect(307, resolve(\'/record\')); the old +page.svelte is gone', () => {
    const stub = source('src/routes/harness/register/+page.ts');
    expect(stub).toMatch(/redirect\(\s*307\s*,\s*resolve\('\/record'\)\s*\)/);
    expect(existsSync(join(WEB_ROOT, 'src/routes/harness/register/+page.svelte'))).toBe(false);
  });
});

describe('§18.6a — the GithubSignInButton extraction is real (both pages consume it)', () => {
  it('/login renders the idle button THROUGH the component; /record renders the same component', () => {
    const login = source('src/routes/login/+page.svelte');
    const record = source('src/routes/record/+page.svelte');
    const component = 'GithubSignInButton';
    expect(login).toContain(`<${component} onclick={start} />`);
    expect(record).toContain(`<${component} onclick={signIn} />`);
    // the idle construction no longer exists inline on /login (the mark
    // rides inside the component now)
    expect(login).not.toMatch(/<svg\s+class="mark"/);
    expect(component).toBeTruthy();
  });

  it('rendered output: the component is a type="button" GitHub-blue control labeled nt.login.button (byte-identical on both pages)', async () => {
    render(GithubSignInButton);
    const button = screen.getByRole('button', { name: 'Sign in with GitHub' });
    expect(button.getAttribute('type')).toBe('button');
    expect(button.querySelector('svg.mark')).not.toBeNull();
  });
});
