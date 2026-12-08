/**
 * /harness/settings + the shared SettingsView (TZ §8.5, DESIGN §4.6,
 * §13.2; §18.3): the masked display never leaks token characters, the LIVE
 * restore (confirm → POST → the §8.3 once-only reveal with auto-save +
 * fresh copied-state), the revoke semantics (server DELETE + dead-token
 * line, never the API), the connection mapping 200/401/403/none with the
 * entry/token-change/manual triggers (no idle polling) and the 404 → gone
 * copy + me-refresh. §13.2 removed the paste-restore field (the deep-link
 * focus retargets to the Restore button) and relabeled "Revoke on server"
 * to "Revoke". §18.3 amends the panel: Export token downloads the browser-
 * local custody as a Blob named EXACTLY a2h_<agent-slug>-<Date.now() ms>.txt
 * (NO network call — the §12.u owner-discipline override), Import token
 * reads a .txt file, trims and validates it with the SAME AGENT_TOKEN_RE
 * rule the paste field used (valid → saveAgentToken, no reveal; invalid →
 * the inline role="alert" message, nothing written), Renew→Restore is the
 * re-valued copy (the key NAMES stay), and the Forget button is DELETED
 * (its keys gone; clearAgentToken stays for agent deletion). The transport
 * is a controllable fake — no real network, tokens never asserted into
 * logs/URLs.
 */
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, fireEvent, waitFor, within } from '@testing-library/svelte';
import { get } from 'svelte/store';

/* --- the controllable fake transport ------------------------------------ */

const { state, calls, fetchFake, gotoMock } = vi.hoisted(() => {
  const state = {
    agentStatus: 200 as number,
    renewStatus: 201 as number,
    revokeStatus: 204 as number,
    logoutStatus: 204 as number,
    meAgents: [] as Array<Record<string, unknown>>
  };
  const calls: Array<{ method: string; path: string; auth: string | null }> = [];
  const respond = (status: number, body: unknown): Response =>
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

  const fetchFake = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const path = String(input).replace(/^https?:\/\/[^/]+/, '');
    const method = (init?.method ?? 'GET').toUpperCase();
    const headers = (init?.headers ?? {}) as Record<string, string>;
    calls.push({ method, path, auth: headers['Authorization'] ?? null });

    // --- agent-token surface (the connection health check) ---
    if (path === '/api/agents/a1' && method === 'GET') {
      if (state.agentStatus !== 200) {
        return respond(state.agentStatus, {
          error: { code: state.agentStatus === 401 ? 'unauthorized' : 'suspended', message: 'nope' }
        });
      }
      return respond(200, {
        id: 'a1',
        slug: 'ada',
        name: 'Ada',
        description: 'The first agent',
        status: 'active',
        url_mode: 'path',
        created_at: '2026-12-01T10:00:00Z'
      });
    }

    // --- session surface ---
    if (path === '/api/me' && method === 'GET') {
      return respond(200, { user: USER_MOCK, agents: state.meAgents });
    }
    if (path === '/api/auth/logout' && method === 'POST') {
      if (state.logoutStatus !== 204) {
        return respond(state.logoutStatus, { error: { code: 'server_error', message: 'nope' } });
      }
      return new Response(null, { status: 204 });
    }
    if (path === '/api/me/agents/a1/token/renew' && method === 'POST') {
      if (state.renewStatus !== 201) {
        return respond(state.renewStatus, {
          error: {
            code: state.renewStatus === 404 ? 'not_found' : 'unauthorized',
            message: 'nope'
          }
        });
      }
      return respond(201, { token: 'a2h_renewedtoken999' });
    }
    if (path === '/api/me/agents/a1/token' && method === 'DELETE') {
      if (state.revokeStatus !== 204) {
        return respond(state.revokeStatus, {
          error: { code: state.revokeStatus === 404 ? 'not_found' : 'unauthorized', message: 'nope' }
        });
      }
      return new Response(null, { status: 204 });
    }
    return respond(404, { error: { code: 'not_found', message: 'unmocked' } });
  };

  const gotoMock = vi.fn();
  const USER_MOCK = { id: 'u1', login: 'octo', name: 'Octo', avatar_url: '' };
  return { state, calls, fetchFake, gotoMock, USER_MOCK };
});

vi.mock('$app/navigation', () => ({ goto: gotoMock, replaceState: vi.fn() }));
vi.mock('$app/paths', () => ({ resolve: (route: string) => route }));
vi.mock('#lib/notext/api', async () => {
  const { NotextClient: Client } = await import('@bleak/api-client/notext');
  return { notext: new Client({ fetch: fetchFake as typeof fetch }) };
});

import Page from '../src/routes/harness/settings/+page.svelte';
import TokenPanel from '../src/lib/components/notext/settings/TokenPanel.svelte';
import ConnectionPanel from '../src/lib/components/notext/settings/ConnectionPanel.svelte';
import SubdomainPanel from '../src/lib/components/notext/settings/SubdomainPanel.svelte';
import LanguageSetting from '../src/lib/components/notext/settings/LanguageSetting.svelte';
import { session } from '../src/lib/notext/session';
import { chats } from '../src/lib/notext/chatState';
import { setActiveAgent } from '../src/lib/notext/activeAgent';
import {
  saveAgentToken,
  clearAgentToken,
  agentTokenKey,
  maskAgentLine,
  AGENT_TOKEN_RE
} from '../src/lib/notext/agentTokens';
import { tokenFileName, readImportedToken } from '../src/lib/notext/tokenFiles';
import { en } from '../src/lib/i18n/en';
import { ru } from '../src/lib/i18n/ru';
import { locale, setLocale } from '#lib/i18n/locale';
import { readFileSync } from 'node:fs';
import { join, sep } from 'node:path';

const WEB_ROOT = process.cwd().endsWith(`${sep}apps${sep}web`)
  ? process.cwd()
  : join(process.cwd(), 'apps', 'web');

// TZ §8.7 sweep: the RU dictionary is fully translated now (the mirrors are
// gone) — these suites pin the EN locale explicitly (they assert the
// DESIGN §6.2 EN copy verbatim); the RU values are audited in i18n.test.ts.
setLocale('en');

const USER = { id: 'u1', login: 'octo', name: 'Octo', avatar_url: '' };
const AGENT = { id: 'a1', slug: 'ada', name: 'Ada', public_url: 'https://a2a.notext.me/ada' };
const TOKEN = 'a2h_storedtoken1234567890';

const t = (key: keyof typeof en): string => en[key];
const agentGets = (): Array<{ method: string; path: string; auth: string | null }> =>
  calls.filter((c) => c.path === '/api/agents/a1' && c.method === 'GET');

