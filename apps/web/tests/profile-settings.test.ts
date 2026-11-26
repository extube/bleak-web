/** /profile/settings tests (DESIGN §4.29.B — v3.23 list-block restyle):
 * the settings page is APP-LEVEL ONLY now. Covered: the sub-page chrome
 * (no tab bar, back control with the /profile fallback, the CENTERED h1
 * «Настройки»), the ONE profile entry row → /profile/edit (AC 13; the
 * three old persona-edit rows are GONE — the editors re-host on
 * /profile/edit, covered by tests/profile-edit.test.ts), the Language row
 * with the INLINE LocaleControl, token rotation (§8.1.3 untouched:
 * identity + vault written only after 2xx; 403 keeps them), leave room
 * (purely local per Concept §11.1.1 / DESIGN §4.12.1: the confirmation
 * question first; clears identity + mutual code; NO server delete
 * anywhere in the exit path; the vault entry survives), the STANDALONE
 * full-width outline-red leave button (red font + red border, no filled
 * background), the load-error state, and §23.2 5.6 (no interests row).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import { cleanup, render, screen, waitFor } from '@testing-library/svelte';
import { tick } from 'svelte';
import { get } from 'svelte/store';
import { ApiError, NetworkError, type User } from '@bleak/api-client';
import { identity, saveIdentity } from '../src/lib/stores/identity';
import { mutualCode } from '../src/lib/stores/mutualCode';
import { tokenVault } from '../src/lib/stores/tokenVault';
import { verifyVaultEntry } from '../src/lib/join';

vi.mock('$app/navigation', () => ({ goto: vi.fn() }));
vi.mock('$app/paths', () => ({
  resolve: (route: string) => route.replace('[address]', '0xchat')
}));

vi.mock('#lib/api/client', () => ({
  api: {
    getRoomUser: vi.fn(),
    updateRoomUser: vi.fn(),
    getUserGreeting: vi.fn(),
    putUserGreeting: vi.fn(),
    regenerateGreeting: vi.fn(),
    deleteRoomUser: vi.fn(),
    rotateUserToken: vi.fn()
  }
}));

vi.mock('#lib/crypto/secrets', () => ({
  generateTokenSecret: () => 'N'.repeat(43)
}));

// Deterministic back rule: the test environment's history length is not
// meaningful — force the fallback branch so goto(/profile) is assertable.
vi.mock('#lib/chats/view', () => ({
  backTarget: () => 'list'
}));

import { api } from '#lib/api/client';
import Page from '../src/routes/profile/settings/+page.svelte';
import { ru } from '../src/lib/i18n/ru';

const ME = '0xme';
const ROOM = '0xroom';
const TOKEN = 'persona-token';
const mockedApi = vi.mocked(api, true);

function userFixture(overrides: Partial<User> = {}): User {
  return {
    active: true,
    address: ME,
    room: ROOM,
    name: 'Трамвайщик',
    greeting: 'Привет! Я про трамваи.',
    public_bio: 'Поттер из Питера',
    private_bio: 'Люблю глина и стеклодувное дело',
    language: 'ru',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    deleted_at: null,
    ...overrides
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  vi.useRealTimers();
  // The page hydrates the stores from localStorage defensively (initIdentity),
  // so storage AND the store must carry the identity.
  localStorage.setItem(
    'bleak.identity',
    JSON.stringify({ roomAddress: ROOM, userAddress: ME, token: TOKEN })
  );
  identity.set({ roomAddress: ROOM, userAddress: ME, token: TOKEN });
  // The entry row prefills from the persona record (mount-time fetch).
  mockedApi.getRoomUser.mockResolvedValue(userFixture());
  mockedApi.rotateUserToken.mockResolvedValue(undefined);
  mockedApi.deleteRoomUser.mockResolvedValue(undefined);
});

afterEach(() => {
  cleanup();
  identity.set(null);
  mutualCode.set(null);
  tokenVault.set([]);
  localStorage.clear();
  vi.useRealTimers();
});

async function renderPage(): Promise<void> {
  render(Page, { props: {} });
  await waitFor(() => expect(mockedApi.getRoomUser).toHaveBeenCalled());
  await tick();
  await tick();
}

/**
 * The Block 2 auto-handshake switch, named by its label[for] association —
 * Block 3 (DESIGN §4.40.H, TZ16-05) adds five MORE switches (the toast
 * notification settings), so the role query is NAMED, never bare.
 */
function autoHandshakeSwitch(): HTMLInputElement {
  return screen.getByRole('switch', {
    name: ru['profile.auto_handshake.row']
  }) as HTMLInputElement;
}

