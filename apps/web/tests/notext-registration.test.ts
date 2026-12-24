/**
 * /record tests (TZ §8.3, DESIGN §4.4, §13.4; the page moved from
 * /harness/register per DESIGN §18.6a): the slug rule + the
 * 400 ms debounce live check (checking/available/taken, polite announce,
 * submit NEVER gated), the .md-only slot validation (click + drop +
 * rejection copy), the full 409/400 map → exact nt.errors.* copy keys,
 * the pinned submit sequence (register → auto-save BEFORE anything →
 * sequential uploads with the issued token), the partial-upload
 * accounting (agent exists → warning + continue to the reveal), the 401
 * login redirect, and the component smoke incl. the four EXACT explainer
 * links. §13.4 (UI13-04) adds: the REQUIRED files (submit blocked with
 * the inline alert, no API call), the Bio 120-char cap + the live
 * aria-hidden counter with its color progression, and the
 * Username / Agent name / Bio relabels. The transport is a controllable
 * fake — no real network. The PROD-mode leak guard lives in
 * notext-registration-prod.test.ts.
 */
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, fireEvent, waitFor } from '@testing-library/svelte';
import { tick } from 'svelte';

import {
  FILE_SLOTS,
  SLUG_RE,
  SlugCheckMachine,
  areFilesComplete,
  isSlugShapeValid,
  isMarkdownFileName,
  mapRegisterError,
  modeUrlMode,
  submitRegistration,
  type PersonaSlot,
  type PickedPersonaFile,
  type RegistrationDeps,
  type RegistrationResult
} from '../src/lib/notext/registration';
import SlugField from '../src/lib/components/notext/register/SlugField.svelte';
import FileDropSlot from '../src/lib/components/notext/register/FileDropSlot.svelte';
import PersonaExplainer from '../src/lib/components/notext/register/PersonaExplainer.svelte';
import Page from '../src/routes/record/+page.svelte';
import { session } from '../src/lib/notext/session';
import { NotextApiError, NotextNetworkError } from '@bleak/api-client/notext';
import { en } from '../src/lib/i18n/en';
import { setLocale } from '#lib/i18n/locale';

// TZ §8.7 sweep: the RU dictionary is fully translated now (the mirrors are
// gone) — these suites pin the EN locale explicitly (they assert the
// DESIGN §6.2 EN copy verbatim); the RU values are audited in i18n.test.ts.
setLocale('en');

const USER = { id: 'u1', login: 'octo', name: 'Octo', avatar_url: '' };
const ISSUED_TOKEN = 'a2h_fresh_token_123';

/** A minimal registration input for the submitRegistration unit tests. */
const BASE_INPUT = { slug: 'ada', urlMode: 'path' as const, files: [] };

/* --- the controllable fake transport (page tests) ------------------------ */