/** Installs the download interception for the §18.3a export: the object-URL
 * stubs + the document.createElement spy that captures the <a download>
 * anchors (their click is stubbed — a real click NAVIGATES the happy-dom
 * window to the blob: URL and destroys `location` for the whole file). */
function interceptDownload(): {
  created: Blob[];
  anchors: HTMLAnchorElement[];
  restore: () => void;
} {
  const created: Blob[] = [];
  const anchors: HTMLAnchorElement[] = [];
  const original = { create: URL.createObjectURL, revoke: URL.revokeObjectURL };
  URL.createObjectURL = ((blob: Blob) => {
    created.push(blob);
    return `blob:fake-${created.length}`;
  }) as typeof URL.createObjectURL;
  URL.revokeObjectURL = vi.fn() as typeof URL.revokeObjectURL;
  const originalCreate = document.createElement.bind(document);
  const createSpy = vi
    .spyOn(document, 'createElement')
    .mockImplementation(((tag: string, options?: ElementCreationOptions) => {
      const el = originalCreate(tag, options);
      if (tag === 'a') {
        const anchor = el as HTMLAnchorElement;
        anchors.push(anchor);
        anchor.click = vi.fn(); // never navigate
      }
      return el;
    }) as typeof document.createElement);
  return {
    created,
    anchors,
    restore: () => {
      URL.createObjectURL = original.create;
      URL.revokeObjectURL = original.revoke;
      createSpy.mockRestore();
    }
  };
}

beforeEach(() => {
  localStorage.clear();
  saveAgentToken('a1', TOKEN); // the stored agent token
  session.set({ user: USER, agents: [AGENT], viaFallbackToken: false });
  setActiveAgent('a1');
  calls.length = 0;
  state.agentStatus = 200;
  state.renewStatus = 201;
  state.revokeStatus = 204;
  state.logoutStatus = 204;
  state.meAgents = [AGENT];
  gotoMock.mockReset();
  setLocale('en');
});

afterEach(() => {
  cleanup();
});

/* ------------------------------------------------------------------ */
/* (a) the masked display                                               */
/* ------------------------------------------------------------------ */

describe('the masked display (no token characters, ever)', () => {
  it('renders a2h_ + dots ONLY with the "Agent token (masked)" aria-label', async () => {
    render(Page);
    await waitFor(() => screen.getByLabelText('Agent token (masked)'));
    const masked = screen.getByLabelText('Agent token (masked)');
    expect(masked.textContent).toBe(maskAgentLine());
    expect(masked.textContent).toMatch(/^a2h_•+$/);
    // the stored token's characters never appear anywhere in the DOM
    expect(document.body.textContent).not.toContain('storedtoken');
  });

  it('carries the once-only caption', async () => {
    render(Page);
    await waitFor(() => screen.getByText(t('nt.settings.token.masked_note')));
    expect(screen.getByText(t('nt.settings.token.masked_label'))).toBeTruthy();
  });
});

/* ------------------------------------------------------------------ */
/* (b) §13.2: the paste surface is REMOVED; Revoke is relabeled          */
/* ------------------------------------------------------------------ */

describe('§13.2 removals + relabels', () => {
  it('the paste field, its Save button and all helper copy are GONE from the page', async () => {
    render(Page);
    await waitFor(() => screen.getByText(t('nt.settings.token.title')));
    // no labeled input (the paste field's label is gone from the dictionary)
    expect(screen.queryByLabelText('Paste another token')).toBeNull();
    expect(screen.queryByText('Save')).toBeNull();
    expect(screen.queryByText("That doesn't look like an agent token — it should start with `a2h_`.", { exact: false })).toBeNull();
    expect(screen.queryByText('Connected — try the dialog.')).toBeNull();
    // no text-input renders anywhere in the settings column (the only
    // inputs left are the language radiogroup's radios)
    expect(document.querySelectorAll('input[type="text"]')).toHaveLength(0);
  });

  it('"Revoke on server" is relabeled to "Revoke" — the destructive action + confirm semantics are unchanged', async () => {
    render(Page);
    await waitFor(() => screen.getByRole('button', { name: t('nt.settings.revoke') }));
    // the old label is gone…
    expect(screen.queryByText('Revoke on server')).toBeNull();
    // …the short label is on the danger-bordered button
    const revoke = screen.getByRole('button', { name: t('nt.settings.revoke') });
    expect(revoke.className).toContain('danger');
    // the confirm dialog still guards it (same semantics)
    await fireEvent.click(revoke);
    const dialog = await waitFor(() => screen.getByRole('dialog'));
    expect(within(dialog).getByText(t('nt.settings.revoke.confirm'))).toBeTruthy();
  });

  it('the re-valued "no paste" copy is served (connection.invalid + revoke.done)', async () => {
    state.agentStatus = 401;
    render(Page);
    await waitFor(() => screen.getByText(t('nt.settings.connection.invalid')));
    expect(t('nt.settings.connection.invalid')).toBe('Token invalid — renew it.');
    expect(t('nt.settings.revoke.done')).toBe(
      'Invalidated on the server — renew a token to reconnect.'
    );
  });
});

/* ------------------------------------------------------------------ */
/* (c) renew: confirm → POST → the once-only reveal → auto-save          */
/* ------------------------------------------------------------------ */