describe('settings route renders (§4.29.B.1; AC 12; RU + EN)', () => {
  it('renders the CENTERED h1, locale control, rotate row and leave button (RU + EN)', async () => {
    const { setLocale } = await import('../src/lib/i18n/locale');
    const { en } = await import('../src/lib/i18n/en');
    await renderPage();
    expect(screen.getByRole('heading', { level: 1, name: ru['profile.settings.title'] })).toBeTruthy();
    expect(screen.getByText(ru['common.locale'])).toBeTruthy();
    expect(screen.getByRole('button', { name: ru['profile.rotate.row'] })).toBeTruthy();
    expect(screen.getByRole('button', { name: ru['profile.leave'] })).toBeTruthy();
    // EN parity: the same route re-renders through the locale store.
    setLocale('en');
    await tick();
    await tick();
    expect(screen.getByRole('heading', { level: 1, name: en['profile.settings.title'] })).toBeTruthy();
    expect(screen.getByText(en['common.locale'])).toBeTruthy();
    setLocale('ru');
    await tick();
  });

  it('the h1 is CENTERED (grid [48px 1fr 48px]) with the back control in the side column', async () => {
    await renderPage();
    const bar = document.querySelector('.top-bar') as HTMLElement | null;
    expect(bar).toBeTruthy();
    // The back button and the spacer occupy the 48px side columns; the
    // title sits centered in the middle (source-level — happy-dom
    // evaluates no grid geometry).
    expect(bar?.querySelector('button.back')).toBeTruthy();
    expect(bar?.querySelector('.spacer')).toBeTruthy();
    const source = readFileSync(
      join(WEB_ROOT, 'src/routes/profile/settings/+page.svelte'),
      'utf8'
    );
    const grid = source.match(/\.top-bar\s*\{[\s\S]*?\}/)?.[0] ?? '';
    expect(grid).toContain('grid-template-columns: var(--touch-target) 1fr var(--touch-target)');
    const title = source.match(/\.top-bar h1\s*\{[\s\S]*?\}/)?.[0] ?? '';
    expect(title).toContain('text-align: center');
  });

  it('is a sub-page: no tab bar (scoped style) + back navigation falling back to /profile', async () => {
    await renderPage();
    // The /chats/[address] sub-page pattern: the tab bar is hidden while the
    // route is mounted (scoped style injected into <head>).
    expect(document.head.innerHTML).toContain('nav.tabbar');
    // Back control: backTarget is forced to the fallback → goto(/profile).
    await screen.getByRole('button', { name: ru['common.back'] }).click();
    const { goto } = await import('$app/navigation');
    await waitFor(() => expect(goto).toHaveBeenCalledWith('/profile'));
  });
});

describe('profile entry row (§4.29.B.3.1; AC 13, 17)', () => {
  it('renders the ONE entry row → /profile/edit: 40px own avatar + name + the muted profile.edit.title second line + chevron; the accessible name is profile.edit.title; the address is NEVER rendered (§4.42.C)', async () => {
    await renderPage();
    const entry = screen.getByRole('link', { name: ru['profile.edit.title'] }) as HTMLAnchorElement;
    expect(entry.getAttribute('href')).toBe('/profile/edit');
    // 40px own avatar (square, accent backdrop), the name and the muted
    // single-line «Edit profile» title inside the row (§4.42.C — the
    // address line is replaced by the title, the same profile.edit.title
    // key the accessible name uses).
    const avatar = entry.querySelector('span.frame');
    expect(avatar).toBeTruthy();
    expect(entry.textContent).toContain('Трамвайщик');
    expect(entry.textContent).toContain(ru['profile.edit.title']);
    // A chevron trails the row.
    expect(entry.querySelectorAll('svg').length).toBeGreaterThan(0);
  });

  it('the address is no longer rendered anywhere on the page (§4.42.C: the muted address line died with the title line)', async () => {
    await renderPage();
    // The avatar is keyed by the address (deterministic traits), but the
    // address itself appears as text NOWHERE on /profile/settings.
    expect(document.body.textContent).not.toContain(ME);
  });

  it('the three old persona-edit rows are GONE; no interests row (§23.2 5.6; AC 17; §4.35.D supersession)', async () => {
    await renderPage();
    // §4.29.E.3: the editor-row keys are RETIRED from the dictionaries —
    // the rows are gone with them (the editors re-host on /profile/edit).
    expect(ru['profile.persona.edit' as keyof typeof ru]).toBeUndefined();
    expect(ru['profile.greeting.edit' as keyof typeof ru]).toBeUndefined();
    expect(ru['profile.settings.persona' as keyof typeof ru]).toBeUndefined();
    expect(screen.queryByRole('button', { name: 'Интересы' })).toBeNull();
    // §4.35.D: the §4.29.B.2 "no toggle rows" clause is SUPERSEDED — the
    // auto-handshake switch was the app's FIRST toggle-backed setting; Block
    // 3 (DESIGN §4.40.H, TZ16-05) adds the pop-up-notification switches in
    // the same anatomy. The FAQ/Terms clause of B.2 still carries — nothing
    // else invented.
    const source = readFileSync(
      join(WEB_ROOT, 'src/routes/profile/settings/+page.svelte'),
      'utf8'
    );
    // Real checkboxes with role="switch": the auto-handshake row is FIRST…
    expect(source.match(/^\s*<input\b/m)?.length ?? 0).toBe(1);
    expect(source).toMatch(
      /<input\s+id="auto-handshake-switch"\s+type="checkbox"\s+role="switch"/
    );
    // …and Block 3's five switches carry their own ids (asserted below).
  });

  it('a load error shows ErrorBanner + retry; a retry re-fetches the persona record', async () => {
    mockedApi.getRoomUser.mockRejectedValueOnce(
      new ApiError(500, '/api/room/0xroom/user/0xme', 'db locked')
    );
    mockedApi.getRoomUser.mockResolvedValueOnce(userFixture());
    render(Page, { props: {} });
    await tick();
    await tick();
    // The error surfaces with a retry affordance...
    await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy());
    expect(screen.queryByRole('link', { name: ru['profile.edit.title'] })).toBeNull();
    // ...and the retry recovers into the entry row.
    await screen.getByRole('button', { name: ru['common.retry'] }).click();
    await waitFor(() =>
      expect(screen.getByRole('link', { name: ru['profile.edit.title'] })).toBeTruthy()
    );
  });
});

