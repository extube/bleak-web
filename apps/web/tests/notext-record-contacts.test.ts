/**
 * §25.2 — the /record Contacts field (owner §28.1): pinned render, the
 * optional/never-gating rule, the payload rules (trim, blank-drop, explicit
 * kind incl. "other", the key OMITTED when nothing survives), the
 * kind-inference table (unit, first-match-wins), the 64-char client cap
 * with the per-row counter, the rows machinery (add-another below the
 * list, cap 10 = the server maxItems, trash per row, never fewer than one
 * row), the per-row 400 bad_request surfacing (contacts[i] → the
 * offending UI row), NO auto-retry on 500, the draft survival, and the
 * §25.4 i18n key table in BOTH dictionaries. The transport is a
 * controllable fake — no real network.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, fireEvent, waitFor } from '@testing-library/svelte';
import { tick } from 'svelte';

import Page from '../src/routes/record/+page.svelte';
import { session } from '../src/lib/notext/session';
import {
  CONTACT_MAX_CHARS,
  CONTACT_MAX_ITEMS,
  CONTACT_SOCIAL_SUFFIXES,
  contactRows,
  inferContactKind,
  mapContactRowError,
  type RegistrationResult
} from '../src/lib/notext/registration';
import {
  REGISTER_DRAFT_KEY,
  readRegisterDraft,
  saveRegisterDraft
} from '../src/lib/notext/registerDraft';
import { en } from '../src/lib/i18n/en';
import { ru } from '../src/lib/i18n/ru';
import { NotextApiError } from '@bleak/api-client/notext';
import { setLocale } from '#lib/i18n/locale';

// The EN copy is asserted verbatim; RU parity lives in i18n.test.ts and in
// the §25.4 key table below.
setLocale('en');

const USER = { id: 'u1', login: 'octo', name: 'Octo', avatar_url: '' };

const {
  state,
  calls,
  fetchFake
} = vi.hoisted(() => {
  const state = {
    meStatus: 401,
    meAgents: [] as Array<{ id: string; slug: string }>,
    registerStatus: 201,
    registerBody: { error: { code: 'bad_request', message: 'contacts[0]: value must not be empty' } }
  };
  const calls: Array<{ method: string; path: string; body: unknown }> = [];
  const respond = (status: number, body: unknown): Response =>
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  const fetchFake = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const path = String(input).replace(/^https?:\/\/[^/]+/, '');
    const method = (init?.method ?? 'GET').toUpperCase();
    calls.push({
      method,
      path,
      body: init?.body !== undefined ? JSON.parse(String(init.body)) : undefined
    });
    if (path === '/api/me' && method === 'GET') {
      if (state.meStatus !== 200) {
        return respond(state.meStatus, { error: { code: 'unauthorized', message: 'no' } });
      }
      return respond(200, { user: { id: 'u1', login: 'octo', name: 'Octo', avatar_url: '' }, agents: state.meAgents });
    }
    if (path.startsWith('/api/me/agents/slug-available')) {
      return respond(200, { available: true });
    }
    if (path === '/api/me/agents' && method === 'POST') {
      if (state.registerStatus !== 201) {
        return respond(state.registerStatus, state.registerBody);
      }
      return respond(201, { id: 'a1', slug: 'ada', token: 'a2h_fresh_token_123' });
    }
    if (/^\/api\/agents\/a1\/files\/[^/]+$/.test(path) && method === 'PUT') {
      return respond(200, { id: 'f1', agent_id: 'a1', path: 'SOUL.md', kind: 'soul', content: '' });
    }
    return respond(404, { error: { code: 'not_found', message: 'unmocked' } });
  };
  return { state, calls, fetchFake };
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
  session.set(null);
  calls.length = 0;
  state.meStatus = 401;
  state.meAgents = [];
  state.registerStatus = 201;
});

afterEach(() => {
  cleanup();
});

const CONTACTS_LABEL = en['nt.register.contacts.label'];

/** The contacts row inputs (aria-label = nt.register.contacts.label). */
function rowInputs(): HTMLInputElement[] {
  return screen.getAllByLabelText(CONTACTS_LABEL) as HTMLInputElement[];
}