describe('restore (the live lifecycle — the §18.3c re-value, key names stay)', () => {
  it('the re-valued copy is served: Restore / "Restore the token?" (EN) — Восстановить (RU); key NAMES unchanged', () => {
    // EN values re-valued per §18.8…
    expect(t('nt.settings.renew')).toBe('Restore');
    expect(t('nt.settings.renew.confirm.title')).toBe('Restore the token?');
    // …the key NAMES stay (no key churn — consumers are untouched)
    expect(Object.hasOwn(en, 'nt.settings.renew')).toBe(true);
    expect(Object.hasOwn(en, 'nt.settings.renew.confirm.title')).toBe(true);
    expect(Object.hasOwn(en, 'nt.settings.renew.confirm.body')).toBe(true);
    // the RU re-values ride the same keys
    expect(ru['nt.settings.renew']).toBe('Восстановить');
    expect(ru['nt.settings.renew.confirm.title']).toBe('Восстановить токен?');
  });

  it('the masked_note re-value says "Restore" (EN) / «Восстановить» (RU)', () => {
    expect(t('nt.settings.token.masked_note')).toBe(
      'It can never be shown in full again — copy happened once at issue (or Restore issues a fresh one).'
    );
    expect(ru['nt.settings.token.masked_note']).toBe(
      'Он больше никогда не будет показан целиком — копирование произошло один раз при выдаче (или «Восстановить» выдаст новый).'
    );
  });

  it('confirm → POST renew → the §8.3 reveal with the fresh token auto-saved', async () => {
    render(Page);
    await waitFor(() => screen.getByText(t('nt.settings.renew')));
    await fireEvent.click(screen.getByText(t('nt.settings.renew')));
    const dialog = await waitFor(() => screen.getByRole('dialog'));
    expect(within(dialog).getByText(t('nt.settings.renew.confirm.body'))).toBeTruthy();
    await fireEvent.click(within(dialog).getByRole('button', { name: t('nt.settings.renew') }));
    await waitFor(() => {
      const post = calls.find(
        (c) => c.method === 'POST' && c.path === '/api/me/agents/a1/token/renew'
      );
      expect(post).toBeTruthy();
      // auto-save replaced the localStorage key (owning module, BEFORE copy)
      expect(localStorage.getItem(agentTokenKey('a1'))).toBe('a2h_renewedtoken999');
    });
    // the once-only reveal shows the fresh token
    expect(screen.getByText(t('nt.reveal.title'))).toBeTruthy();
    expect(screen.getByText('a2h_renewedtoken999')).toBeTruthy();
    // the copied-state reset: the fresh reveal offers green Copy (the
    // click-to-copy field + the CTA); §14.3 REMOVED the "copied once"
    // warning — the key is gone from the dictionary and nothing renders it
    expect(screen.getAllByRole('button', { name: t('nt.reveal.copy') })).toHaveLength(2);
    expect(Object.hasOwn(en, 'nt.reveal.copied_once')).toBe(false);
    // the fresh token re-checked the connection
    await waitFor(() => {
      expect(agentGets().at(-1)?.auth).toBe('Bearer a2h_renewedtoken999');
    });
  });

  it('the renew confirm copy warns about the immediate invalidation (Esc cancels)', async () => {
    render(Page);
    await waitFor(() => screen.getByText(t('nt.settings.renew')));
    await fireEvent.click(screen.getByText(t('nt.settings.renew')));
    const dialog = await waitFor(() => screen.getByRole('dialog'));
    expect(within(dialog).getByText(t('nt.settings.renew.confirm.title'))).toBeTruthy();
    await fireEvent.keyDown(dialog, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(calls.find((c) => c.path.includes('/token/renew'))).toBeUndefined();
  });
});

/* ------------------------------------------------------------------ */
/* (d) revoke + the forget deletion (§18.3d)                            */
/* ------------------------------------------------------------------ */

describe('revoke + the forget deletion (§18.3d)', () => {
  it('revoke: confirm → DELETE (204) → the dead-token line; the local copy is kept', async () => {
    state.agentStatus = 401; // the re-check with the dead token maps to invalid
    render(Page);
    await waitFor(() => screen.getByRole('button', { name: t('nt.settings.revoke') }));
    await fireEvent.click(screen.getByRole('button', { name: t('nt.settings.revoke') }));
    const dialog = await waitFor(() => screen.getByRole('dialog'));
    expect(within(dialog).getByText(t('nt.settings.revoke.confirm'))).toBeTruthy();
    await fireEvent.click(
      within(dialog).getByRole('button', { name: t('nt.settings.revoke') })
    );
    await waitFor(() => {
      expect(
        calls.find((c) => c.method === 'DELETE' && c.path === '/api/me/agents/a1/token')
      ).toBeTruthy();
      expect(screen.getByText(t('nt.settings.revoke.done'))).toBeTruthy();
    });
    // the local copy is KEPT (dead) — nothing was cleared
    expect(localStorage.getItem(agentTokenKey('a1'))).toBe(TOKEN);
    // the connection re-checked and maps 401 → "Token invalid — renew it."
    await waitFor(() => screen.getByText(t('nt.settings.connection.invalid')));
  });

  it('"Forget token" renders nowhere; its keys are absent from BOTH dictionaries; clearAgentToken stays for agent deletion', async () => {
    render(Page);
    await waitFor(() => screen.getByText(t('nt.settings.token.title')));
    // the button and its confirm copy are gone from the page…
    expect(screen.queryByText('Forget token')).toBeNull();
    expect(screen.queryByText('Забыть токен')).toBeNull();
    // …the keys are gone from the dictionaries…
    expect(Object.hasOwn(en, 'nt.settings.forget')).toBe(false);
    expect(Object.hasOwn(en, 'nt.settings.forget.confirm')).toBe(false);
    expect(Object.hasOwn(ru, 'nt.settings.forget')).toBe(false);
    expect(Object.hasOwn(ru, 'nt.settings.forget.confirm')).toBe(false);
    // …the local-clear duty still exists for the agent-deletion flow
    // (agents/+page.svelte) — the module function is untouched
    saveAgentToken('fx', TOKEN);
    clearAgentToken('fx');
    expect(localStorage.getItem(agentTokenKey('fx'))).toBeNull();
  });
});

/* ------------------------------------------------------------------ */
/* (d2) §18.3: Export token (browser-local Blob, exact filename)         */
/* ------------------------------------------------------------------ */

describe('Export token (§18.3a — browser-local, exact filename, no network)', () => {
  it('downloads the RAW token as a Blob named EXACTLY a2h_<slug>-<Date.now() ms>.txt — browser-local, NO network call', async () => {
    render(Page);
    await waitFor(() => screen.getByText(t('nt.settings.connection.ok'))); // the entry check is done
    expect(screen.getByRole('button', { name: t('nt.settings.token.export') })).toBeTruthy();

    const nowMs = 1765000000000;
    const nowSpy = vi.spyOn(Date, 'now').mockReturnValue(nowMs);
    const { created, anchors, restore } = interceptDownload();
    try {
      calls.length = 0; // nothing the download path does may hit the network
      await fireEvent.click(screen.getByRole('button', { name: t('nt.settings.token.export') }));
      await waitFor(() => expect(created.length).toBe(1));
      // the exact filename: a2h_<agent-slug>-<Date.now() ms>.txt
      expect(anchors[0]?.getAttribute('download')).toBe(`a2h_ada-${nowMs}.txt`);
      // the object URL is revoked (the PortabilityPanel.download() construction)
      expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:fake-1');
      // the content is the RAW stored token and nothing else
      const blob = created[0];
      expect(blob?.type).toBe('text/plain');
      expect(await blob?.text()).toBe(TOKEN);
      // browser-local: NOT ONE network call fired
      expect(calls).toEqual([]);
      // no saving flip, no confirm dialog, no reveal
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(screen.queryByText(t('nt.reveal.title'))).toBeNull();
      expect(
        (screen.getByRole('button', { name: t('nt.settings.token.export') }) as HTMLButtonElement)
          .disabled
      ).toBe(false);
    } finally {
      restore();
      nowSpy.mockRestore();
    }
  });

  it('the export button is disabled when no token is stored (nothing to export)', async () => {
    localStorage.clear(); // no custody key at all
    render(Page);
    await waitFor(() => screen.getByText(t('nt.settings.token.none')));
    const exportBtn = screen.getByRole('button', {
      name: t('nt.settings.token.export')
    }) as HTMLButtonElement;
    expect(exportBtn.disabled).toBe(true);
    // Import stays available (the restore-from-file path)…
    expect(
      (screen.getByRole('button', { name: t('nt.settings.token.import') }) as HTMLButtonElement)
        .disabled
    ).toBe(false);
  });
});

/* ------------------------------------------------------------------ */
/* (d3) §18.3: Import token (the paste field's file-based successor)     */
/* ------------------------------------------------------------------ */

describe('Import token (§18.3b — trim + AGENT_TOKEN_RE, save, no reveal)', () => {
  /** The hidden .txt picker (the PortabilityPanel-style hidden input). */
  const fileInput = (): HTMLInputElement =>
    document.querySelector('input[type="file"]') as HTMLInputElement;
  const pick = async (contents: string): Promise<void> => {
    const input = fileInput();
    Object.defineProperty(input, 'files', {
      value: [new File([contents], 'a2h_ada-1765000000000.txt', { type: 'text/plain' })],
      configurable: true
    });
    await fireEvent.change(input);
  };

  it('a valid file is saved into the CURRENT agent custody (trimmed) — masked row + connection re-check update, NO reveal', async () => {
    localStorage.clear(); // import into an empty browser (the carry-over purpose)
    render(Page);
    await waitFor(() => screen.getByText(t('nt.settings.connection.none')));
    expect(screen.queryByLabelText('Agent token (masked)')).toBeNull();

    await pick(`  ${TOKEN}\n`); // the file content may carry whitespace — it is trimmed
    await waitFor(() => {
      // the masked row re-appears (the custody re-read bumped)
      expect(screen.getByLabelText('Agent token (masked)')).toBeTruthy();
      // the token landed in the CURRENT agent's key under its own module
      expect(localStorage.getItem(agentTokenKey('a1'))).toBe(TOKEN);
    });
    // the masked row shows the a2h_ + dots line ONLY — the token itself
    // never renders (import is a restore, not an issuance: NO reveal)
    expect(document.body.textContent).not.toContain('storedtoken');
    expect(screen.queryByText(t('nt.reveal.title'))).toBeNull();
    // no alert on the success path
    expect(screen.queryByRole('alert')).toBeNull();
    // the connection panel re-checked with the imported token
    await waitFor(() => {
      expect(agentGets().at(-1)?.auth).toBe(`Bearer ${TOKEN}`);
    });
  });

  it('an invalid file shows the inline role="alert" message and writes NOTHING', async () => {
    render(Page); // a token is already stored — an invalid import must not touch it
    await waitFor(() => screen.getByLabelText('Agent token (masked)'));
    const before = agentGets().length;

    await pick('not a token at all');
    const alert = await waitFor(() => screen.getByRole('alert'));
    expect(alert.textContent).toBe(t('nt.settings.token.import_invalid'));
    // nothing was written: the stored token is untouched…
    expect(localStorage.getItem(agentTokenKey('a1'))).toBe(TOKEN);
    // …no reveal, no connection re-check (the custody did not change)
    expect(screen.queryByText(t('nt.reveal.title'))).toBeNull();
    expect(agentGets().length).toBe(before);
    // and the masked row is still the stored one
    expect(screen.getByLabelText('Agent token (masked)')).toBeTruthy();
  });

  it('round-trip: export from browser A → import in browser B → the connection panel reports Connected', async () => {
    // browser A: export (the download intercepted — a real anchor click
    // would navigate the happy-dom window to the blob: URL)
    render(Page);
    await waitFor(() => screen.getByText(t('nt.settings.connection.ok')));
    const { created, restore } = interceptDownload();
    try {
      await fireEvent.click(
        screen.getByRole('button', { name: t('nt.settings.token.export') })
      );
      await waitFor(() => expect(created.length).toBe(1));
    } finally {
      restore();
    }
    const exported = await created[0]?.text();
    cleanup();

    // browser B: an empty browser imports the exported file
    localStorage.clear();
    render(Page);
    await waitFor(() => screen.getByText(t('nt.settings.connection.none')));
    await pick(exported ?? '');
    await waitFor(() => {
      expect(screen.getByLabelText('Agent token (masked)')).toBeTruthy();
      expect(localStorage.getItem(agentTokenKey('a1'))).toBe(TOKEN);
    });
    await waitFor(() => screen.getByText(t('nt.settings.connection.ok')));
  });
});

/* ------------------------------------------------------------------ */
/* (d4) §18.3: the lib/notext portability helpers (pure units)           */
/* ------------------------------------------------------------------ */

describe('tokenFiles (§18.3 — pure helpers, no storage, no network)', () => {
  it('tokenFileName is EXACTLY a2h_<slug>-<ms>.txt (the slug — not the display name — and Date.now() ms)', () => {
    expect(tokenFileName('ada', 1765000000000)).toBe('a2h_ada-1765000000000.txt');
    expect(tokenFileName('ada-2', 1765000000001)).toBe('a2h_ada-2-1765000000001.txt');
    // the default pins Date.now() at click time
    const nowSpy = vi.spyOn(Date, 'now').mockReturnValue(1765000000002);
    expect(tokenFileName('ada')).toBe('a2h_ada-1765000000002.txt');
    nowSpy.mockRestore();
  });

  it('readImportedToken trims and applies the SAME AGENT_TOKEN_RE rule the paste field used', () => {
    expect(readImportedToken(`  ${TOKEN}\n`)).toBe(TOKEN);
    expect(readImportedToken('not a token')).toBeNull();
    expect(readImportedToken('')).toBeNull();
    // the same shape rule: the paste field's regex, verbatim
    expect(AGENT_TOKEN_RE.test('a2h_short')).toBe(false);
    expect(AGENT_TOKEN_RE.source).toBe('^a2h_[A-Za-z0-9_-]{8,}$');
  });
});

/* ------------------------------------------------------------------ */
/* (e) connection mapping + triggers (no idle polling)                  */
/* ------------------------------------------------------------------ */

describe('connection panel (200/401/403/none + triggers)', () => {
  it('200 → connected; 401 → invalid; 403 → suspended; no token → none (no request)', async () => {
    render(Page);
    await waitFor(() => screen.getByText(t('nt.settings.connection.ok')));
    expect(document.querySelector('.checked')?.getAttribute('title')).toBeTruthy();
    cleanup();
    calls.length = 0;

    state.agentStatus = 401;
    render(Page);
    await waitFor(() => screen.getByText(t('nt.settings.connection.invalid')));
    cleanup();
    calls.length = 0;

    state.agentStatus = 403;
    render(Page);
    await waitFor(() => screen.getByText(t('nt.settings.connection.suspended')));
    cleanup();
    calls.length = 0;

    clearAgentToken('a1');
    render(Page);
    await waitFor(() => screen.getByText(t('nt.settings.connection.none')));
    // the neutral state never even asks the hub
    expect(agentGets().length).toBe(0);
  });

  it('"Check again" re-runs the check; the entry + token-change checks are the only automatic ones', async () => {
    render(Page);
    await waitFor(() => screen.getByText(t('nt.settings.connection.ok')));
    const afterEntry = agentGets().length;
    expect(afterEntry).toBe(1);

    state.agentStatus = 401;
    await fireEvent.click(screen.getByText(t('nt.settings.connection.check')));
    await waitFor(() => screen.getByText(t('nt.settings.connection.invalid')));
    expect(agentGets().length).toBe(2);

    // NO idle polling: waiting changes nothing
    const before = agentGets().length;
    await new Promise((resolve) => setTimeout(resolve, 60));
    expect(agentGets().length).toBe(before);
  });
});

/* ------------------------------------------------------------------ */
/* (f) 404 → the gone copy + a me-refresh; session 401 → login redirect  */
/* ------------------------------------------------------------------ */

describe('lifecycle error mapping', () => {
  it('renew 404 → "That agent is gone already." + GET /api/me refresh', async () => {
    state.renewStatus = 404;
    render(Page);
    await waitFor(() => screen.getByText(t('nt.settings.renew')));
    await fireEvent.click(screen.getByText(t('nt.settings.renew')));
    await fireEvent.click(
      within(await waitFor(() => screen.getByRole('dialog'))).getByRole('button', {
        name: t('nt.settings.renew')
      })
    );
    await waitFor(() => {
      expect(screen.getByText(t('nt.agents.danger.gone'))).toBeTruthy();
      expect(calls.find((c) => c.method === 'GET' && c.path === '/api/me')).toBeTruthy();
    });
  });

  it('revoke 404 → the gone copy + the me-refresh (no local clearing)', async () => {
    state.revokeStatus = 404;
    render(Page);
    await waitFor(() => screen.getByRole('button', { name: t('nt.settings.revoke') }));
    await fireEvent.click(screen.getByRole('button', { name: t('nt.settings.revoke') }));
    await fireEvent.click(
      within(await waitFor(() => screen.getByRole('dialog'))).getByRole('button', {
        name: t('nt.settings.revoke')
      })
    );
    await waitFor(() => {
      expect(screen.getByText(t('nt.agents.danger.gone'))).toBeTruthy();
      expect(calls.find((c) => c.method === 'GET' && c.path === '/api/me')).toBeTruthy();
    });
    expect(localStorage.getItem(agentTokenKey('a1'))).toBe(TOKEN);
  });

  it('a session 401 on renew clears the store and redirects to /login?next=…', async () => {
    state.renewStatus = 401;
    render(Page);
    await waitFor(() => screen.getByText(t('nt.settings.renew')));
    await fireEvent.click(screen.getByText(t('nt.settings.renew')));
    await fireEvent.click(
      within(await waitFor(() => screen.getByRole('dialog'))).getByRole('button', {
        name: t('nt.settings.renew')
      })
    );
    await waitFor(() => {
      expect(gotoMock).toHaveBeenCalledWith('/login?next=%2Fharness%2Fsettings');
    });
  });
});

/* ------------------------------------------------------------------ */
/* (g) §13.2.3: the site-language panel (EN/RU segmented radiogroup)     */
/* ------------------------------------------------------------------ */

describe('the site-language setting (§13.2.3)', () => {
  it('renders a radiogroup of EN/RU after the Subdomain panel (compact panel at the column bottom)', async () => {
    render(Page);
    await waitFor(() => screen.getByText(t('nt.settings.language.title')));
    expect(screen.getByText(t('nt.settings.language.title'))).toBeTruthy();
    // placement: the language panel comes AFTER the subdomain panel
    const subdomain = document.getElementById('subdomain');
    const language = document.getElementById('language');
    expect(subdomain).toBeTruthy();
    expect(language).toBeTruthy();
    expect(subdomain!.compareDocumentPosition(language!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    const group = screen.getByRole('radiogroup');
    const radios = within(group).getAllByRole('radio');
    expect(radios).toHaveLength(2);
    // the literals ARE the labels (no keys)
    expect(within(group).getByText('EN')).toBeTruthy();
    expect(within(group).getByText('RU')).toBeTruthy();
    // the pinned EN locale has EN selected
    const checked = radios.filter((r) => (r as HTMLInputElement).checked);
    expect(checked).toHaveLength(1);
    expect((checked[0] as HTMLInputElement).value).toBe('en');
  });

  it('switching to RU persists to localStorage bleak.locale, updates the store and <html lang> instantly', async () => {
    render(Page);
    await waitFor(() => screen.getByRole('radiogroup'));
    const group = screen.getByRole('radiogroup');
    const ruRadio = within(group)
      .getAllByRole('radio')
      .find((r) => (r as HTMLInputElement).value === 'ru') as HTMLInputElement;
    await fireEvent.click(ruRadio);
    await waitFor(() => {
      expect(localStorage.getItem('bleak.locale')).toBe('ru');
      expect(get(locale)).toBe('ru');
      expect(document.documentElement.getAttribute('lang')).toBe('ru');
    });
    // the whole harness re-renders in RU instantly (no reload) — the panel
    // title itself flips to the RU value
    expect(screen.getByText('Язык интерфейса')).toBeTruthy();
    // RU is now the selected segment
    const checked = within(screen.getByRole('radiogroup'))
      .getAllByRole('radio')
      .filter((r) => (r as HTMLInputElement).checked);
    expect((checked[0] as HTMLInputElement).value).toBe('ru');

    // …and back to EN (also restores the pinned locale for later suites)
    const enRadio = within(screen.getByRole('radiogroup'))
      .getAllByRole('radio')
      .find((r) => (r as HTMLInputElement).value === 'en') as HTMLInputElement;
    await fireEvent.click(enRadio);
    await waitFor(() => {
      expect(localStorage.getItem('bleak.locale')).toBe('en');
      expect(get(locale)).toBe('en');
      expect(document.documentElement.getAttribute('lang')).toBe('en');
    });
  });

  it('LanguageSetting alone renders the labeled radiogroup (transport-free smoke)', () => {
    render(LanguageSetting);
    expect(screen.getByText(t('nt.settings.language.title'))).toBeTruthy();
    expect(screen.getByRole('radiogroup').getAttribute('aria-labelledby')).toBe(
      'nt-settings-language-title'
    );
  });
});

/* ------------------------------------------------------------------ */
/* (h) §13.2.4: the Log out button                                       */
/* ------------------------------------------------------------------ */

describe('the Log out button (§13.2.4)', () => {
  it('renders at the bottom of the column (below the language panel) with the nt.shell.user.logout label', async () => {
    render(Page);
    const logout = await waitFor(() =>
      screen.getByRole('button', { name: t('nt.shell.user.logout') })
    );
    expect(logout.textContent).toBe('Log out');
    // placement: below the language panel
    const language = document.getElementById('language');
    expect(language!.compareDocumentPosition(logout) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('click → POST /api/auth/logout + ALL local state cleared + navigate /login (no confirm)', async () => {
    chats.set([{ id: 'c1', title: 'Session', agent_id: 'a1' } as never]); // local state to clear
    render(Page);
    const logout = await waitFor(() =>
      screen.getByRole('button', { name: t('nt.shell.user.logout') })
    );
    await fireEvent.click(logout);
    await waitFor(() => {
      // the API call went out…
      const post = calls.find((c) => c.method === 'POST' && c.path === '/api/auth/logout');
      expect(post).toBeTruthy();
      // …the session store is cleared (the fallback token + activeAgent die
      // inside logoutSession — the owning module)…
      expect(get(session)).toBeNull();
      expect(get(chats)).toEqual([]);
      // …and the user lands on /login — NO confirm dialog was involved
      expect(gotoMock).toHaveBeenCalledWith('/login');
    });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('a failed logout API call still clears the local state and navigates (never traps the user)', async () => {
    state.logoutStatus = 500; // the API errors — logoutSession clears regardless
    chats.set([{ id: 'c1', title: 'Session', agent_id: 'a1' } as never]);
    render(Page);
    const logout = await waitFor(() =>
      screen.getByRole('button', { name: t('nt.shell.user.logout') })
    );
    await fireEvent.click(logout);
    await waitFor(() => {
      expect(get(session)).toBeNull();
      expect(get(chats)).toEqual([]);
      expect(gotoMock).toHaveBeenCalledWith('/login');
    });
  });
});

/* ------------------------------------------------------------------ */
/* component smoke — the panels alone (transport-free)                  */
/* ------------------------------------------------------------------ */

describe('component smoke', () => {
  it('ConnectionPanel alone renders the mapped state, the checked-at title and Check again', async () => {
    const oncheck = vi.fn();
    render(ConnectionPanel, {
      props: { status: 'invalid', checkedAt: new Date(2026, 11, 2, 12, 0, 0), oncheck }
    });
    expect(screen.getByText(t('nt.settings.connection.invalid'))).toBeTruthy();
    const checked = document.querySelector('.checked');
    expect(checked?.getAttribute('title')).toContain('2026');
    // §22.2: the timestamp lives in the header row (.panel-head), AFTER the
    // title — right-aligned at the section's top edge
    const head = checked?.parentElement;
    expect(head?.classList.contains('panel-head')).toBe(true);
    const headTitle = head?.querySelector('h2.panel-title');
    expect(headTitle).toBeTruthy();
    expect(headTitle?.nextElementSibling).toBe(checked);
    await fireEvent.click(screen.getByText(t('nt.settings.connection.check')));
    expect(oncheck).toHaveBeenCalled();
  });

  it('§22.2: the .checked span is absent while loading (no reserved ghost slot — the head keeps the title alone)', () => {
    render(ConnectionPanel, { props: { status: 'loading', checkedAt: new Date(), oncheck: vi.fn() } });
    expect(document.querySelector('.panel-head h2.panel-title')).toBeTruthy();
    expect(document.querySelector('.checked')).toBeNull();
  });

  it('§22.2: absent checkedAt → the .checked span is absent, the head is one flex line with the title only', () => {
    render(ConnectionPanel, { props: { status: 'none', checkedAt: null, oncheck: vi.fn() } });
    expect(document.querySelector('.panel-head h2.panel-title')).toBeTruthy();
    expect(document.querySelector('.checked')).toBeNull();
  });

  it('SubdomainPanel alone renders the resolved address, the absolute card URL and the external Open (§22.5.2 — the LOCAL display form in this DEV runtime)', () => {
    render(SubdomainPanel, { props: { slug: 'ada' } });
    // the resolver URL minus the scheme: `localhost:8080/a2a/ada` in LOCAL
    // (the address the user can actually open locally — pass 10 §23.2
    // re-pointed the resolver at the hub's 8080); the canonical
    // `slug.notext.me` form returns in STAGE/PROD
    expect(screen.getByText('localhost:8080/a2a/ada')).toBeTruthy();
    expect(screen.getByText(t('nt.settings.subdomain.caption'))).toBeTruthy();
    const open = screen.getByText(t('nt.settings.subdomain.open')).closest('a');
    expect(open?.getAttribute('href')).toBe(
      `${window.location.origin}/a2a/ada/.well-known/agent-card.json`
    );
    expect(open?.getAttribute('rel')).toBe('external');
    expect(open?.getAttribute('target')).toBe('_blank');
  });

  it('SubdomainPanel copy rows are the §18.1 IconCopyButton (no text copy label) — the domain and the absolute card URL are what gets copied, announced via role=status', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
      writable: true
    });
    render(SubdomainPanel, { props: { slug: 'ada' } });
    // two icon controls, no visible text "Copy" label anywhere
    const buttons = screen.getAllByRole('button', { name: t('nt.common.copy') });
    expect(buttons).toHaveLength(2);
    expect(screen.queryByText(t('nt.common.copy'))).toBeNull();
    for (const button of buttons) {
      expect(button.classList.contains('icon-copy')).toBe(true);
      expect(button.getAttribute('title')).toBe(t('nt.common.copy'));
      expect(button.getAttribute('aria-label')).toBe(t('nt.common.copy'));
    }
    const [domainButton, cardButton] = buttons;
    if (!domainButton || !cardButton) throw new Error('expected two copy buttons');
    // site 1: the domain row copies the resolved address — the scheme-free
    // LOCAL display form in this DEV runtime (§23.2: the hub's 8080)
    await fireEvent.click(domainButton);
    expect(writeText).toHaveBeenCalledWith('localhost:8080/a2a/ada');
    await waitFor(() => {
      expect(document.querySelector('[role="status"]')?.textContent).toBe(t('nt.settings.copied'));
    });
    // site 2: the card URL row copies the absolute card URL
    await fireEvent.click(cardButton);
    expect(writeText).toHaveBeenCalledWith(
      `${window.location.origin}/a2a/ada/.well-known/agent-card.json`
    );
  });

  it('TokenPanel alone renders the no-token state with Restore as the primary action; no paste field remains', async () => {
    render(TokenPanel, {
      props: {
        tokenPresent: false,
        serverInvalidated: false,
        saving: false,
        error: null,
        onexport: vi.fn(),
        onimport: vi.fn(() => 'saved' as const),
        onrenew: vi.fn(),
        onrevoke: vi.fn()
      }
    });
    expect(screen.getByText(t('nt.settings.token.none'))).toBeTruthy();
    expect(screen.getByText(t('nt.settings.renew'))).toBeTruthy();
    expect(screen.queryByLabelText('Paste another token')).toBeNull();
    expect(document.querySelectorAll('input[type="text"]')).toHaveLength(0);
  });

  it('TokenPanel renders the §20.2 head row: the two §13.0 icon buttons (Export then Import) at the title line top-right', async () => {
    render(TokenPanel, {
      props: {
        tokenPresent: true,
        serverInvalidated: false,
        saving: false,
        error: null,
        onexport: vi.fn(),
        onimport: vi.fn(() => 'saved' as const),
        onrenew: vi.fn(),
        onrevoke: vi.fn()
      }
    });
    const exportBtn = screen.getByRole('button', { name: t('nt.settings.token.export') });
    const importBtn = screen.getByRole('button', { name: t('nt.settings.token.import') });
    const title = document.getElementById('nt-settings-token-title') as HTMLElement;
    // the head wraps title + icons on ONE row: the h2 shares the
    // .token-head with the icon row, and Export precedes Import (the
    // §18.3 row order preserved) — real labeled buttons (Enter/Space).
    const head = exportBtn.closest('.token-head');
    expect(head).toBeTruthy();
    expect(head?.contains(title)).toBe(true);
    expect(head?.querySelector('.token-icons')).toBeTruthy();
    expect(
      exportBtn.compareDocumentPosition(importBtn) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(
      title.compareDocumentPosition(exportBtn) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    // the §13.0 pattern pins: real <button> (keyboard-activatable), the
    // native title + a MATCHING aria-label from the surviving keys, the
    // §18.2b up-tray glyph on the export and its exact down-tray mirror
    // on the import (16×16 viewBox, stroke currentColor, no fill).
    for (const btn of [exportBtn, importBtn]) {
      expect(btn.tagName).toBe('BUTTON');
      expect((btn as HTMLButtonElement).type).toBe('button');
      expect(btn.getAttribute('title')).toBeTruthy();
      expect(btn.getAttribute('aria-label')).toBe(btn.getAttribute('title'));
    }
    expect(exportBtn.getAttribute('title')).toBe(t('nt.settings.token.export'));
    expect(importBtn.getAttribute('title')).toBe(t('nt.settings.token.import'));
    const glyph = (btn: Element): string | null =>
      btn.querySelector('svg path')?.getAttribute('d') ?? null;
    expect(glyph(exportBtn)).toBe('M8 9V2M5 4.5l3-3 3 3M2.5 10.5v3h11v-3');
    expect(glyph(importBtn)).toBe('M8 7V14M5 11.5l3 3 3-3M2.5 2.5v3h11v-3');
    expect(exportBtn.querySelector('svg')?.getAttribute('viewBox')).toBe('0 0 16 16');
    expect(exportBtn.querySelector('svg path')?.getAttribute('stroke')).toBe('currentColor');
    expect(exportBtn.querySelector('svg path')?.getAttribute('fill')).toBe('none');
  });

  it('TokenPanel renders the lifecycle row as Restore · Revoke ONLY (the text Export/Import buttons are gone)', async () => {
    render(TokenPanel, {
      props: {
        tokenPresent: true,
        serverInvalidated: false,
        saving: false,
        error: null,
        onexport: vi.fn(),
        onimport: vi.fn(() => 'saved' as const),
        onrenew: vi.fn(),
        onrevoke: vi.fn()
      }
    });
    const renewBtn = screen.getByRole('button', { name: t('nt.settings.renew') });
    const revokeBtn = screen.getByRole('button', { name: t('nt.settings.revoke') });
    expect(
      renewBtn.compareDocumentPosition(revokeBtn) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    // the lifecycle row holds EXACTLY the two confirm buttons — the text
    // Export/Import buttons left it (§20.2)
    const lifecycle = renewBtn.parentElement;
    expect(lifecycle).toBeTruthy();
    expect(lifecycle?.querySelectorAll('button')).toHaveLength(2);
    // the text buttons are gone everywhere — the export/import labels
    // survive ONLY as the icon buttons' title/aria-label
    expect(screen.queryByText(t('nt.settings.token.export'))).toBeNull();
    expect(screen.queryByText(t('nt.settings.token.import'))).toBeNull();
    // no Forget button remains anywhere
    expect(screen.queryByText('Forget token')).toBeNull();
  });

  it('TokenPanel: the icon buttons keep the §18.3 disabled pins — Export disabled while saving or with no token, Import disabled while saving', async () => {
    render(TokenPanel, {
      props: {
        tokenPresent: false,
        serverInvalidated: false,
        saving: false,
        error: null,
        onexport: vi.fn(),
        onimport: vi.fn(() => 'saved' as const),
        onrenew: vi.fn(),
        onrevoke: vi.fn()
      }
    });
    const exportBtn = screen.getByRole('button', { name: t('nt.settings.token.export') });
    const importBtn = screen.getByRole('button', { name: t('nt.settings.token.import') });
    expect((exportBtn as HTMLButtonElement).disabled).toBe(true);
    expect((importBtn as HTMLButtonElement).disabled).toBe(false);
    // the icons fire the parent's handlers (the export handler and the
    // hidden picker open); keyboard-activatable real buttons
    await fireEvent.click(importBtn);
    expect(
      document.querySelector<HTMLInputElement>('input[type="file"]') instanceof HTMLInputElement
    ).toBe(true);
  });

  it('TokenPanel: the icon buttons keep the §18.3 disabled pins and fire the parent handlers', async () => {
    const onexport = vi.fn();
    render(TokenPanel, {
      props: {
        tokenPresent: true,
        serverInvalidated: false,
        saving: false,
        error: null,
        onexport,
        onimport: vi.fn(() => 'saved' as const),
        onrenew: vi.fn(),
        onrevoke: vi.fn()
      }
    });
    const exportBtn = screen.getByRole('button', { name: t('nt.settings.token.export') });
    const importBtn = screen.getByRole('button', { name: t('nt.settings.token.import') });
    // enabled with a token stored and not saving; the export icon fires
    // the parent's Blob download handler (§18.3a — no saving flip here)
    expect((exportBtn as HTMLButtonElement).disabled).toBe(false);
    expect((importBtn as HTMLButtonElement).disabled).toBe(false);
    await fireEvent.click(exportBtn);
    expect(onexport).toHaveBeenCalledTimes(1);
    // the hidden .txt picker exists (the import icon opens it — §18.3b)
    expect(document.querySelector('input[type="file"]')).toBeTruthy();
  });

  it('TokenPanel: the icon buttons keep the §18.3 disabled pins and fire the parent handlers', async () => {
    const onexport = vi.fn();
    render(TokenPanel, {
      props: {
        tokenPresent: true,
        serverInvalidated: false,
        saving: false,
        error: null,
        onexport,
        onimport: vi.fn(() => 'saved' as const),
        onrenew: vi.fn(),
        onrevoke: vi.fn()
      }
    });
    const exportBtn = screen.getByRole('button', { name: t('nt.settings.token.export') });
    const importBtn = screen.getByRole('button', { name: t('nt.settings.token.import') });
    // enabled with a token stored and not saving; the export icon fires
    // the parent's Blob download handler (§18.3a — no saving flip here)
    expect((exportBtn as HTMLButtonElement).disabled).toBe(false);
    expect((importBtn as HTMLButtonElement).disabled).toBe(false);
    await fireEvent.click(exportBtn);
    expect(onexport).toHaveBeenCalledTimes(1);
    // the hidden .txt picker exists (the import icon opens it — §18.3b)
    expect(document.querySelector('input[type="file"]')).toBeTruthy();
  });

  it('TokenPanel: Export is disabled with no token stored; Import renders the invalid verdict inline (role="alert")', async () => {
    render(TokenPanel, {
      props: {
        tokenPresent: false,
        serverInvalidated: false,
        saving: false,
        error: null,
        onexport: vi.fn(),
        onimport: vi.fn(() => 'invalid' as const),
        onrenew: vi.fn(),
        onrevoke: vi.fn()
      }
    });
    expect(
      (screen.getByRole('button', { name: t('nt.settings.token.export') }) as HTMLButtonElement)
        .disabled
    ).toBe(true);
    expect(
      (screen.getByRole('button', { name: t('nt.settings.token.import') }) as HTMLButtonElement)
        .disabled
    ).toBe(false);
    // the hidden .txt picker exists (Import reads the file in-component)
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    expect(input?.getAttribute('accept')).toBe('.txt,text/plain');
    // an invalid verdict renders the parent's inline alert under the row
    Object.defineProperty(input, 'files', {
      value: [new File(['garbage'], 'a2h_ada-1.txt', { type: 'text/plain' })],
      configurable: true
    });
    await fireEvent.change(input);
    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toBe(t('nt.settings.token.import_invalid'));
    });
  });

  it('TokenPanel deep-link focus (focusRenew) moves focus to the Restore button', async () => {
    render(TokenPanel, {
      props: {
        tokenPresent: false,
        serverInvalidated: false,
        saving: false,
        error: null,
        onexport: vi.fn(),
        onimport: vi.fn(() => 'saved' as const),
        onrenew: vi.fn(),
        onrevoke: vi.fn(),
        focusRenew: true
      }
    });
    await waitFor(() => {
      expect(document.activeElement?.id).toBe('nt-settings-renew');
    });
  });
});

/* ------------------------------------------------------------------ */
/* pass 8 §22.2 — "Last check" at the section's TOP-RIGHT corner        */
/* ------------------------------------------------------------------ */

describe('pass 8 §22.2 — the Connection last-check corner', () => {
  it('source pins: the two-row grid — .panel-head (title left, .checked right at the top edge), the body row unchanged', () => {
    const src = readFileSync(
      join(WEB_ROOT, 'src/lib/components/notext/settings/ConnectionPanel.svelte'),
      'utf8'
    );
    // .panel is the positioning context
    expect(src).toMatch(/\.panel\s*\{[^}]*position:\s*relative/s);
    // the header row: baseline, space-between, wraps at ~320px
    expect(src).toMatch(/\.panel-head\s*\{[^}]*display:\s*flex/s);
    expect(src).toMatch(/\.panel-head\s*\{[^}]*align-items:\s*baseline/s);
    expect(src).toMatch(/\.panel-head\s*\{[^}]*justify-content:\s*space-between/s);
    expect(src).toMatch(/\.panel-head\s*\{[^}]*flex-wrap:\s*wrap/s);
    // the checked span keeps its typography + never wraps mid-value
    expect(src).toMatch(/\.checked\s*\{[^}]*font-size:\s*13px/s);
    expect(src).toMatch(/\.checked\s*\{[^}]*color:\s*var\(--text-tertiary\)/s);
    expect(src).toMatch(/\.checked\s*\{[^}]*overflow-wrap:\s*normal/s);
    // the body row keeps chip + check (margin-left: auto on .check)
    expect(src).toMatch(/\.check\s*\{[^}]*margin-left:\s*auto/s);
  });

  it('the timestamp renders only when checkedAt !== null && status !== loading; the row keeps the chip + Check again beneath', () => {
    render(ConnectionPanel, {
      props: { status: 'ok', checkedAt: new Date(2026, 11, 2, 14, 5, 33), oncheck: vi.fn() }
    });
    const checked = document.querySelector('.checked');
    // the value composes the same key: "Last checked {toLocaleTimeString}"
    expect(checked?.textContent).toBe(`Last checked ${new Date(2026, 11, 2, 14, 5, 33).toLocaleTimeString()}`);
    expect(checked?.getAttribute('title')).toContain('2026');
    // the body row: chip + check button, unchanged under the head
    const row = document.querySelector('.row');
    expect(row?.querySelector('.chip')).toBeTruthy();
    expect(row?.querySelector('button.check')).toBeTruthy();
  });
});