describe('token rotation (§8.1.3 — untouched; AC 15)', () => {
  function seedVault(): void {
    localStorage.setItem(
      'bleak.tokenVault',
      JSON.stringify([
        { roomAddress: ROOM, userAddress: ME, token: TOKEN, name: 'Трамвайщик', savedAt: '2026-11-15T10:00:00Z' },
        { roomAddress: '0xother', userAddress: '0xold', token: 'OTHER', name: 'Прошлая', savedAt: '2026-11-01T10:00:00Z' }
      ])
    );
  }

  it('the row opens the ConfirmDialog with the other-device lockout copy; the key glyph leads the row', async () => {
    await renderPage();
    await screen.getByRole('button', { name: ru['profile.rotate.row'] }).click();
    await tick();
    expect(screen.getByText(ru['profile.rotate.body'])).toBeTruthy();
    // The row carries the `key` glyph (§4.29.B.3.2, D.4).
    const source = readFileSync(
      join(WEB_ROOT, 'src/routes/profile/settings/+page.svelte'),
      'utf8'
    );
    expect(source).toContain('PixelIcon name="key"');
  });

  it('rotate updates identity + the matching vault entry IN PLACE, only after the 2xx (AC 15)', async () => {
    seedVault();
    await renderPage();
    await screen.getByRole('button', { name: ru['profile.rotate.row'] }).click();
    await tick();
    await screen.getByRole('button', { name: ru['profile.rotate.cta'] }).click();

    await waitFor(() => expect(mockedApi.rotateUserToken).toHaveBeenCalledTimes(1));
    // Bearer = the CURRENT token (auto-injected by the api context — the
    // page passes only the room, address and the new raw body token).
    expect(mockedApi.rotateUserToken).toHaveBeenCalledWith(ROOM, ME, 'N'.repeat(43));
    // Identity + vault rewritten ONLY after the 2xx:
    expect(get(identity)).toEqual({ roomAddress: ROOM, userAddress: ME, token: 'N'.repeat(43) });
    expect(JSON.parse(localStorage.getItem('bleak.identity') ?? '{}')).toEqual({
      roomAddress: ROOM,
      userAddress: ME,
      token: 'N'.repeat(43)
    });
    const vault = JSON.parse(localStorage.getItem('bleak.tokenVault') ?? '[]');
    expect(vault[0]).toMatchObject({ roomAddress: ROOM, userAddress: ME, token: 'N'.repeat(43), name: 'Трамвайщик' });
    expect(vault[1]).toMatchObject({ token: 'OTHER' }); // untouched
  });

  it('a 403 keeps the identity and shows the inline server text (no client writes)', async () => {
    mockedApi.rotateUserToken.mockRejectedValue(
      new ApiError(403, '/api/room/0xroom/user/0xme/token', 'token belongs to another record')
    );
    seedVault();
    await renderPage();
    await screen.getByRole('button', { name: ru['profile.rotate.row'] }).click();
    await tick();
    await screen.getByRole('button', { name: ru['profile.rotate.cta'] }).click();
    await waitFor(() => expect(screen.getByText(/token belongs to another record/)).toBeTruthy());
    // Identity + vault unchanged (written only after 2xx).
    expect(get(identity)).toEqual({ roomAddress: ROOM, userAddress: ME, token: TOKEN });
    expect(JSON.parse(localStorage.getItem('bleak.tokenVault') ?? '[]')[0]).toMatchObject({ token: TOKEN });
  });
});