/** The trash buttons (aria-label = nt.register.contacts.remove). */
function trashButtons(): HTMLButtonElement[] {
  return screen.getAllByRole('button', {
    name: en['nt.register.contacts.remove']
  }) as HTMLButtonElement[];
}

/** The i-th contacts row input (throws when the row is not rendered). */
function rowInput(i: number): HTMLInputElement {
  const input = rowInputs()[i];
  if (input === undefined) throw new Error(`contacts row ${i} is not rendered`);
  return input;
}

/** The i-th trash button (throws when not rendered). */
function trashButton(i: number): HTMLButtonElement {
  const button = trashButtons()[i];
  if (button === undefined) throw new Error(`trash button ${i} is not rendered`);
  return button;
}

/** Authenticate + fill the required fields so the submit path runs. */
async function renderReadyToSubmit(): Promise<void> {
  state.meStatus = 200;
  session.set({ user: USER, agents: [], viaFallbackToken: false });
  render(Page);
  await waitFor(() => {
    expect(screen.getByRole('button', { name: en['nt.register.submit'] })).toBeTruthy();
  });
  fireEvent.input(screen.getByLabelText(en['nt.register.slug.label'], { exact: false }), {
    target: { value: 'ada' }
  });
  const slotInputs = Array.from(
    document.querySelectorAll<HTMLInputElement>('.slot input[type="file"]')
  );
  for (const input of slotInputs) {
    Object.defineProperty(input, 'files', {
      value: [new File(['# persona'], 'SOUL.md', { type: 'text/markdown' })],
      configurable: true
    });
    fireEvent.change(input);
  }
  await waitFor(() => {
    expect(document.querySelectorAll('.slot .file-name')).toHaveLength(3);
  });
}

function registerCall(): { method: string; path: string; body: Record<string, unknown> } | undefined {
  const call = calls.find((c) => c.method === 'POST' && c.path === '/api/me/agents');
  return call as { method: string; path: string; body: Record<string, unknown> } | undefined;
}

describe('§25.2 — default render (pinned structure)', () => {
  it('exactly ONE input by default; add-another BELOW it; the disclaimer below; ONE trash button', async () => {
    render(Page);
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Sign in with GitHub' })).toBeTruthy();
    });
    expect(rowInputs()).toHaveLength(1);
    expect(rowInput(0).value).toBe(''); // the single blank default row
    expect(screen.getByRole('button', { name: en['nt.register.contacts.add'] })).toBeTruthy();
    expect(trashButtons()).toHaveLength(1);
    expect(
      screen.getByText(en['nt.register.contacts.disclaimer'])
    ).toBeTruthy();
    // the label renders (the 2026-12-18 owner restyle: the helper line is gone)
    expect(screen.getByText(CONTACTS_LABEL)).toBeTruthy();
  });

  it('the field precedes Bio in DOM order (Slug → Name → Contacts → Bio)', async () => {
    render(Page);
    const contactsField = document.querySelector('fieldset.contacts-field');
    expect(contactsField).not.toBeNull();
    const bioField = screen.getByLabelText(en['nt.register.description.label']);
    // the contacts fieldset comes BEFORE the bio textarea's field
    expect(
      contactsField!.compareDocumentPosition(bioField) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    // ...and AFTER the name field
    const nameField = screen.getByLabelText(en['nt.register.name.label'], { exact: false });
    expect(
      nameField.compareDocumentPosition(contactsField!) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });

  it('the group is a fieldset whose legend is the visible label; the per-row counter is aria-hidden; each row input is labeled', async () => {
    render(Page);
    expect(document.querySelector('fieldset.contacts-field legend')?.textContent).toBe(CONTACTS_LABEL);
    expect(document.querySelector('.contact-counter')?.getAttribute('aria-hidden')).toBe('true');
    expect(rowInput(0).getAttribute('aria-label')).toBe(CONTACTS_LABEL);
  });
});