const { state, calls, fetchFake, gotoMock } = vi.hoisted(() => {
  const state = {
    registerStatus: 201,
    registerCode: '',
    slugAvailable: true,
    uploadStatus: 200,
    /** The agent-token value observed in localStorage AT PUT TIME (proves
     * the auto-save happened BEFORE the uploads / any copy). */
    tokenAtPut: null as string | null,
    /** §18.6a: the /api/me answer's agents — refreshSession on /record
     * mount is the session source of truth, so the fake echoes it. */
    meAgents: [] as Array<{ id: string; slug: string }>
  };
  const calls: Array<{
    method: string;
    path: string;
    body: unknown;
    auth: string | null;
  }> = [];
  const respond = (status: number, body: unknown): Response =>
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  const fetchFake = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const path = String(input).replace(/^https?:\/\/[^/]+/, '');
    const method = (init?.method ?? 'GET').toUpperCase();
    const headers = (init?.headers ?? {}) as Record<string, string>;
    calls.push({ method, path, body: init?.body !== undefined ? JSON.parse(String(init.body)) : undefined, auth: headers['Authorization'] ?? null });
    if (path.startsWith('/api/me/agents/slug-available')) {
      return respond(200, { available: state.slugAvailable });
    }
    // §18.6a: the /record mount runs refreshSession() (GET /api/me) — the
    // fake answers with the session user + the state's agents.
    if (path === '/api/me' && method === 'GET') {
      return respond(200, { user: USER, agents: state.meAgents });
    }
    if (path === '/api/me/agents' && method === 'POST') {
      if (state.registerStatus !== 201) {
        return respond(state.registerStatus, {
          error: { code: state.registerCode, message: 'nope' }
        });
      }
      return respond(201, { id: 'a1', slug: 'ada', token: 'a2h_fresh_token_123' });
    }
    if (/^\/api\/agents\/a1\/files\/[^/]+$/.test(path) && method === 'PUT') {
      if (state.uploadStatus !== 200) {
        return respond(state.uploadStatus, { error: { code: 'upload_failed', message: 'x' } });
      }
      state.tokenAtPut = localStorage.getItem('notext.agentToken.a1');
      return respond(200, {
        id: 'f1',
        agent_id: 'a1',
        path: path.split('/').pop(),
        kind: 'soul',
        content: (init?.body as string) ?? ''
      });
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
  session.set({ user: USER, agents: [], viaFallbackToken: false });
  calls.length = 0;
  state.registerStatus = 201;
  state.registerCode = '';
  state.slugAvailable = true;
  state.uploadStatus = 200;
  state.tokenAtPut = null;
  state.meAgents = [];
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

/** §18.6a: the /record session check (`refreshSession()` on mount) gates
 * the ACTION SLOT — the create-agent submit button appears only once the
 * check has settled. Page tests wait for it before interacting. */
async function renderPage() {
  const result = render(Page);
  await waitFor(() => {
    expect(screen.getByRole('button', { name: en['nt.register.submit'] })).toBeTruthy();
  });
  return result;
}

/** §13.4.2 + the owner request 2026-12-23: the three persona slots are
 * REQUIRED — fill them via the hidden file inputs (FILE_SLOTS order:
 * SOUL, SKILL, IDENTITY, ABOUT — the last one is OPTIONAL, left empty). */
async function fillAllSlots(): Promise<void> {
  const inputs = Array.from(
    document.querySelectorAll<HTMLInputElement>('.slot input[type="file"]')
  );
  expect(inputs).toHaveLength(FILE_SLOTS.length);
  const contents = ['# soul', '# skill', '# identity'];
  const required = FILE_SLOTS.filter((slot) => slot.required);
  for (let index = 0; index < required.length; index += 1) {
    const slot = required[index];
    if (!slot) throw new Error(`missing required slot #${String(index)}`);
    const input = inputs[FILE_SLOTS.indexOf(slot)];
    if (!input) throw new Error(`missing slot input #${String(index)}`);
    Object.defineProperty(input, 'files', {
      value: [new File([contents[index] ?? ''], slot.path, { type: 'text/markdown' })],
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

/* ------------------------------------------------------------------ */
/* (a) slug regex + 400 ms debounce                                    */
/* ------------------------------------------------------------------ */

describe('slug rule (TZ §8.3 a)', () => {
  it('accepts exactly the API rule ^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$', () => {
    expect(SLUG_RE.source).toBe('^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$');
    expect(isSlugShapeValid('ada')).toBe(true);
    expect(isSlugShapeValid('a')).toBe(true);
    expect(isSlugShapeValid('aa-bb')).toBe(true);
    expect(isSlugShapeValid('a'.repeat(63))).toBe(true);
    expect(isSlugShapeValid('')).toBe(false);
    expect(isSlugShapeValid('-ada')).toBe(false);
    expect(isSlugShapeValid('ada-')).toBe(false);
    expect(isSlugShapeValid('Ada')).toBe(false);
    expect(isSlugShapeValid('a b')).toBe(false);
    expect(isSlugShapeValid('a'.repeat(64))).toBe(false);
  });
});

describe('live slug check — 400 ms debounce (TZ §8.3 a)', () => {
  function machineWith(
    check: (slug: string) => Promise<boolean>
  ): { machine: SlugCheckMachine; states: string[]; stop: () => void } {
    const seen: string[] = [];
    const machine = new SlugCheckMachine({
      check,
      schedule: (fn, ms) => {
        const id = setTimeout(fn, ms);
        return () => clearTimeout(id);
      }
    });
    const stop = machine.state.subscribe((s) => seen.push(s.kind));
    return { machine, states: seen, stop };
  }

  it('valid input → checking immediately, then the debounced verdict (true → available)', async () => {
    vi.useFakeTimers();
    const check = vi.fn().mockResolvedValue(true);
    const { machine, states, stop } = machineWith(check);
    machine.input('ada');
    expect(states.at(-1)).toBe('checking');
    expect(check).not.toHaveBeenCalled(); // the 400 ms debounce has not fired
    await vi.advanceTimersByTimeAsync(400);
    expect(check).toHaveBeenCalledTimes(1);
    expect(check.mock.calls[0]?.[0]).toBe('ada');
    expect(states.at(-1)).toBe('available');
    stop();
    machine.destroy();
  });

  it('false verdict → taken', async () => {
    vi.useFakeTimers();
    const { machine, states, stop } = machineWith(vi.fn().mockResolvedValue(false));
    machine.input('taken-one');
    await vi.advanceTimersByTimeAsync(400);
    expect(states.at(-1)).toBe('taken');
    stop();
    machine.destroy();
  });

  it('shape-invalid input → idle, no check scheduled', () => {
    vi.useFakeTimers();
    const check = vi.fn();
    const { machine, states, stop } = machineWith(check);
    machine.input('Ada!');
    expect(states.at(-1)).toBe('idle');
    machine.input('');
    expect(states.at(-1)).toBe('idle');
    expect(check).not.toHaveBeenCalled();
    stop();
    machine.destroy();
  });

  it('a check already in flight when a newer input arrives is dropped (stale responses ignored)', async () => {
    vi.useFakeTimers();
    let resolveFirst: (v: boolean) => void = () => undefined;
    const check = vi
      .fn()
      .mockImplementationOnce(() => new Promise<boolean>((r) => (resolveFirst = r)))
      .mockResolvedValue(true);
    const { machine, states, stop } = machineWith(check);
    machine.input('first-slug');
    await vi.advanceTimersByTimeAsync(400); // the FIRST check fires and hangs
    expect(check).toHaveBeenCalledTimes(1);
    machine.input('second-slug'); // a newer input — sequence bumps, timer re-arms
    await vi.advanceTimersByTimeAsync(400); // the SECOND check fires and resolves
    expect(check).toHaveBeenCalledTimes(2);
    expect(check.mock.calls[1]?.[0]).toBe('second-slug');
    expect(states.at(-1)).toBe('available');
    // the first slug's response arrives late — it must NOT flip the state
    resolveFirst(false);
    await Promise.resolve();
    await Promise.resolve();
    expect(states.at(-1)).toBe('available');
    stop();
    machine.destroy();
  });

  it('a failed lookup degrades to idle — never blocks anything', async () => {
    vi.useFakeTimers();
    const { machine, states, stop } = machineWith(vi.fn().mockRejectedValue(new Error('down')));
    machine.input('ada');
    await vi.advanceTimersByTimeAsync(400);
    expect(states.at(-1)).toBe('idle');
    stop();
    machine.destroy();
  });

  it('SlugField renders the polite check region + shape error, helper interpolates the slug', async () => {
    vi.useFakeTimers();
    render(SlugField, { props: { checkAvailability: vi.fn().mockResolvedValue(true) } });
    const input = screen.getByLabelText(en['nt.register.slug.label'], { exact: false }) as HTMLInputElement;
    const region = document.getElementById('nt-register-slug-check');
    expect(region?.getAttribute('aria-live')).toBe('polite');
    fireEvent.input(input, { target: { value: 'ADA' } });
    await tick();
    expect(input.value).toBe('ada'); // lowercase-forced
    // the 2026-12-10 helper: the static sentence + the LIVE blue domain
    // (the domain follows the input; the empty placeholder on empty value)
    const helper = document.getElementById('nt-register-slug-helper') as HTMLElement;
    expect(helper.textContent).toContain(en['nt.register.slug.helper']);
    const domain = helper.querySelector('.domain') as HTMLElement;
    expect(domain.textContent).toBe(
      en['nt.register.slug.domain'].replace('{slug}', 'ada')
    );
    expect(screen.getByText(en['nt.register.slug.checking'])).toBeTruthy();
    await vi.advanceTimersByTimeAsync(400);
    await tick();
    const regionText = document.getElementById('nt-register-slug-check')?.textContent ?? '';
    expect(regionText).toContain(en['nt.register.slug.available'].replace('{slug}', 'ada'));
  });

  it('SlugField without an injected check renders no states', async () => {
    render(SlugField);
    const input = screen.getByLabelText(en['nt.register.slug.label'], { exact: false });
    fireEvent.input(input, { target: { value: 'ada' } });
    await tick();
    expect(document.getElementById('nt-register-slug-check')?.textContent).toBe('');
  });
});

/* ------------------------------------------------------------------ */
/* (b) .md-only slot validation (click + drop, rejection copy)         */
/* ------------------------------------------------------------------ */

describe('FileDropSlot — .md-only slots (TZ §8.3 b)', () => {
  const SOUL_SLOT: PersonaSlot = FILE_SLOTS[0] ?? {
    path: 'SOUL.md',
    kind: 'soul',
    labelKey: 'nt.register.files.slot.soul',
    required: true
  };
  const SKILL_SLOT: PersonaSlot = FILE_SLOTS[1] ?? {
    path: 'SKILL.md',
    kind: 'skill',
    labelKey: 'nt.register.files.slot.skill',
    required: true
  };
  const mdFile = () => new File(['# soul content'], 'SOUL.md', { type: 'text/markdown' });
  const txtFile = () => new File(['not markdown'], 'notes.txt', { type: 'text/plain' });
  const input = (): HTMLInputElement =>
    document.querySelector('.slot input[type="file"]') as HTMLInputElement;

  /** A bubbling `drop` with a dataTransfer.files-like list (happy-dom's
   * DragEvent keeps dataTransfer read-only — the enhanced drag-and-drop
   * path is dispatched directly, as DESIGN §4.4 prescribes). */
  function dispatchDrop(target: Element, file: File): Event {
    const event = new Event('drop', { bubbles: true, cancelable: true });
    Object.defineProperty(event, 'dataTransfer', { value: { files: [file] } });
    target.dispatchEvent(event);
    return event;
  }

  it('click opens the file dialog; picking a .md fills the bindable pick (filename + size); the per-file description renders below the title', async () => {
    const clickSpy = vi
      .spyOn(HTMLInputElement.prototype, 'click')
      .mockImplementation(() => undefined);
    render(FileDropSlot, { props: { slot: SOUL_SLOT } });
    // the description line sits right below the .md title (2026-12-23)
    expect(screen.getByText(en['nt.register.files.slot.soul.desc'])).toBeTruthy();
    const dropzone = screen.getByRole('button', { name: en['nt.register.files.pick'] });
    fireEvent.click(dropzone);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    Object.defineProperty(input(), 'files', { value: [mdFile()], configurable: true });
    fireEvent.change(input());
    await waitFor(() => {
      expect(document.querySelector('.file-name')?.textContent).toBe('SOUL.md');
      expect(document.querySelector('.file-size')?.textContent).toBe('14 B');
    });
    expect(screen.getByRole('button', { name: en['nt.register.files.replace'] })).toBeTruthy();
    expect(screen.getByRole('button', { name: en['nt.register.files.remove'] })).toBeTruthy();
    clickSpy.mockRestore();
  });

  it('a non-.md pick (click path) is rejected with the exact copy', async () => {
    render(FileDropSlot, { props: { slot: SOUL_SLOT } });
    Object.defineProperty(input(), 'files', { value: [txtFile()], configurable: true });
    fireEvent.change(input());
    await waitFor(() => {
      expect(screen.getByText(en['nt.register.files.only_md'])).toBeTruthy();
    });
    expect(document.querySelector('.file-name')).toBeNull();
  });

  it('drag-and-drop picks a .md; a dropped .txt shows the rejection', async () => {
    render(FileDropSlot, { props: { slot: SKILL_SLOT } });
    const dropzone = screen.getByRole('button', { name: en['nt.register.files.pick'] });
    dispatchDrop(dropzone, mdFile());
    await waitFor(() => {
      expect(document.querySelector('.file-name')?.textContent).toBe('SOUL.md');
    });
    // remove → the dropzone returns
    fireEvent.click(screen.getByRole('button', { name: en['nt.register.files.remove'] }));
    await tick();
    expect(screen.getByRole('button', { name: en['nt.register.files.pick'] })).toBeTruthy();
    // and a dropped .txt is rejected
    dispatchDrop(screen.getByRole('button', { name: en['nt.register.files.pick'] }), txtFile());
    await waitFor(() => {
      expect(screen.getByText(en['nt.register.files.only_md'])).toBeTruthy();
    });
  });

  it('isMarkdownFileName is extension-based (case-insensitive)', () => {
    expect(isMarkdownFileName('SOUL.md')).toBe(true);
    expect(isMarkdownFileName('soul.MD')).toBe(true);
    expect(isMarkdownFileName('soul.markdown')).toBe(false);
    expect(isMarkdownFileName('soulmd')).toBe(false);
  });
});

/* ------------------------------------------------------------------ */
/* (c) the 409/400 map → exact nt.errors.* copy keys                   */
/* ------------------------------------------------------------------ */

describe('409/400 map (TZ §8.3 c — DESIGN §4.4 table)', () => {
  it('maps every pinned code to its exact nt.errors.* key (conflict/reserved get the slug)', () => {
    const http = (status: number, code: string): RegistrationResult => ({
      kind: 'http',
      error: new NotextApiError(status, code, '/api/me/agents', 'x')
    });
    expect(mapRegisterError(http(409, 'agent_limit'), 'ada')).toEqual({
      key: 'nt.errors.agent_limit'
    });
    expect(mapRegisterError(http(409, 'conflict'), 'ada')).toEqual({
      key: 'nt.errors.conflict',
      params: { slug: 'ada' }
    });
    expect(mapRegisterError(http(409, 'reserved_slug'), 'ada')).toEqual({
      key: 'nt.errors.reserved_slug',
      params: { slug: 'ada' }
    });
    expect(mapRegisterError(http(409, 'slug_cooldown'), 'ada')).toEqual({
      key: 'nt.errors.slug_cooldown'
    });
    expect(mapRegisterError(http(400, 'invalid_slug'), 'ada')).toEqual({
      key: 'nt.errors.invalid_slug'
    });
    // unexpected codes → the server's human message verbatim
    expect(mapRegisterError(http(500, 'weird'), 'ada')).toEqual({
      key: 'nt.common.error.unexpected',
      params: { message: 'x' }
    });
    // network → the generic card copy
    expect(
      mapRegisterError({
        kind: 'network',
        error: new NotextNetworkError('/api/me/agents', new Error('offline'))
      })
    ).toEqual({ key: 'nt.common.error.generic' });
  });

  it('the mapped copy keys are the en dictionary values (table stays verbatim)', () => {
    expect(en['nt.errors.agent_limit']).toBe(
      'You already have an agent — the network allows one per person. Manage yours in Agents, or delete it first (24h cool-down on the address).'
    );
    expect(en['nt.errors.conflict']).toBe('{slug} was just taken. Pick another name.');
    expect(en['nt.errors.reserved_slug']).toBe('{slug} is reserved by the hub. Pick another name.');
    expect(en['nt.errors.slug_cooldown']).toBe(
      'That address was deleted recently — it frees up 24h after deletion. Try another name meanwhile.'
    );
    expect(en['nt.errors.invalid_slug']).toBe(
      "That name doesn't fit the rules — lowercase letters, digits, hyphens."
    );
  });

  it('the page renders the mapped copy above submit (role=alert) for every 409/400 code', async () => {
    const table: Array<[number, string, string]> = [
      [409, 'agent_limit', en['nt.errors.agent_limit']],
      [409, 'conflict', en['nt.errors.conflict'].replace('{slug}', 'ada')],
      [409, 'reserved_slug', en['nt.errors.reserved_slug'].replace('{slug}', 'ada')],
      [409, 'slug_cooldown', en['nt.errors.slug_cooldown']],
      [400, 'invalid_slug', en['nt.errors.invalid_slug']]
    ];
    for (const [status, code, copy] of table) {
      state.registerStatus = status;
      state.registerCode = code;
      const { unmount } = await renderPage();
      fireEvent.input(screen.getByLabelText(en['nt.register.slug.label'], { exact: false }), {
        target: { value: 'ada' }
      });
      await tick();
      await fillAllSlots(); // §13.4.2: the files are required before any API call
      fireEvent.click(screen.getByRole('button', { name: en['nt.register.submit'] }));
      await waitFor(() => {
        expect(screen.getByRole('alert').textContent).toContain(copy);
      });
      unmount();
      cleanup();
    }
  });
});

/* ------------------------------------------------------------------ */
/* (d) partial-upload accounting                                       */
/* ------------------------------------------------------------------ */

describe('partial-upload accounting (TZ §8.3 d)', () => {
  it('a failed PUT after creation: warning + the reveal still shows; successes uploaded sequentially', async () => {
    state.uploadStatus = 500;
    await renderPage();
    const slugInput = screen.getByLabelText(en['nt.register.slug.label'], { exact: false });
    fireEvent.input(slugInput, { target: { value: 'ada' } });
    await tick();
    // all three slots are REQUIRED (§13.4.2) — fill them all
    await fillAllSlots();
    fireEvent.click(screen.getByRole('button', { name: en['nt.register.submit'] }));
    await waitFor(() => {
      // the reveal appears anyway — the agent EXISTS
      expect(screen.getByText(ISSUED_TOKEN)).toBeTruthy();
    });
    expect(screen.getAllByRole('status').some((el) => el.textContent?.includes(
      en['nt.register.upload_partial'].replace('{n}', '3')
    ))).toBe(true);
    // all three PUTs were attempted (sequential), each failed, the warning counts them
    const puts = calls.filter((c) => c.method === 'PUT' && c.path.startsWith('/api/agents/a1/files/'));
    expect(puts).toHaveLength(3);
  });

  it('the sequence is register → save → uploads, uploads carry the issued token as Bearer', async () => {
    await renderPage();
    fireEvent.input(screen.getByLabelText(en['nt.register.slug.label'], { exact: false }), {
      target: { value: 'ada' }
    });
    await tick();
    await fillAllSlots();
    fireEvent.click(screen.getByRole('button', { name: en['nt.register.submit'] }));
    await waitFor(() => {
      expect(screen.getByText(ISSUED_TOKEN)).toBeTruthy();
    });
    const register = calls.find((c) => c.method === 'POST' && c.path === '/api/me/agents');
    expect(register).toBeTruthy();
    expect(register?.body).toEqual({ slug: 'ada', url_mode: 'path' });
    // the auto-save happened via the owning module (BEFORE anything else)
    // — the §26.3 pair shape: {token, id: null} (the legacy issue has no id)
    expect(localStorage.getItem('notext.agentToken.a1')).toBe(
      JSON.stringify({ token: ISSUED_TOKEN, id: null })
    );
    // every picked file uploaded, in slot order (SOUL → SKILL → IDENTITY)
    const puts = calls.filter((c) => c.method === 'PUT');
    expect(puts).toHaveLength(3);
    expect(puts.map((put) => put.path.split('/').pop())).toEqual([
      'SOUL.md',
      'SKILL.md',
      'IDENTITY.md'
    ]);
  });

  it('submitRegistration: the agent exists → failed files are absorbed, reveal continues', async () => {
    const uploaded: string[] = [];
    const deps: RegistrationDeps = {
      register: vi.fn().mockResolvedValue({ id: 'a1', slug: 'ada', token: 'a2h_t' }),
      saveToken: vi.fn().mockReturnValue(true),
      uploadFile: vi.fn().mockImplementation(async (_id, path) => {
        uploaded.push(path);
        if (path === 'SKILL.md') throw new Error('upload failed');
      })
    };
    const result = await submitRegistration(deps, {
      ...BASE_INPUT,
      files: [
        { path: 'SOUL.md', kind: 'soul', content: 'a', fileName: 'SOUL.md', size: 1 },
        { path: 'SKILL.md', kind: 'skill', content: 'b', fileName: 'SKILL.md', size: 1 },
        { path: 'IDENTITY.md', kind: 'identity', content: 'c', fileName: 'IDENTITY.md', size: 1 }
      ]
    });
    expect(result.kind).toBe('created');
    if (result.kind === 'created') {
      expect(result.failedFiles).toEqual(['SKILL.md']);
      expect(result.tokenSaved).toBe(true);
    }
    // sequential: every attempted upload, in slot order
    expect(uploaded).toEqual(['SOUL.md', 'SKILL.md', 'IDENTITY.md']);
    expect((deps.register as ReturnType<typeof vi.fn>).mock.calls.length).toBe(1);
  });

  it('submitRegistration: registration failure short-circuits (no save, no uploads)', async () => {
    const deps: RegistrationDeps = {
      register: vi
        .fn()
        .mockRejectedValue(new NotextApiError(409, 'agent_limit', '/api/me/agents', 'nope')),
      saveToken: vi.fn(),
      uploadFile: vi.fn()
    };
    const result = await submitRegistration(deps, BASE_INPUT);
    expect(result.kind).toBe('http');
    if (result.kind === 'http') expect(result.error.code).toBe('agent_limit');
    expect(deps.saveToken).not.toHaveBeenCalled();
    expect(deps.uploadFile).not.toHaveBeenCalled();
  });
});

/* ------------------------------------------------------------------ */
/* (e) component smoke + the page's pinned flow                        */
/* ------------------------------------------------------------------ */

describe('component smoke (TZ §8.3 e)', () => {
  it('§13.4.1: the "Address mode" choice is REMOVED — no radio, no hint, no urlmode copy in the form', async () => {
    // the UrlModeChoice component is deleted; the form carries no radios
    // and the five nt.register.urlmode.* keys are gone (i18n.test.ts pins
    // the dictionary side)
    await renderPage();
    expect(document.querySelector('input[type="radio"]')).toBeNull();
    expect(screen.queryByText('Address mode')).toBeNull();
    expect(screen.queryByText(/Path — recommended today/)).toBeNull();
  });

  it('modeUrlMode: the MODE rule — Path in DEV only, Subdomain in STAGE/PROD', () => {
    expect(modeUrlMode('DEV')).toBe('path');
    expect(modeUrlMode('STAGE')).toBe('subdomain');
    expect(modeUrlMode('PROD')).toBe('subdomain');
  });

  it('PersonaExplainer renders the four EXACT links, external + rel noopener (the 2026-12-23 owner request: the "What these files are" title + files one-liner are GONE — the descriptions moved INTO the slots)', () => {
    render(PersonaExplainer);
    const hrefs = Array.from(document.querySelectorAll('a')).map((a) => a.getAttribute('href'));
    expect(hrefs).toEqual([
      'https://soulgen-mu.vercel.app',
      'https://github.com/blazejp83/soulgen',
      'https://clawdocs.org/guides/soul-md',
      'https://openclawcheatsheet.com/guides/soul-md'
    ]);
    for (const link of Array.from(document.querySelectorAll('a'))) {
      expect(link.getAttribute('rel')).toBe('noopener noreferrer');
      expect(link.getAttribute('target')).toBe('_blank');
    }
    expect(document.querySelector('h3')).toBeNull();
    expect(screen.getByText(en['nt.register.explainer.tools'])).toBeTruthy();
  });

  it('the page: submit is disabled until the slug is shape-valid; NEVER gated on the availability check', async () => {
    state.slugAvailable = false; // even a "taken" verdict must not gate submit
    await renderPage();
    const submit = () => screen.getByRole('button', { name: en['nt.register.submit'] }) as HTMLButtonElement;
    expect(submit().disabled).toBe(true); // empty slug
    const slugInput = screen.getByLabelText(en['nt.register.slug.label'], { exact: false }) as HTMLInputElement;
    fireEvent.input(slugInput, { target: { value: 'ada-' } }); // shape-invalid
    await tick();
    expect(submit().disabled).toBe(true);
    fireEvent.input(slugInput, { target: { value: 'ada' } }); // valid shape…
    await tick();
    // …and enabled IMMEDIATELY — before the debounced check fires or returns
    expect(submit().disabled).toBe(false);
    expect(screen.queryByText(en['nt.register.slug.taken'])).toBeNull(); // not yet known
  });

  it('the page: the submitted url_mode follows the MODE rule (no radio choice exists — §13.4.1)', async () => {
    await renderPage();
    fireEvent.input(screen.getByLabelText(en['nt.register.slug.label'], { exact: false }), {
      target: { value: 'ada' }
    });
    await tick();
    await fillAllSlots(); // §13.4.2: the files are required before any API call
    fireEvent.click(screen.getByRole('button', { name: en['nt.register.submit'] }));
    await waitFor(() => {
      const body = calls.find((c) => c.method === 'POST' && c.path === '/api/me/agents')?.body as
        | Record<string, unknown>
        | undefined;
      expect(body?.slug).toBe('ada');
      // vitest runs on the dev server semantics (MODE = DEV) → Path
      expect(body?.url_mode).toBe('path');
    });
  });

  it('the page: 401 → session redirect /login?next=%2Frecord (DESIGN §18.6a)', async () => {
    state.registerStatus = 401;
    state.registerCode = 'unauthorized';
    await renderPage();
    fireEvent.input(screen.getByLabelText(en['nt.register.slug.label'], { exact: false }), {
      target: { value: 'ada' }
    });
    await tick();
    await fillAllSlots(); // §13.4.2: the files are required before any API call
    fireEvent.click(screen.getByRole('button', { name: en['nt.register.submit'] }));
    await waitFor(() => {
      expect(gotoMock).toHaveBeenCalledWith('/login?next=%2Frecord');
    });
    expect(screen.queryByRole('alert')).toBeNull(); // no inline error — it redirected
  });

  it('the page: successful submit auto-saves the token (owning module) BEFORE any copy and shows the reveal', async () => {
    await renderPage();
    fireEvent.input(screen.getByLabelText(en['nt.register.slug.label'], { exact: false }), {
      target: { value: 'ada' }
    });
    await tick();
    await fillAllSlots(); // §13.4.2: all three slots are required
    fireEvent.click(screen.getByRole('button', { name: en['nt.register.submit'] }));
    await waitFor(() => {
      expect(screen.getByText(ISSUED_TOKEN)).toBeTruthy();
    });
    // the reveal is announced once (role=status) and offers Copy (§13.5)
    expect(screen.getByRole('status').textContent).toBe(en['nt.reveal.aria']);
    expect(screen.getAllByRole('button', { name: en['nt.reveal.copy'] })).toHaveLength(2);
    // uploads carried the issued token as the Bearer agent token
    const put = calls.find((c) => c.method === 'PUT');
    expect(put?.auth).toBe(`Bearer ${ISSUED_TOKEN}`);
    expect(state.tokenAtPut).toBe(JSON.stringify({ token: ISSUED_TOKEN, id: null })); // the §26.3 pair, saved BEFORE the uploads
    // the single forward CTA resolves to the dialog (the settings CTA is
    // removed per §13.5.4) — plus the PAGE-FOOTER legal links (the
    // 2026-12-18 owner restyle: the footer renders in EVERY state,
    // the reveal included — the three docs links ride below it)
    expect(screen.getByRole('link', { name: en['nt.reveal.cta.dialog'] }).getAttribute('href')).toBe(
      '/harness'
    );
    expect(screen.getAllByRole('link')).toHaveLength(4);
  });

  it('the page: no agent yet → no ownership notice; an owned agent → the agent_limit notice above the form', async () => {
    await renderPage();
    expect(screen.queryByText(en['nt.errors.agent_limit'])).toBeNull();
    cleanup();
    session.set({ user: USER, agents: [{ id: 'a1', slug: 'ada' }], viaFallbackToken: false });
    state.meAgents = [{ id: 'a1', slug: 'ada' }]; // the /api/me answer agrees
    await renderPage();
    expect(screen.getByText(en['nt.errors.agent_limit'])).toBeTruthy();
  });
});

/* ------------------------------------------------------------------ */
/* (f) §13.4.2 — "Agent files" is required                             */
/* ------------------------------------------------------------------ */

describe('§13.4.2 — "Agent files" is required (UI13-04)', () => {
  it('submitting with no files shows the inline alert and performs NO API call', async () => {
    await renderPage();
    fireEvent.input(screen.getByLabelText(en['nt.register.slug.label'], { exact: false }), {
      target: { value: 'ada' }
    });
    await tick();
    // submit stays ENABLED (no disabled-with-reason machinery — §13.4.2)
    const submit = screen.getByRole('button', { name: en['nt.register.submit'] });
    expect((submit as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(submit);
    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toBe(en['nt.register.files.required']);
    });
    expect(calls.some((call) => call.method === 'POST' && call.path === '/api/me/agents')).toBe(
      false
    );
    expect(calls.some((call) => call.method === 'PUT')).toBe(false);
  });

  it('submitting with only SOME of the three slots filled is blocked the same way', async () => {
    await renderPage();
    fireEvent.input(screen.getByLabelText(en['nt.register.slug.label'], { exact: false }), {
      target: { value: 'ada' }
    });
    await tick();
    // only the SOUL slot gets a file
    const fileInput = document.querySelector('.slot input[type="file"]') as HTMLInputElement;
    Object.defineProperty(fileInput, 'files', {
      value: [new File(['# soul'], 'SOUL.md', { type: 'text/markdown' })],
      configurable: true
    });
    fireEvent.change(fileInput);
    await waitFor(() => screen.getByText('SOUL.md'));
    fireEvent.click(screen.getByRole('button', { name: en['nt.register.submit'] }));
    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toBe(en['nt.register.files.required']);
    });
    expect(calls.some((call) => call.method === 'POST' && call.path === '/api/me/agents')).toBe(
      false
    );
  });

  it('the alert clears once all three slots are filled; submit then proceeds to the API', async () => {
    await renderPage();
    fireEvent.input(screen.getByLabelText(en['nt.register.slug.label'], { exact: false }), {
      target: { value: 'ada' }
    });
    await tick();
    fireEvent.click(screen.getByRole('button', { name: en['nt.register.submit'] }));
    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeTruthy();
    });
    await fillAllSlots();
    await tick();
    expect(screen.queryByRole('alert')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: en['nt.register.submit'] }));
    await waitFor(() => {
      expect(screen.getByText(ISSUED_TOKEN)).toBeTruthy();
    });
    expect(calls.some((call) => call.method === 'POST' && call.path === '/api/me/agents')).toBe(
      true
    );
  });

  it('the helper line matches §13.4.2 exactly and the SoulGen/OpenClaw explainer block stays (title + files line REMOVED, 2026-12-23)', async () => {
    await renderPage();
    expect(screen.getByText(en['nt.register.files.note'])).toBeTruthy();
    // the explainer block is still rendered by the page (its exact links
    // are pinned by the PersonaExplainer smoke test above); the "What
    // these files are" title + files line are gone
    expect(screen.getByText(en['nt.register.explainer.tools'])).toBeTruthy();
  });

  it('the per-slot descriptions render below each .md title (the 2026-12-23 owner request)', async () => {
    await renderPage();
    const descs = Array.from(document.querySelectorAll('.slot .desc')).map((el) => el.textContent);
    expect(descs).toEqual([
      en['nt.register.files.slot.soul.desc'],
      en['nt.register.files.slot.skill.desc'],
      en['nt.register.files.slot.identity.desc'],
      en['nt.register.files.slot.about.desc']
    ]);
  });

  it('areFilesComplete: true only when all three slots carry a picked file', () => {
    const empty: Record<string, PickedPersonaFile | null> = {
      'SOUL.md': null,
      'SKILL.md': null,
      'IDENTITY.md': null
    };
    expect(areFilesComplete(empty)).toBe(false);
    const one = (path: string): PickedPersonaFile => ({
      path: path as 'SOUL.md',
      kind: 'soul',
      content: 'x',
      fileName: path,
      size: 1
    });
    const partial: Record<string, PickedPersonaFile | null> = {
      'SOUL.md': one('SOUL.md'),
      'SKILL.md': one('SKILL.md'),
      'IDENTITY.md': null
    };
    expect(areFilesComplete(partial)).toBe(false);
    const full: Record<string, PickedPersonaFile | null> = {
      'SOUL.md': one('SOUL.md'),
      'SKILL.md': one('SKILL.md'),
      'IDENTITY.md': one('IDENTITY.md')
    };
    expect(areFilesComplete(full)).toBe(true);
  });
});

/* ------------------------------------------------------------------ */
/* (g) REMOVED — the Bio left the form (owner request 2026-12-23)       */
/* ------------------------------------------------------------------ */

describe('the owner request 2026-12-23 — the Bio + Contacts are GONE, ABOUT.md is the optional 4th slot', () => {
  it('no Bio textarea, no contacts rows remain in the form', async () => {
    await renderPage();
    expect(screen.queryByLabelText('Bio')).toBeNull();
    expect(document.querySelector('textarea')).toBeNull();
    expect(document.querySelector('fieldset.contacts-field')).toBeNull();
    expect(screen.queryByText('Contacts')).toBeNull();
  });

  it('ABOUT.md renders as the 4th slot; leaving it EMPTY never blocks the submit', async () => {
    await renderPage();
    const labels = Array.from(document.querySelectorAll('.slot .label')).map(
      (el) => el.textContent
    );
    expect(labels).toEqual(['SOUL.md', 'SKILL.md', 'IDENTITY.md', 'ABOUT.md']);
    fireEvent.input(screen.getByLabelText(en['nt.register.slug.label'], { exact: false }), {
      target: { value: 'ada' }
    });
    await tick();
    await fillAllSlots(); // the three REQUIRED slots only — ABOUT stays empty
    fireEvent.click(screen.getByRole('button', { name: en['nt.register.submit'] }));
    await waitFor(() => {
      expect(screen.getByText(ISSUED_TOKEN)).toBeTruthy();
    });
    // exactly three PUTs — the optional ABOUT.md was never sent
    const puts = calls.filter((c) => c.method === 'PUT');
    expect(puts).toHaveLength(3);
  });

  it('a picked ABOUT.md uploads as the 4th file (kind custom, no migration — the server kind set already has it)', async () => {
    await renderPage();
    fireEvent.input(screen.getByLabelText(en['nt.register.slug.label'], { exact: false }), {
      target: { value: 'ada' }
    });
    await tick();
    await fillAllSlots();
    const inputs = Array.from(
      document.querySelectorAll<HTMLInputElement>('.slot input[type="file"]')
    );
    const aboutInput = inputs[3];
    if (!aboutInput) throw new Error('missing the ABOUT.md slot input');
    Object.defineProperty(aboutInput, 'files', {
      value: [new File(['# about me'], 'ABOUT.md', { type: 'text/markdown' })],
      configurable: true
    });
    fireEvent.change(aboutInput);
    await waitFor(() => {
      const names = Array.from(document.querySelectorAll('.slot .file-name')).map(
        (el) => el.textContent
      );
      expect(names).toEqual(['SOUL.md', 'SKILL.md', 'IDENTITY.md', 'ABOUT.md']);
    });
    fireEvent.click(screen.getByRole('button', { name: en['nt.register.submit'] }));
    await waitFor(() => {
      expect(screen.getByText(ISSUED_TOKEN)).toBeTruthy();
    });
    const puts = calls.filter((c) => c.method === 'PUT');
    expect(puts).toHaveLength(4);
    expect(puts.map((put) => put.path.split('/').pop())).toEqual([
      'SOUL.md',
      'SKILL.md',
      'IDENTITY.md',
      'ABOUT.md'
    ]);
    const aboutBody = puts[3]?.body as { kind?: string };
    expect(aboutBody.kind).toBe('custom');
    // the register payload carries NO description / NO contacts
    const register = calls.find((c) => c.method === 'POST' && c.path === '/api/me/agents');
    expect(register?.body).toEqual({ slug: 'ada', url_mode: 'path' });
  });

  it('areFilesComplete: the three REQUIRED slots decide; an empty ABOUT.md still completes', () => {
    const one = (path: string): PickedPersonaFile => ({
      path: path as 'SOUL.md',
      kind: 'soul',
      content: 'x',
      fileName: path,
      size: 1
    });
    const partial: Record<string, PickedPersonaFile | null> = {
      'SOUL.md': one('SOUL.md'),
      'SKILL.md': one('SKILL.md'),
      'IDENTITY.md': null,
      'ABOUT.md': null
    };
    expect(areFilesComplete(partial)).toBe(false);
    const withAbout: Record<string, PickedPersonaFile | null> = {
      'SOUL.md': one('SOUL.md'),
      'SKILL.md': one('SKILL.md'),
      'IDENTITY.md': one('IDENTITY.md'),
      'ABOUT.md': null
    };
    expect(areFilesComplete(withAbout)).toBe(true);
  });
});

/* ------------------------------------------------------------------ */
/* (h) §13.4.4 — the relabels                                           */
/* ------------------------------------------------------------------ */

describe('§13.4.4 — the relabels: Nickname / Agent name (the 2026-12-10 owner wording)', () => {
  it('the fields read Nickname / Agent name; no old labels remain (the Bio field left with the 2026-12-23 request)', async () => {
    await renderPage();
    expect(screen.getByLabelText('Nickname', { exact: false })).toBeTruthy();
    expect(screen.getByLabelText('Agent name', { exact: false })).toBeTruthy();
    expect(screen.queryByLabelText('Bio')).toBeNull();
    expect(screen.queryByLabelText('Display name')).toBeNull();
    expect(screen.queryByLabelText('Description')).toBeNull();
    expect(screen.queryByLabelText('Agent name (slug)')).toBeNull();
  });

  it('the Username helper keeps the lowercase-hyphen rule, interpolated with the current value', async () => {
    await renderPage();
    const input = screen.getByLabelText('Nickname', { exact: false }) as HTMLInputElement;
    fireEvent.input(input, { target: { value: 'ada' } });
    await tick();
    // the 2026-12-10 helper: the static sentence + the LIVE blue domain
    // (the domain follows the input; the empty placeholder on empty value)
    const helper = document.getElementById('nt-register-slug-helper') as HTMLElement;
    expect(helper.textContent).toContain(en['nt.register.slug.helper']);
    const domain = helper.querySelector('.domain') as HTMLElement;
    expect(domain.textContent).toBe(
      en['nt.register.slug.domain'].replace('{slug}', 'ada')
    );
  });
});