describe('leave room (§4.29.B.3.3; AC 16; Concept §11.1.1 local-only exit)', () => {
  function seedVault(): void {
    localStorage.setItem(
      'bleak.tokenVault',
      JSON.stringify([
        {
          roomAddress: ROOM,
          userAddress: ME,
          token: TOKEN,
          name: 'Трамвайщик',
          savedAt: '2026-11-18T10:00:00Z'
        }
      ])
    );
  }

  it('asks the confirmation question BEFORE leaving — local-leave copy, no server delete', async () => {
    await renderPage();
    await screen.getByRole('button', { name: ru['profile.leave'] }).click();
    await tick();
    // The question is asked before any action — the dialog shows the
    // local-leave copy (no longer implying server-side deletion, §4.12.1).
    expect(screen.getByText(ru['profile.leave.confirm_body'])).toBeTruthy();
    expect(mockedApi.deleteRoomUser).not.toHaveBeenCalled();
  });

  it('confirms, clears identity + the one-time mutual code, and navigates to the join entry /invite (tz12-02) — purely local, NO server delete (Concept §11.1.1)', async () => {
    localStorage.setItem('bleak.mutualCode', JSON.stringify({ userAddress: ME, code: 'LIVE' }));
    mutualCode.set({ userAddress: ME, code: 'LIVE' });
    await renderPage();
    await screen.getByRole('button', { name: ru['profile.leave'] }).click();
    await tick();
    await screen.getAllByRole('button', { name: ru['profile.leave'] }).pop()!.click();
    // NO delete anywhere in the attendee exit path (hard or soft) — the
    // persona stays on the server; the backend DELETE endpoint is only for
    // explicit deletion elsewhere (host drill-down).
    expect(mockedApi.deleteRoomUser).not.toHaveBeenCalled();
    await waitFor(() => expect(get(identity)).toBeNull());
    await waitFor(() => expect(localStorage.getItem('bleak.mutualCode')).toBeNull());
    expect(get(mutualCode)).toBeNull();
    const { goto } = await import('$app/navigation');
    await waitFor(() => expect(goto).toHaveBeenCalledWith('/invite'));
  });

  it('owner round-trip (§11.1.1 + §10.1.1): the vault entry survives the leave; the return-to-event pick validates the stored token and restores the identity', async () => {
    seedVault();
    await renderPage();
    await screen.getByRole('button', { name: ru['profile.leave'] }).click();
    await tick();
    await screen.getAllByRole('button', { name: ru['profile.leave'] }).pop()!.click();
    await waitFor(() => expect(get(identity)).toBeNull());
    // clearIdentity does NOT touch the vault — the entry is untouched.
    const stored = JSON.parse(localStorage.getItem('bleak.tokenVault') ?? '[]');
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ roomAddress: ROOM, userAddress: ME, token: TOKEN });
    // The return-to-event pick: verifyVaultEntry succeeds because the
    // persona was never deleted — the Bearer token equals the stored one.
    mockedApi.getRoomUser.mockResolvedValue(userFixture());
    const returned = await verifyVaultEntry(stored[0]);
    expect(returned.address).toBe(ME);
    expect(mockedApi.getRoomUser).toHaveBeenCalledWith(ROOM, ME, { token: TOKEN });
    // Identity restore from the entry fields (the JoinFlow enter path;
    // navigation to /room is covered by tests/join-flow.test.ts).
    saveIdentity({ roomAddress: ROOM, userAddress: ME, token: TOKEN });
    expect(get(identity)).toEqual({ roomAddress: ROOM, userAddress: ME, token: TOKEN });
  });
});

/**
 * Outline-style leave (§4.29.B.3.3; Concept §8.1.3, DESIGN §4.9.3): the
 * STANDALONE bottom button renders red font + red border ONLY on the
 * transparent surface — no filled red background (§7.1.6 roles verbatim).
 * tokens.css is parsed as the palette source of truth, same approach as
 * tests/bubble-contrast.test.ts.
 */
const WEB_ROOT = process.cwd().endsWith(`${sep}apps${sep}web`)
  ? process.cwd()
  : join(process.cwd(), 'apps', 'web');
const TOKENS_CSS = readFileSync(join(WEB_ROOT, 'src/lib/styles/tokens.css'), 'utf8');
const PAGE_SOURCE = readFileSync(join(WEB_ROOT, 'src/routes/profile/settings/+page.svelte'), 'utf8');