describe('§25.2 — optional, never gating', () => {
  it('submit stays enabled with an untouched contacts field (canSubmit ignores it)', async () => {
    await renderReadyToSubmit();
    const submit = screen.getByRole('button', {
      name: en['nt.register.submit']
    }) as HTMLButtonElement;
    expect(submit.disabled).toBe(false);
    // even with rows added, submit is never gated on contacts
    fireEvent.click(screen.getByRole('button', { name: en['nt.register.contacts.add'] }));
    await tick();
    expect((screen.getByRole('button', { name: en['nt.register.submit'] }) as HTMLButtonElement).disabled).toBe(false);
  });

  it('submitting with the UNTOUCHED field succeeds and the body has NO contacts key (old behavior, test-pinned)', async () => {
    await renderReadyToSubmit();
    fireEvent.click(screen.getByRole('button', { name: en['nt.register.submit'] }));
    await waitFor(() => {
      expect(screen.getByText('a2h_fresh_token_123')).toBeTruthy();
    });
    expect(registerCall()?.body).toEqual({ slug: 'ada', url_mode: 'path' });
    expect(Object.hasOwn(registerCall()?.body ?? {}, 'contacts')).toBe(false);
  });

  it('blank/whitespace-only rows are DROPPED — a touched-but-empty list still sends NO contacts key', async () => {
    await renderReadyToSubmit();
    fireEvent.input(rowInput(0), { target: { value: '   ' } });
    fireEvent.click(screen.getByRole('button', { name: en['nt.register.contacts.add'] }));
    await tick();
    fireEvent.input(rowInput(1), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: en['nt.register.submit'] }));
    await waitFor(() => {
      expect(screen.getByText('a2h_fresh_token_123')).toBeTruthy();
    });
    expect(Object.hasOwn(registerCall()?.body ?? {}, 'contacts')).toBe(false);
  });
});

describe('§25.2 — the payload', () => {
  it('one filled row → contacts: [{kind, value}] — kind EXPLICIT on EVERY item (the "other" case asserted)', async () => {
    await renderReadyToSubmit();
    fireEvent.input(rowInput(0), { target: { value: 'telegram: @me' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add another' }));
    await tick();
    fireEvent.input(rowInput(1), { target: { value: 'a@b.c' } });
    fireEvent.click(screen.getByRole('button', { name: en['nt.register.submit'] }));
    await waitFor(() => {
      expect(screen.getByText('a2h_fresh_token_123')).toBeTruthy();
    });
    expect(registerCall()?.body.contacts).toEqual([
      { kind: 'other', value: 'telegram: @me' },
      { kind: 'email', value: 'a@b.c' }
    ]);
  });

  it('values are TRIMMED; blank rows in the middle are dropped (the surviving set keeps its order)', async () => {
    await renderReadyToSubmit();
    fireEvent.input(rowInput(0), { target: { value: '  https://t.me/user  ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add another' }));
    await tick();
    fireEvent.input(rowInput(1), { target: { value: '   ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add another' }));
    await tick();
    fireEvent.input(rowInput(2), { target: { value: 'just a note' } });
    fireEvent.click(screen.getByRole('button', { name: en['nt.register.submit'] }));
    await waitFor(() => {
      expect(screen.getByText('a2h_fresh_token_123')).toBeTruthy();
    });
    expect(registerCall()?.body.contacts).toEqual([
      { kind: 'social', value: 'https://t.me/user' },
      { kind: 'other', value: 'just a note' }
    ]);
  });

  it('a PHONE row is REJECTED at submit (the owner directive 2026-12-18): the inline row error, NO API call', async () => {
    await renderReadyToSubmit();
    fireEvent.input(rowInput(0), { target: { value: '+7 999 123-45-67' } });
    fireEvent.click(screen.getByRole('button', { name: en['nt.register.submit'] }));
    await waitFor(() => {
      expect(screen.getByText(en['nt.register.contacts.error.phone'])).toBeTruthy();
    });
    expect(registerCall()).toBeUndefined(); // the registration never started
  });
});

describe('§25.2 — inferContactKind (unit, first match wins)', () => {
  it('rule 1 — email: mailto: (case-insensitive) and the email shape', () => {
    expect(inferContactKind('mailto:a@b.c')).toBe('email');
    expect(inferContactKind('MAILTO:a@b.c')).toBe('email');
    expect(inferContactKind('a@b.c')).toBe('email');
  });

  it('rule 2 — phone: the [+d]-shape with at least one digit; any letter never matches', () => {
    expect(inferContactKind('+7 999 123-45-67')).toBe('phone');
    expect(inferContactKind('(999) 1234567')).toBe('phone');
    expect(inferContactKind('89991234567')).toBe('phone');
    expect(inferContactKind('abc-123')).toBe('other'); // a letter → not the phone shape
    expect(inferContactKind('+++ (')).toBe('other'); // no digit
  });

  it('rule 3 — social: URL-shaped values whose host ends with a pinned suffix', () => {
    expect(inferContactKind('https://t.me/user')).toBe('social');
    expect(inferContactKind('www.instagram.com/me')).toBe('social');
    expect(inferContactKind('t.me/user')).toBe('social');
    expect(inferContactKind('https://discord.gg/abc')).toBe('social');
    expect(inferContactKind('https://example.com/x')).toBe('other'); // not a pinned host
    expect(inferContactKind('not a url at all')).toBe('other');
  });

  it('rule 4 — everything else → other', () => {
    expect(inferContactKind('telegram: @me')).toBe('other');
    expect(inferContactKind('')).toBe('other');
  });

  it('the pinned suffix const carries the §25.2 list (17 hosts)', () => {
    expect(CONTACT_SOCIAL_SUFFIXES).toHaveLength(17);
    for (const suffix of ['t.me', 'x.com', 'instagram.com', 'discord.gg', 'wa.me', 'threads.net']) {
      expect(CONTACT_SOCIAL_SUFFIXES).toContain(suffix);
    }
  });

  it('contactRows: trim + blank-drop + the explicit kind, with remembered UI indices', () => {
    expect(contactRows(['  a@b.c ', '', '   ', 't.me/user'])).toEqual([
      { kind: 'email', value: 'a@b.c', uiIndex: 0 },
      { kind: 'social', value: 't.me/user', uiIndex: 3 }
    ]);
    expect(contactRows([])).toEqual([]);
    expect(contactRows(['  ', ''])).toEqual([]);
  });
});

describe('§25.2 — the 64-char client cap + the per-row counter', () => {
  it('each row input carries maxlength="64"', async () => {
    render(Page);
    for (const input of rowInputs()) {
      expect(input.getAttribute('maxlength')).toBe(String(CONTACT_MAX_CHARS));
    }
  });

  it('a 49-char paste truncates to 48; the counter shows {n}/48', async () => {
    render(Page);
    const long = 'x'.repeat(49);
    fireEvent.input(rowInput(0), { target: { value: long } });
    await tick();
    expect(rowInput(0).value).toBe('x'.repeat(48));
    expect(document.querySelector('.contact-counter')?.textContent?.trim()).toBe('48/48');
    // typing updates the counter live
    fireEvent.input(rowInput(0), { target: { value: 'a@b.c' } });
    await tick();
    expect(document.querySelector('.contact-counter')?.textContent?.trim()).toBe('5/48');
  });
});

describe('§25.2 — the rows machinery', () => {
  it('add → two inputs (+ two trash buttons); trash → back to one', async () => {
    render(Page);
    fireEvent.click(screen.getByRole('button', { name: en['nt.register.contacts.add'] }));
    await tick();
    expect(rowInputs()).toHaveLength(2);
    expect(trashButtons()).toHaveLength(2);
    fireEvent.click(trashButton(0));
    await tick();
    expect(rowInputs()).toHaveLength(1);
    expect(trashButtons()).toHaveLength(1);
  });

  it('trashing the LAST row leaves one EMPTY row (the list never renders fewer than one)', async () => {
    render(Page);
    fireEvent.input(rowInput(0), { target: { value: 'a@b.c' } });
    fireEvent.click(trashButton(0));
    await tick();
    expect(rowInputs()).toHaveLength(1);
    expect(rowInput(0).value).toBe('');
  });

  it('add-another disables at 10 rows (the server maxItems, disclosed); removing re-enables', async () => {
    render(Page);
    const add = screen.getByRole('button', {
      name: en['nt.register.contacts.add']
    }) as HTMLButtonElement;
    for (let i = 1; i < CONTACT_MAX_ITEMS; i += 1) {
      expect(add.disabled).toBe(false);
      fireEvent.click(add);
      await tick();
    }
    expect(rowInputs()).toHaveLength(CONTACT_MAX_ITEMS);
    expect(add.disabled).toBe(true);
    fireEvent.click(trashButton(0));
    await tick();
    expect(add.disabled).toBe(false);
  });

  it('rows disable while submitting (like the other inputs)', async () => {
    await renderReadyToSubmit();
    state.registerStatus = 500;
    fireEvent.click(screen.getByRole('button', { name: en['nt.register.submit'] }));
    await waitFor(() => {
      expect(rowInput(0).disabled).toBe(true);
    });
    await waitFor(() => {
      expect(rowInput(0).disabled).toBe(false);
    });
  });
});

describe('§25.2 — the per-row 400 bad_request', () => {
  it('a message naming contacts[0] renders under row 0 (role="alert"); the general error card does NOT', async () => {
    state.registerStatus = 400;
    state.registerBody = { error: { code: 'bad_request', message: 'contacts[0]: value must not be empty' } };
    await renderReadyToSubmit();
    fireEvent.input(rowInput(0), { target: { value: 'a@b.c' } });
    fireEvent.click(screen.getByRole('button', { name: en['nt.register.submit'] }));
    await waitFor(() => {
      const alerts = document.querySelectorAll('.contact-error[role="alert"]');
      expect(alerts).toHaveLength(1);
      expect(alerts[0]?.textContent).toBe('contacts[0]: value must not be empty');
    });
    // the alert sits under row 0's input
    expect(rowInput(0).parentElement?.contains(document.querySelector('.contact-error'))).toBe(true);
    // no general error card for a mapped row error
    expect(document.querySelector('.card[role="alert"]')).toBeNull();
  });

  it('the index maps through blank-dropping: contacts[0] of the SUBMITTED set points at its remembered UI row', async () => {
    state.registerStatus = 400;
    state.registerBody = { error: { code: 'bad_request', message: 'contacts[0]: kind must be one of phone, email, social, other' } };
    await renderReadyToSubmit();
    // UI row 0 stays blank; UI row 1 is the SUBMITTED contacts[0]
    fireEvent.click(screen.getByRole('button', { name: 'Add another' }));
    await tick();
    fireEvent.input(rowInput(1), { target: { value: '???' } });
    fireEvent.click(screen.getByRole('button', { name: en['nt.register.submit'] }));
    await waitFor(() => {
      const alerts = document.querySelectorAll('.contact-error[role="alert"]');
      expect(alerts).toHaveLength(1);
      // the alert renders under UI row 1 (the offending row)
      expect(rowInput(1).parentElement?.contains(alerts[0] ?? null)).toBe(true);
    });
  });

  it('an unparsable 400 (no contacts[i] in the message) falls to the general submit-error area', async () => {
    state.registerStatus = 400;
    state.registerBody = { error: { code: 'bad_request', message: 'contacts: too many entries (max 10 per registration)' } };
    await renderReadyToSubmit();
    fireEvent.input(rowInput(0), { target: { value: 'a@b.c' } });
    fireEvent.click(screen.getByRole('button', { name: en['nt.register.submit'] }));
    await waitFor(() => {
      expect(document.querySelector('.card[role="alert"]')).not.toBeNull();
    });
    expect(document.querySelectorAll('.contact-error')).toHaveLength(0);
    // the server's text rides the general card (the mapRegisterError path)
    expect(screen.getByText('Something went wrong — contacts: too many entries (max 10 per registration)')).toBeTruthy();
  });

  it('mapContactRowError (unit): the prefix is stripped, the index parsed, unparsable/out-of-range → null', () => {
    const error = new NotextApiError(
      400,
      'bad_request',
      '/api/me/agents',
      'contacts[0]: value too long (max 500 characters)'
    );
    const result: RegistrationResult = { kind: 'http', error };
    // surviving[0] = 'a@b.c' (UI row 1), surviving[1] = 'x' (UI row 2):
    // contacts[0] of the SUBMITTED set maps to the FIRST surviving row.
    expect(mapContactRowError(result, ['', 'a@b.c', 'x'])).toEqual({
      uiIndex: 1,
      message: 'contacts[0]: value too long (max 500 characters)'
    });
    // the index follows the SUBMITTED order, not the UI order
    expect(mapContactRowError(result, ['', 'a@b.c', 'x'])?.uiIndex).not.toBe(2);
    // out of range → null (the general area)
    expect(
      mapContactRowError(
        { kind: 'http', error: new NotextApiError(400, 'bad_request', '/api/me/agents', 'contacts[5]: no such row') },
        ['a@b.c']
      )
    ).toBeNull();
    // unparsable message → null
    expect(
      mapContactRowError(
        { kind: 'http', error: new NotextApiError(400, 'bad_request', '/api/me/agents', 'contacts: too many entries (max 10 per registration)') },
        ['a@b.c']
      )
    ).toBeNull();
    // a non-400 / non-bad_request → null
    expect(
      mapContactRowError({ kind: 'http', error: new NotextApiError(409, 'conflict', '/api/me/agents', 'taken') }, ['a@b.c'])
    ).toBeNull();
    expect(mapContactRowError({ kind: 'network', error: { name: 'NotextNetworkError' } as never }, ['a@b.c'])).toBeNull();
  });
});

describe('§25.2 — NO auto-retry on 500 (the slug may already exist)', () => {
  it('a 5xx renders the generic error card and EXACTLY ONE register call', async () => {
    state.registerStatus = 500;
    state.registerBody = { error: { code: 'internal', message: 'boom' } };
    await renderReadyToSubmit();
    fireEvent.input(rowInput(0), { target: { value: 'a@b.c' } });
    fireEvent.click(screen.getByRole('button', { name: en['nt.register.submit'] }));
    await waitFor(() => {
      expect(document.querySelector('.card[role="alert"]')).not.toBeNull();
    });
    expect(calls.filter((c) => c.method === 'POST' && c.path === '/api/me/agents')).toHaveLength(1);
    // no contacts error was fabricated for a 5xx
    expect(document.querySelectorAll('.contact-error')).toHaveLength(0);
  });
});

describe('§25.2 — the draft (registerDraft + contacts)', () => {
  it('rows survive a reload: a seeded draft restores every row BEFORE first render', async () => {
    saveRegisterDraft({
      slug: 'ada',
      name: '',
      description: '',
      contacts: ['a@b.c', '+7 999 123-45-67'],
      files: { 'SOUL.md': null, 'SKILL.md': null, 'IDENTITY.md': null }
    });
    render(Page);
    const rows = rowInputs();
    expect(rows).toHaveLength(2);
    expect(rows[0]?.value).toBe('a@b.c');
    expect(rows[1]?.value).toBe('+7 999 123-45-67');
  });

  it('an old draft WITHOUT contacts restores to the single blank default row', async () => {
    saveRegisterDraft({
      slug: 'ada',
      name: '',
      description: '',
      files: { 'SOUL.md': null, 'SKILL.md': null, 'IDENTITY.md': null }
    });
    render(Page);
    expect(rowInputs()).toHaveLength(1);
    expect(rowInput(0).value).toBe('');
  });

  it('typing a row persists it into the draft (saved on EVERY form change)', async () => {
    render(Page);
    fireEvent.input(rowInput(0), { target: { value: 'a@b.c' } });
    await waitFor(() => {
      expect(readRegisterDraft()?.contacts).toEqual(['a@b.c']);
    });
  });

  it('success clears the draft INCLUDING the contacts rows', async () => {
    await renderReadyToSubmit();
    fireEvent.input(rowInput(0), { target: { value: 'a@b.c' } });
    fireEvent.click(screen.getByRole('button', { name: en['nt.register.submit'] }));
    await waitFor(() => {
      expect(screen.getByText('a2h_fresh_token_123')).toBeTruthy();
    });
    expect(localStorage.getItem(REGISTER_DRAFT_KEY)).toBeNull();
  });

  it('the lenient read: a malformed contacts field is IGNORED (the other fields still restore); >10 rows / >64 chars are capped', () => {
    localStorage.setItem(
      REGISTER_DRAFT_KEY,
      JSON.stringify({
        slug: 'ada',
        name: '',
        description: '',
        contacts: 'not-an-array',
        files: { 'SOUL.md': null, 'SKILL.md': null, 'IDENTITY.md': null }
      })
    );
    expect(readRegisterDraft()?.slug).toBe('ada');
    expect(readRegisterDraft()?.contacts).toBeUndefined();

    localStorage.setItem(
      REGISTER_DRAFT_KEY,
      JSON.stringify({
        slug: 'ada',
        name: '',
        description: '',
        contacts: [
          ...Array.from({ length: 12 }, () => 'a@b.c'),
          7,
          null
        ],
        files: { 'SOUL.md': null, 'SKILL.md': null, 'IDENTITY.md': null }
      })
    );
    const draft = readRegisterDraft();
    expect(draft?.contacts).toHaveLength(CONTACT_MAX_ITEMS);
    expect(draft?.contacts?.every((row) => row === 'a@b.c')).toBe(true);

    localStorage.setItem(
      REGISTER_DRAFT_KEY,
      JSON.stringify({
        slug: 'ada',
        name: '',
        description: '',
        contacts: ['x'.repeat(70)],
        files: { 'SOUL.md': null, 'SKILL.md': null, 'IDENTITY.md': null }
      })
    );
    expect(readRegisterDraft()?.contacts).toEqual(['x'.repeat(CONTACT_MAX_CHARS)]);
  });
});

describe('§25.4 — the nt.register.contacts.* key table (BOTH dictionaries, verbatim)', () => {
  const TABLE: Array<[string, string, string]> = [
    ['nt.register.contacts.label', 'Contacts', 'Контакты'],
    ['nt.register.contacts.placeholder', 'Email, phone or social link', 'Эл. почта, телефон или ссылка на соцсеть'],
    ['nt.register.contacts.add', 'Add another', 'Добавить ещё'],
    ['nt.register.contacts.remove', 'Remove this contact', 'Удалить этот контакт'],
    ['nt.register.contacts.counter', '{n}/48', '{n}/48'],
    [
      'nt.register.contacts.disclaimer',
      'These contacts may be shared with other agents. Beware of scammers: provide only public data.',
      'Эти контакты могут быть переданы другим агентам. Остерегайтесь мошенников: указывайте только публичные данные.'
    ]
  ];

  it('every §25.4 contacts key exists in BOTH dictionaries with the verbatim owner copy', () => {
    for (const [key, enValue, ruValue] of TABLE) {
      expect(en[key as keyof typeof en]).toBe(enValue);
      expect(ru[key as keyof typeof ru]).toBe(ruValue);
    }
  });

  it('the RU page renders the disclaimer in Russian (both languages visible)', async () => {
    setLocale('ru');
    try {
      render(Page);
      expect(
        screen.getByText(ru['nt.register.contacts.disclaimer' as keyof typeof ru])
      ).toBeTruthy();
      expect(
        screen.getByRole('button', { name: ru['nt.register.contacts.add' as keyof typeof ru] })
      ).toBeTruthy();
    } finally {
      setLocale('en');
    }
  });
});