function hexToRgb(hex: string): [number, number, number] {
  return [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16)
  ];
}

function luminance(hex: string): number {
  const lin = (value: number): number => {
    const s = value / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const [r, g, b] = hexToRgb(hex);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function contrast(fg: string, bg: string): number {
  const sorted = [luminance(fg), luminance(bg)].sort((a, b) => b - a);
  const hi = sorted[0] ?? 0;
  const lo = sorted[1] ?? 0;
  return (hi + 0.05) / (lo + 0.05);
}

describe('outline-style leave button (§4.29.B.3.3; Concept §8.1.3, DESIGN §4.9.3)', () => {
  it('the exit button is a STANDALONE full-width bottom button — red font + red border on a transparent background, NO filled red', () => {
    // tokens.css defines --color-danger: #c53030 (v2.1 §4.8.4 token, unchanged)
    // and the font-role companion --color-danger-text: #e05252 (architect
    // consult on the v2.2 outline style).
    expect(TOKENS_CSS).toMatch(/--color-danger:\s*#c53030\s*;/);
    expect(TOKENS_CSS).toMatch(/--color-danger-text:\s*#e05252\s*;/);
    // The standalone .leave rule (NOT inside a list block) wires the border
    // role to --color-danger and the font role to --color-danger-text, over
    // a transparent background (no fill).
    const leaveBlocks = [...PAGE_SOURCE.matchAll(/\.leave\s*\{[^}]*\}/g)].map((m) => m[0]);
    const outline = leaveBlocks.find((block) => block.includes('var(--color-danger'));
    expect(outline, 'standalone outline-style .leave rule').toBeTruthy();
    expect(outline).toMatch(/border:\s*1px solid var\(--color-danger\)/);
    expect(outline).toMatch(/(?<!border-)color:\s*var\(--color-danger-text\)/);
    expect(outline).not.toMatch(/background:\s*var\(--color-danger\)/);
    expect(outline).toMatch(/background:\s*transparent/);
    expect(outline).toMatch(/border-radius:\s*var\(--radius-pill\)/);
    // Standalone placement: the button lives BELOW the blocks at the page
    // bottom — the markup order is blocks first, leave last.
    const lastBlockIndex = PAGE_SOURCE.lastIndexOf('class="block"');
    const leaveIndex = PAGE_SOURCE.indexOf('class="leave"');
    expect(leaveIndex).toBeGreaterThan(lastBlockIndex);
  });

  it('numeric contrast — font #e05252 on the surface ≥4.5:1 AA; border #c53030 on the surface ≥3:1 non-text', () => {
    // Font role: --color-danger-text (#e05252) on the card surface (#101213)
    // = 4.92:1 — WCAG 1.4.3 normal-text AA ≥4.5:1 holds.
    expect(contrast('#e05252', '#101213')).toBeGreaterThanOrEqual(4.5);
    // Border role: --color-danger (#c53030) on the same surface = 3.43:1 —
    // WCAG 1.4.11 non-text ≥3:1 holds (the 3.43 value recorded here
    // supersedes the earlier 4.5 note; see tokens.css lineage comment).
    expect(contrast('#c53030', '#101213')).toBeGreaterThanOrEqual(3);
  });
});

// ---------------------------------------------------------------------------
// Auto-handshake toggle row (Concept §49, DESIGN §4.35.C): the app's FIRST
// real toggle-backed setting — a native checkbox with role="switch", seeded
// from the §4.29.B.5 mount fetch, optimistic PUT { active } with
// revert-on-error, no «Saved» flash (the switch IS the feedback).
// ---------------------------------------------------------------------------

describe('auto-handshake toggle row (§4.35.C)', () => {
  it('Block 2 opens with the toggle row labeled EXACTLY EN/RU (adopted wording, parity; associated via label[for])', async () => {
    const { setLocale } = await import('../src/lib/i18n/locale');
    const { en } = await import('../src/lib/i18n/en');
    await renderPage();
    const sw = autoHandshakeSwitch() as HTMLInputElement;
    expect(sw.tagName).toBe('INPUT');
    expect(sw.getAttribute('aria-checked')).toBe('true');
    const label = document.querySelector('label[for="auto-handshake-switch"]');
    expect(label?.textContent).toBe(ru['profile.auto_handshake.row']);
    // EN parity: the same row re-renders through the locale store.
    setLocale('en');
    await tick();
    await tick();
    expect(document.querySelector('label[for="auto-handshake-switch"]')?.textContent).toBe(
      en['profile.auto_handshake.row']
    );
    setLocale('ru');
    await tick();
  });

  it('the toggle row is the FIRST row of Block 2 — before the Language row, the rotation row stays LAST with its lines under it (§4.35.C)', () => {
    const source = readFileSync(
      join(WEB_ROOT, 'src/routes/profile/settings/+page.svelte'),
      'utf8'
    );
    const section = source.match(/<section class="block"[\s\S]*?<\/section>/)?.[0] ?? '';
    expect(section).toContain('toggle-row');
    expect(section.indexOf('toggle-row')).toBeLessThan(
      section.indexOf("translate($locale, 'common.locale')")
    );
    expect(section.indexOf('rotate-row')).toBeGreaterThan(
      section.indexOf("translate($locale, 'common.locale')")
    );
    expect(section.indexOf('rotated-flash')).toBeGreaterThan(section.indexOf('rotate-row'));
  });

  it('the switch seeds from the §4.29.B.5 mount fetch — true AND false both render (aria-checked mirrors the server state)', async () => {
    mockedApi.getRoomUser.mockResolvedValue(userFixture({ active: false }));
    await renderPage();
    expect(autoHandshakeSwitch().getAttribute('aria-checked')).toBe('false');
    // No extra fetch, no poller: the mount fetch is the seed source.
    const calls = mockedApi.getRoomUser.mock.calls.length;
    expect(calls).toBe(1);
  });

  it('while the persona record loads the control is DISABLED — no fake default', async () => {
    mockedApi.getRoomUser.mockReturnValue(new Promise(() => undefined));
    render(Page, { props: {} });
    await tick();
    await tick();
    const sw = autoHandshakeSwitch() as HTMLInputElement;
    expect(sw.disabled).toBe(true);
    expect(sw.getAttribute('aria-checked')).toBe('false');
  });

  it('toggling issues updateRoomUser with the payload { active: bool } and NOTHING else; success = the state stands (no flash)', async () => {
    mockedApi.getRoomUser.mockResolvedValue(userFixture({ active: false }));
    mockedApi.updateRoomUser.mockResolvedValue(userFixture({ active: true }));
    await renderPage();
    const sw = autoHandshakeSwitch() as HTMLInputElement;
    await sw.click();
    await waitFor(() => expect(mockedApi.updateRoomUser).toHaveBeenCalledTimes(1));
    expect(mockedApi.updateRoomUser).toHaveBeenCalledWith(ROOM, ME, { active: true });
    for (const call of mockedApi.updateRoomUser.mock.calls) {
      const body = call[2] as Record<string, unknown>;
      expect(Object.keys(body)).toEqual(['active']);
    }
    // The optimistic state stands and mirrors the new server truth.
    expect(sw.getAttribute('aria-checked')).toBe('true');
    // No «Saved» flash for this row — the switch IS the feedback.
    expect(screen.queryByText(ru['profile.rotate.done'])).toBeNull();
  });

  it('while the toggle PUT is in flight the control is disabled (double-toggle impossible)', async () => {
    mockedApi.getRoomUser.mockResolvedValue(userFixture({ active: false }));
    let resolvePut: (u: User) => void = () => undefined;
    mockedApi.updateRoomUser.mockReturnValue(
      new Promise<User>((resolve) => (resolvePut = resolve))
    );
    await renderPage();
    const sw = autoHandshakeSwitch() as HTMLInputElement;
    await sw.click();
    await tick();
    expect(sw.disabled).toBe(true);
    resolvePut(userFixture({ active: true }));
    await waitFor(() => expect(sw.disabled).toBe(false));
  });

  it('a failed toggle renders the inline role="alert" line, REVERTS the switch to the pre-toggle server truth, and a re-toggle re-issues the PUT', async () => {
    mockedApi.getRoomUser.mockResolvedValue(userFixture({ active: false }));
    mockedApi.updateRoomUser
      .mockRejectedValueOnce(new ApiError(500, '/api/room/0xroom/user/0xme', 'db locked'))
      .mockResolvedValueOnce(userFixture({ active: true }));
    await renderPage();
    const sw = autoHandshakeSwitch() as HTMLInputElement;
    expect(sw.getAttribute('aria-checked')).toBe('false');
    await sw.click();
    await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy());
    expect(screen.getByRole('alert').textContent).toContain('db locked');
    // Reverted to the pre-toggle server truth — no stale fake state.
    expect(sw.getAttribute('aria-checked')).toBe('false');
    // A re-toggle after the failure re-issues the PUT.
    await sw.click();
    await waitFor(() => expect(mockedApi.updateRoomUser).toHaveBeenCalledTimes(2));
    expect(mockedApi.updateRoomUser).toHaveBeenLastCalledWith(ROOM, ME, { active: true });
    expect(sw.getAttribute('aria-checked')).toBe('true');
    // The error line cleared on the successful re-toggle.
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('a NetworkError maps the inline line to common.error.network (revert stands)', async () => {
    mockedApi.getRoomUser.mockResolvedValue(userFixture({ active: true }));
    mockedApi.updateRoomUser.mockRejectedValueOnce(
      new NetworkError('/api/room/0xroom/user/0xme', new Error('offline'))
    );
    await renderPage();
    await (autoHandshakeSwitch() as HTMLInputElement).click();
    await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy());
    expect(screen.getByRole('alert').textContent).toBe(ru['common.error.network']);
    expect(autoHandshakeSwitch().getAttribute('aria-checked')).toBe('true');
  });

  it('a 401 goes through the §2.8 global gate — NEVER a local error line', async () => {
    mockedApi.getRoomUser.mockResolvedValue(userFixture({ active: true }));
    mockedApi.updateRoomUser.mockRejectedValueOnce(
      new ApiError(401, '/api/room/0xroom/user/0xme', 'invalid token')
    );
    await renderPage();
    await (autoHandshakeSwitch() as HTMLInputElement).click();
    await waitFor(() =>
      expect(autoHandshakeSwitch().getAttribute('aria-checked')).toBe('true')
    );
    // The state reverted but no inline alert rendered for the gate case.
    await tick();
    expect(autoHandshakeSwitch().getAttribute('aria-checked')).toBe('true');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('the control is a real checkbox with role="switch" — 48px hit target, accent :focus-visible outline, instant under reduced motion (source-level)', () => {
    const source = readFileSync(
      join(WEB_ROOT, 'src/routes/profile/settings/+page.svelte'),
      'utf8'
    );
    expect(source).toMatch(
      /<input\s+id="auto-handshake-switch"\s+type="checkbox"\s+role="switch"/
    );
    const sw = source.match(/\.switch\s*\{[\s\S]*?\}/)?.[0] ?? '';
    expect(sw).toContain('width: var(--touch-target)');
    expect(sw).toContain('height: var(--touch-target)');
    expect(sw).toContain('appearance: none');
    // ON accent track/accent-ink knob; OFF transparent/disabled-strong/muted.
    expect(source).toMatch(/\.switch:checked::before\s*\{[^}]*var\(--color-accent\)/);
    expect(source).toMatch(/\.switch:checked::after\s*\{[^}]*var\(--color-accent-ink\)/);
    expect(source).toMatch(/\.switch::before\s*\{[^}]*var\(--color-text-disabled-strong\)/);
    expect(source).toMatch(/\.switch::after\s*\{[^}]*var\(--color-text-muted\)/);
    // The pill stays smooth — never .pixel-corners on the control.
    expect(source).not.toMatch(/class="switch[^"]*pixel-corners/);
    const focus = source.match(/\.switch:focus-visible\s*\{[\s\S]*?\}/)?.[0] ?? '';
    expect(focus).toContain('var(--color-accent)');
    const motion = source.match(/@media \(prefers-reduced-motion: reduce\)\s*\{[\s\S]*?\n {2}\}/)?.[0] ?? '';
    expect(motion).toContain('.switch::before');
    expect(motion).toContain('.switch::after');
    // Tokens only, no raw hex (sweep discipline).
    const block = source.slice(source.indexOf('.switch {'), source.indexOf('@media (min-width: 720px)'));
    expect(block).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });
});

// ---------------------------------------------------------------------------
// Block 3 — the pop-up (toast) notification settings (DESIGN §4.40.H,
// TZ16-05; amended §4.42.A): below Block 2, the SAME §4.29.B row anatomy
// (48px rows, leading glyph, trailing Switch). EXACTLY THREE rows — the
// disable-all row + the handshake row + the contact row (the §4.42.A type
// surface) — write bleak.toastPrefs (device-level); a disabled type never
// spawns a pop-up while its items still record + drive the dot (H6);
// disable-all suppresses every pop-up regardless of the type toggles (H7).
// ---------------------------------------------------------------------------

const NOTIF_ROWS = [
  { id: 'toast-all-switch', key: 'settings.notif.all', glyph: 'bell' },
  { id: 'toast-handshake-switch', key: 'settings.notif.handshake', glyph: 'contact-share' },
  { id: 'toast-contact-switch', key: 'settings.notif.contact', glyph: 'contact-card' }
] as const;

describe('Block 3 — notification settings (§4.40.H, TZ16-05; §4.42.A three rows)', () => {
  it('Block 3 renders below Block 2 with EXACTLY THREE toggle rows — the verbatim §4.40.H copy, named by label[for] (RU + EN)', async () => {
    const { setLocale } = await import('../src/lib/i18n/locale');
    const { en } = await import('../src/lib/i18n/en');
    await renderPage();
    // below Block 2: the block order in the markup
    const source = readFileSync(
      join(WEB_ROOT, 'src/routes/profile/settings/+page.svelte'),
      'utf8'
    );
    const block2 = source.indexOf('auto-handshake-switch');
    const block3 = source.indexOf('toast-all-switch');
    expect(block3).toBeGreaterThan(block2);
    // the block's accessible name reuses the existing notif.title key
    const section = source.match(/<section class="block" aria-label=\{translate\(\$locale, 'notif\.title'\)\}/);
    expect(section).toBeTruthy();
    // three switches with their §4.40.H labels — RU first
    for (const row of NOTIF_ROWS) {
      const sw = screen.getByRole('switch', { name: ru[row.key] }) as HTMLInputElement;
      expect(sw.id).toBe(row.id);
      expect(sw.getAttribute('aria-checked')).toBe('true'); // default all-on
    }
    // §4.42.A: the dialog/finished rows are GONE — no switches remain
    expect(document.body.textContent).not.toContain('Новые диалоги');
    expect(document.body.textContent).not.toContain('New dialogs');
    expect(document.body.textContent).not.toContain('Finished dialogs');
    // EN parity: the same rows re-render through the locale store
    setLocale('en');
    await tick();
    await tick();
    for (const row of NOTIF_ROWS) {
      expect(screen.getByRole('switch', { name: en[row.key] }).id).toBe(row.id);
    }
    setLocale('ru');
    await tick();
  });

  it('each row carries its §4.40.G leading glyph inside the Block 3 section (source-level)', () => {
    const source = readFileSync(
      join(WEB_ROOT, 'src/routes/profile/settings/+page.svelte'),
      'utf8'
    );
    // Block 3 = the LAST list-block section (its aria-label reuses notif.title)
    const sectionStart = source.indexOf("aria-label={translate($locale, 'notif.title')}");
    const sectionEnd = source.indexOf('</section>', sectionStart);
    const block3 = source.slice(sectionStart, sectionEnd);
    for (const row of NOTIF_ROWS) {
      expect(block3).toContain(`name="${row.glyph}"`);
      expect(block3).toContain(`for="${row.id}"`);
      expect(block3).toContain(row.key);
    }
    // the disable-all row is the FIRST row of the block (§4.40.H order)
    expect(block3.indexOf('toast-all-switch')).toBeLessThan(block3.indexOf('toast-handshake-switch'));
    // §4.42.A: no dialog/finished rows survive in the section
    expect(block3).not.toContain('toast-dialog-switch');
    expect(block3).not.toContain('toast-finished-switch');
    expect(block3).not.toContain('settings.notif.dialog');
    expect(block3).not.toContain('settings.notif.finished');
  });

  it('toggling a type writes bleak.toastPrefs (H6) — the spawn gate sees it instantly; the feed/dot surfaces are untouched', async () => {
    await renderPage();
    const sw = screen.getByRole('switch', { name: ru['settings.notif.contact'] }) as HTMLInputElement;
    await sw.click();
    expect(JSON.parse(localStorage.getItem('bleak.toastPrefs') ?? '{}')).toEqual({
      all: true,
      types: { handshake: true, contact: false }
    });
    expect(sw.getAttribute('aria-checked')).toBe('false');
    // re-enable restores the stored state
    await sw.click();
    expect(JSON.parse(localStorage.getItem('bleak.toastPrefs') ?? '{}')?.types?.contact).toBe(true);
  });

  it('the disable-all switch writes all:false — suppressing every pop-up regardless of the type toggles (H7)', async () => {
    await renderPage();
    const all = screen.getByRole('switch', { name: ru['settings.notif.all'] }) as HTMLInputElement;
    await all.click();
    const stored = JSON.parse(localStorage.getItem('bleak.toastPrefs') ?? '{}');
    expect(stored.all).toBe(false);
    // the type toggles stay as they were (independent rows)
    expect(stored.types).toEqual({
      handshake: true,
      contact: true
    });
    expect(all.getAttribute('aria-checked')).toBe('false');
  });

  it('the rows reuse the shared .switch anatomy — no new styles, tokens only (source-level)', () => {
    const source = readFileSync(
      join(WEB_ROOT, 'src/routes/profile/settings/+page.svelte'),
      'utf8'
    );
    // every Block 3 input is a checkbox with role="switch" in the toggle-row
    // anatomy (48px rows, leading glyph, trailing Switch — §4.29.B + §4.40.H)
    for (const row of NOTIF_ROWS) {
      expect(source).toMatch(
        new RegExp(`<input\\s+id="${row.id}"\\s+type="checkbox"\\s+role="switch"\\s+class="switch"`)
      );
    }
    // no raw hex anywhere in the page (sweep discipline)
    const style = source.slice(source.indexOf('<style>'));
    expect(style).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });
});
