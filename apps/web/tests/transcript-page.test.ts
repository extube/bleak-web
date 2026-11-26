/** /chats/[address] transcript page tests — LEAN suite (2026-11-17 slimming
 * pass, owner directive): one block per distinct behavior, micro/scroll
 * asserts removed (recorded in docs/verification-v2.md). Covers: oldest-first
 * render + header (public bio replaces theme chips), 2 s live poll, network
 * banner + recovery, poller teardown, warming row, 404 state, the §4.13.5
 * summary sheet (hardMatch on finished open, §4.15.C arcade contracts), the
 * §4.39.A/B placement keyed on Chat.done (TZ15-01 + Concept §55.10: the
 * footer's second ShareContactSlide in the former Summarization slot ONLY
 * when done — a non-interactive in-progress status while !done; the
 * summary badge as page chrome ONLY when done — the not-done disabled pill
 * removed; press opens the sheet with no new hard-match, the tz5-06
 * auto-open unchanged; the sheet's embedded slide share contracts), the
 * permanent NO-COMPOSER check (owner ruling 4; the
 * kickoff button left the dialog view — Concept §8.1.9), the v2.2 polish
 * (hh:mm times, date label, no kickoff, public info header), and the viewer
 * fallback (room-token retry, host-401 gate replication, no-token 401). */
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/svelte';
import { tick } from 'svelte';
import { readFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import { ApiError, NetworkError, type Chat, type Contact, type HardMatchResult, type Message, type Summary, type User } from '@bleak/api-client';
const { mockPage } = vi.hoisted(() => ({
  mockPage: {
    params: {} as Record<string, string | undefined>,
    url: new URL('http://localhost/chats/0xchat1')
  }
}));
vi.mock('$app/state', () => ({ page: mockPage }));

vi.mock('$app/navigation', () => ({ goto: vi.fn() }));
vi.mock('$app/paths', () => ({
  resolve: (route: string, params?: { address?: string }) =>
    params?.address ? route.replace('[address]', params.address) : route
}));

const apiRawMock = vi.hoisted(() => ({
  getChat: vi.fn(),
  listChatMessages: vi.fn()
}));

vi.mock('#lib/api/client', () => ({
  api: {
    getChat: vi.fn(),
    listChatMessages: vi.fn(),
    listRoomUsers: vi.fn(),
    shareContact: vi.fn(),
    hardMatch: vi.fn(),
    getRoom: vi.fn(),
    // §4.39.E-5 (TZ15-03): the incoming contact bubble source — the
    // EXISTING recipient-only read (GET /api/contact/{me}); no new endpoint.
    listContactsSharedWith: vi.fn()
  },
  apiRaw: apiRawMock,
  HOST_NOTICE_KEY: 'bleak.hostNotice'
}));

import { goto } from '$app/navigation';
import { api, apiRaw } from '#lib/api/client';
import { saveHostRoom, clearHostRoom } from '#lib/stores/hostSession';
import { identity } from '#lib/stores/identity';
import { contactPairMarks } from '../src/lib/stores/contactPairMarks';
import { summaries } from '../src/lib/stores/summaryCache';
import { codeHue } from '../src/lib/avatar/traits';
import { ringScoreOffset } from '../src/lib/chats/summary';
import Page from '../src/routes/chats/[address]/+page.svelte';
import { ru } from '../src/lib/i18n/ru';
import { en } from '../src/lib/i18n/en';

const ME = '0xme';
const ROOM = '0xroom';
const CHAT = '0xchat1';
const mockedApi = vi.mocked(api, true);
const mockedApiRaw = vi.mocked(apiRaw, true);

/** Source-level CSS assertions (jsdom resolves no component CSS). */
const WEB_ROOT = process.cwd().endsWith(sep + 'apps' + sep + 'web')
  ? process.cwd()
  : join(process.cwd(), 'apps', 'web');
const SHEET_SOURCE = readFileSync(join(WEB_ROOT, 'src/lib/components/SummarySheet.svelte'), 'utf8');
const PAGE_SOURCE = readFileSync(
  join(WEB_ROOT, 'src/routes/chats/[address]/+page.svelte'),
  'utf8'
);
// §4.39.E/F (TZ15-03): source-level CSS contracts of the touched bubbles
// (happy-dom resolves no component CSS).
const MESSAGE_BUBBLE_SOURCE = readFileSync(
  join(WEB_ROOT, 'src/lib/components/chats/MessageBubble.svelte'),
  'utf8'
);

const fixture = {
  chat: null as Chat | null,
  users: [] as User[],
  messages: [] as Message[],
  /** §4.39.E-5 (TZ15-03): the contacts shared WITH me (the recipient-only
   * listContactsSharedWith snapshot; newest first per the client contract). */
  contacts: [] as Contact[]
};

function secondsAgo(seconds: number): string {
  return new Date(Date.now() - seconds * 1000).toISOString();
}

function person(address: string, name: string): User {
  return {
    active: true,
    address,
    room: ROOM,
    name,
    greeting: '',
    public_bio: '',
    private_bio: '',
    language: 'ru',
    created_at: secondsAgo(600),
    updated_at: secondsAgo(600),
    deleted_at: null
  };
}

function baseChat(): Chat {
  return {
    address: CHAT,
    room: ROOM,
    phase: 'networking',
    phase_started_at: secondsAgo(300),
    scenario: 'ai-future',
    language: 'ru',
    created_at: secondsAgo(300),
    participants: [
      { chat: CHAT, user: ME },
      { chat: CHAT, user: '0xa' }
    ]
  };
}

function message(txId: string, from: string, content: string, seconds: number): Message {
  return {
    tx_id: txId,
    chat: CHAT,
    from,
    to: from === ME ? '0xa' : ME,
    content,
    created_at: secondsAgo(seconds)
  };
}

/** A contact-share record (§4.39.E): a Contact fixture at a given age. */
function contact(from: string, to: string, content: string, seconds: number): Contact {
  return {
    from,
    to,
    content,
    created_at: secondsAgo(seconds)
  };
}

/** A hard-match Summary fixture (§4.13.5): 5 checkpoints, given score. */
function summaryFixture(score: number): Summary {
  return {
    chat: CHAT,
    checkpoints: [
      { key: 'introductions', label: 'Both introduced themselves', closed: true },
      { key: 'goals', label: 'Goals were exchanged', closed: true },
      { key: 'details', label: 'Project details were discussed', closed: false },
      { key: 'next_step', label: 'A next step was agreed', closed: false },
      { key: 'contact', label: 'Contact details were exchanged', closed: false }
    ],
    created_at: secondsAgo(30),
    description: 'You discussed ceramics and agreed to exchange contacts.',
    room: ROOM,
    score,
    user_a: ME,
    user_b: '0xa'
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  mockPage.params = { address: CHAT };
  localStorage.clear();
  sessionStorage.clear();
  summaries.set(new Map()); // the §4.15.3.3 session cache resets per test
  contactPairMarks.set({}); // the §4.39.A pair-mark store resets per test
  localStorage.setItem(
    'bleak.identity',
    JSON.stringify({ roomAddress: ROOM, userAddress: ME, token: 'p-tok' })
  );
  identity.set({ roomAddress: ROOM, userAddress: ME, token: 'p-tok' });
  fixture.chat = baseChat();
  fixture.users = [person(ME, 'Я'), person('0xa', 'Алиса')];
  fixture.messages = [];
  fixture.contacts = [];
  mockedApi.getChat.mockImplementation(async () => structuredClone(fixture.chat ?? baseChat()));
  mockedApi.listRoomUsers.mockImplementation(async () => structuredClone(fixture.users));
  mockedApi.listChatMessages.mockImplementation(async () => structuredClone(fixture.messages));
  // §4.39.E-5 (TZ15-03): the incoming contacts snapshot — empty by default.
  mockedApi.listContactsSharedWith.mockImplementation(async () =>
    structuredClone(fixture.contacts)
  );
  mockedApiRaw.getChat.mockImplementation(async () => structuredClone(fixture.chat ?? baseChat()));
  mockedApiRaw.listChatMessages.mockImplementation(async () => structuredClone(fixture.messages));
  mockedApi.hardMatch.mockResolvedValue({ summary: summaryFixture(66), created: true });
  // §4.39.D (TZ15-02): the export header's room name — the existing room
  // endpoint read behind the transcript page's mount sync.
  mockedApi.getRoom.mockResolvedValue({
    address: ROOM,
    name: 'Керамика',
    description: '',
    language: 'ru',
    max_user: 20,
    created_at: secondsAgo(6000),
    updated_at: secondsAgo(6000),
    deleted_at: null
  });
});

afterEach(() => {
  cleanup();
  clearHostRoom();
  identity.set(null);
  localStorage.clear();
  sessionStorage.clear();
  contactPairMarks.set({});
});

async function renderPage(): Promise<void> {
  render(Page, { props: {} });
  await waitFor(() => expect(mockedApi.listChatMessages).toHaveBeenCalled());
  await tick();
  await tick();
}

function withMessages(...messages: Message[]): void {
  fixture.messages = messages;
}

describe('transcript rendering + live updates (§3.5 AC 1–4, 9, 12)', () => {
  it('renders oldest-first with mine/theirs alignment, speakers and the public-info header', async () => {
    fixture.users = [
      person(ME, 'Я'),
      { ...person('0xa', 'Алиса'), public_bio: 'Работаю с глиной' }
    ];
    withMessages(
      message('tx1', '0xa', 'Привет, я твой новый контакт.', 120),
      message('tx2', ME, 'Привет! Чем занимаешься?', 60),
      message('tx3', '0xa', 'Я работаю с глиной — делаю чашки и свистки.', 30)
    );
    await renderPage();
    const rows = document.querySelectorAll('ol.transcript > li');
    expect(rows).toHaveLength(3);
    expect(rows[0]?.getAttribute('aria-label')).toBe(
      `Алиса: ${'Привет, я твой новый контакт.'}`
    );
    expect(rows[0]?.classList.contains('mine')).toBe(false);
    expect(rows[1]?.classList.contains('mine')).toBe(true);
    expect(rows[0]?.textContent).toContain('Алиса');
    // header: counterpart name + the public info in place of theme chips
    expect(document.querySelector('h1')?.textContent).toBe('Алиса');
    expect(screen.getByText('Работаю с глиной')).toBeTruthy();
    expect(screen.queryByText('networking')).toBeNull();
    expect(screen.queryByText('ai-future')).toBeNull();
    // §4.10.5 color coding: THEIR bubbles carry the speaker's Deepa hue
    // (full opacity); OWN bubbles are muted — no deepa-* class at all.
    const bubbles = document.querySelectorAll('.bubble');
    expect(bubbles[0]?.classList.contains(codeHue('0xa'))).toBe(true);
    expect(bubbles[1]?.classList.contains('mine')).toBe(true);
    expect(bubbles[1]?.classList.contains(codeHue(ME))).toBe(false);
    expect(bubbles[1]?.className).not.toMatch(/deepa-[1-5]/);
    expect(bubbles[2]?.classList.contains(codeHue('0xa'))).toBe(true);
  });

  it('new messages appear within one 2 s poll tick without reload (AC 3)', async () => {
    await renderPage();
    expect(document.querySelectorAll('ol.transcript > li')).toHaveLength(0);

    withMessages(message('tx1', '0xa', 'Агенты начали говорить.', 5));
    await screen.findByText('Агенты начали говорить.', undefined, { timeout: 4000 });
    expect(document.querySelectorAll('ol.transcript > li')).toHaveLength(1);
  });

  it('network failure shows the banner while keeping the last transcript; recovery auto-dismisses (AC 9)', async () => {
    withMessages(message('tx1', '0xa', 'Первое сообщение.', 60));
    let fail = false;
    mockedApi.listChatMessages.mockImplementation(async () => {
      if (fail) throw new NetworkError('/api/chat/x/message', new Error('offline'));
      return structuredClone(fixture.messages);
    });

    await renderPage();
    expect(screen.getByText('Первое сообщение.')).toBeTruthy();

    fail = true;
    await screen.findByText(ru['common.error.network'], undefined, { timeout: 5000 });
    expect(screen.getByText('Первое сообщение.')).toBeTruthy();

    fail = false;
    await screen.getByRole('button', { name: ru['common.retry'] }).click();
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
  });

  it('leaving the page stops the 2 s poller (AC 12)', async () => {
    vi.useFakeTimers();
    try {
      render(Page, { props: {} });
      await vi.advanceTimersByTimeAsync(10);
      const callsAtMount = mockedApi.listChatMessages.mock.calls.length;
      expect(callsAtMount).toBeGreaterThan(0);

      cleanup();
      await vi.advanceTimersByTimeAsync(10_000);
      expect(mockedApi.listChatMessages.mock.calls.length).toBe(callsAtMount);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('v2.2 dialog polish (Concept §8.1.8/9/10, DESIGN §4.9.8/9/10)', () => {
  it('message times render as absolute 24-hour hh:mm (active locale), not relative', async () => {
    withMessages(message('tx1', '0xa', 'Первое сообщение.', 60));
    await renderPage();
    const time = document.querySelector('.time')?.textContent ?? '';
    expect(time).toMatch(/^\d{2}:\d{2}$/);
    expect(time).not.toContain('мин');
    const expected = new Intl.DateTimeFormat('ru-RU', {
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23'
    }).format(new Date(fixture.messages[0]?.created_at ?? ''));
    expect(time).toBe(expected);
  });

  it('a locale day+month date label sits centered above the first message; none while warming up', async () => {
    await renderPage();
    expect(document.querySelector('.date-label')).toBeNull();

    withMessages(message('tx1', '0xa', 'Первое сообщение.', 60));
    await screen.findByText('Первое сообщение.', undefined, { timeout: 4000 });
    const label = document.querySelector('.date-label');
    expect(label).toBeTruthy();
    const expected = new Intl.DateTimeFormat('ru-RU', {
      day: 'numeric',
      month: 'long'
    }).format(new Date(fixture.messages[0]?.created_at ?? ''));
    expect(label?.textContent).toBe(expected);
  });

  it('the kickoff button and its confirm are GONE from the dialog view (§8.1.9)', async () => {
    withMessages(message('tx1', '0xa', 'Привет.', 60));
    await renderPage();
    expect(document.querySelector('.kickoff')).toBeNull();
    expect(screen.queryByText(ru['chat.kickoff.confirm_title'] ?? '')).toBeNull();
    // The retired keys are gone from BOTH dictionaries (RU/EN parity kept).
    expect(ru).not.toHaveProperty('chat.kickoff');
    expect(ru).not.toHaveProperty('chat.kickoff.speaker');
    expect(en).not.toHaveProperty('chat.kickoff');
    expect(en).not.toHaveProperty('chat.kickoff.speaker');
  });

  it('the header shows the counterpart public bio when present and nothing extra when absent', async () => {
    withMessages(message('tx1', '0xa', 'Привет.', 60));
    // No public bio (fixture default) → no extra header line.
    await renderPage();
    expect(document.querySelector('.public-bio')).toBeNull();

    cleanup();
    fixture.users = [person(ME, 'Я'), { ...person('0xa', 'Алиса'), public_bio: 'Глинодел' }];
    render(Page, { props: {} });
    await screen.findByText('Привет.', undefined, { timeout: 4000 });
    await tick();
    const bio = document.querySelector('.public-bio');
    expect(bio?.textContent).toBe('Глинодел');
  });
});

describe('dialog finished state (CONCEPT §13 R2, DESIGN §4.13.2 — Chat.done is authoritative)', () => {
  it('done → the subtle finished indicator beside the header name', async () => {
    withMessages(message('tx1', '0xa', 'Прощальный ответ агентов.', 60));
    fixture.chat = { ...baseChat(), done: true };
    await renderPage();
    const indicator = document.querySelector('.finished-indicator');
    expect(indicator).toBeTruthy();
    // reuses the list's status wording (existing keys — RU/EN parity kept)
    expect(indicator?.textContent).toContain(ru['chats.status.finished']);
    expect(indicator?.querySelector('svg')).toBeTruthy();
    // and it must not appear for an ACTIVE dialog (see next test)
  });

  it('done missing/false → NO finished indicator (the default dialog state)', async () => {
    withMessages(message('tx1', '0xa', 'Привет.', 60));
    await renderPage(); // fixture.chat = baseChat() carries no done field
    expect(document.querySelector('.finished-indicator')).toBeNull();

    cleanup();
    fixture.chat = { ...baseChat(), done: false };
    render(Page, { props: {} });
    await screen.findByText('Привет.', undefined, { timeout: 4000 });
    await tick();
    expect(document.querySelector('.finished-indicator')).toBeNull();
  });
});

describe('summary sheet (CONCEPT §13.1.5, DESIGN §4.13.5 — hard-match on finished open)', () => {
  it('opening a FINISHED chat fires the once-only hardMatch(room, me, counterpart) and opens the sheet; a poll tick never re-fires it', async () => {
    withMessages(message('tx1', '0xa', 'Прощальный ответ агентов.', 60));
    fixture.chat = { ...baseChat(), done: true };
    await renderPage();

    expect(mockedApi.hardMatch).toHaveBeenCalledTimes(1);
    expect(mockedApi.hardMatch).toHaveBeenCalledWith(ROOM, ME, '0xa');
    expect(document.querySelector('[role="dialog"]')).toBeTruthy();

    // one more poll tick (a new message arrives) — still exactly one call
    withMessages(
      message('tx1', '0xa', 'Прощальный ответ агентов.', 60),
      message('tx2', ME, 'Спасибо!', 5)
    );
    await screen.findByText('Спасибо!', undefined, { timeout: 4000 });
    expect(mockedApi.hardMatch).toHaveBeenCalledTimes(1);
  });

  it('an ACTIVE chat never triggers the hard match nor opens the sheet', async () => {
    withMessages(message('tx1', '0xa', 'Привет.', 60));
    await renderPage(); // baseChat() carries no done field
    expect(mockedApi.hardMatch).not.toHaveBeenCalled();
    expect(document.querySelector('[role="dialog"]')).toBeNull();
  });

  it('the sheet renders the score ring from the Summary score and the checklist closed/open verbatim', async () => {
    withMessages(message('tx1', '0xa', 'Прощальный ответ агентов.', 60));
    fixture.chat = { ...baseChat(), done: true };
    mockedApi.hardMatch.mockResolvedValue({ summary: summaryFixture(66), created: true });
    await renderPage();
    await screen.findByText(ru['chat.summary.checklist'], undefined, { timeout: 4000 });

    const dialog = document.querySelector('[role="dialog"]');
    // the name captions under the frames are REMOVED (§4.15.6.1) — the
    // interlocutor's accessible name stays on the avatar art
    const themAvatar = dialog?.querySelector('.duel .side.them .mover [role="img"]');
    expect(themAvatar?.getAttribute('aria-label')).toBe('Алиса');
    // ring (§4.15.C-5): the arc's dashoffset target is c × (1 − score/100)
    const arc = dialog?.querySelector('.ring .arc');
    expect(arc).toBeTruthy();
    const match = arc?.getAttribute('style')?.match(/--ring-target:\s*([\d.]+)/);
    expect(Number(match?.[1])).toBeCloseTo(ringScoreOffset(66), 6);
    // the tally lands exactly on the ceil integer (§4.14.4, rAF count-up)
    await waitFor(() =>
      expect(dialog?.querySelector('.ring .score')?.textContent).toBe('66')
    );
    // description as a muted paragraph + server-provided labels verbatim
    expect(dialog?.textContent).toContain('You discussed ceramics');
    expect(dialog?.textContent).toContain('Both introduced themselves');
    const items = dialog?.querySelectorAll('.checkpoint');
    expect(items).toHaveLength(5);
    // closed → the check glyph; open → muted, no glyph
    expect(items?.[0]?.classList.contains('closed')).toBe(true);
    expect(items?.[0]?.querySelector('svg')).toBeTruthy();
    expect(items?.[2]?.classList.contains('closed')).toBe(false);
    expect(items?.[2]?.querySelector('svg')).toBeNull();
    // §4.15.5: the sheet background is the interlocutor's derived Deepa
    // hue again (the locked-purple scope superseded, Concept §15.3+15.4)
    expect(dialog?.classList.contains('arcade-sheet')).toBe(true);
    expect(dialog?.className).toMatch(/(?<![\w-])deepa-[1-5]/);
  });

  it('X close dismisses the sheet and the dialog renders normally afterwards', async () => {
    withMessages(message('tx1', '0xa', 'Прощальный ответ агентов.', 60));
    fixture.chat = { ...baseChat(), done: true };
    await renderPage();
    await screen.findByText(ru['chat.summary.checklist'], undefined, { timeout: 4000 });

    await (document.querySelector('[role="dialog"] .close') as HTMLButtonElement).click();
    await waitFor(() => expect(document.querySelector('[role="dialog"]')).toBeNull());
    // the transcript is untouched underneath; §4.39.A: the footer holds the
    // second slide instance and the Summarization control is the badge
    expect(screen.getByText('Прощальный ответ агентов.')).toBeTruthy();
    expect(document.querySelector('footer .share .slide')).toBeTruthy();
    expect(document.querySelector('.summary-badge')).toBeTruthy();
    expect(document.querySelector('footer .summary-open')).toBeNull();
    expect(mockedApi.hardMatch).toHaveBeenCalledTimes(1);
  });

  it('§4.39.B: the summary badge re-opens the sheet over a held Summary WITHOUT re-issuing the hard-match (once-per-pair holds)', async () => {
    withMessages(message('tx1', '0xa', 'Прощальный ответ агентов.', 60));
    fixture.chat = { ...baseChat(), done: true };
    await renderPage();
    await screen.findByText(ru['chat.summary.checklist'], undefined, { timeout: 4000 });
    expect(mockedApi.hardMatch).toHaveBeenCalledTimes(1);

    // close the auto-opened sheet, then press the badge
    await (document.querySelector('[role="dialog"] .close') as HTMLButtonElement).click();
    await waitFor(() => expect(document.querySelector('[role="dialog"]')).toBeNull());

    await (document.querySelector('.summary-badge') as HTMLButtonElement).click();
    await waitFor(() => expect(document.querySelector('[role="dialog"]')).toBeTruthy());
    await screen.findByText(ru['chat.summary.checklist'], undefined, { timeout: 4000 });
    // the stored Summary is re-shown — no second hard-match call
    expect(mockedApi.hardMatch).toHaveBeenCalledTimes(1);
  });

  it('§4.15.C-6 (the 80/50 re-cut): score >= 80 adds the celebration class; < 80 does not', async () => {
    withMessages(message('tx1', '0xa', 'Прощальный ответ агентов.', 60));
    fixture.chat = { ...baseChat(), done: true };
    mockedApi.hardMatch.mockResolvedValue({ summary: summaryFixture(90), created: true });
    await renderPage();
    await screen.findByText(ru['chat.summary.checklist'], undefined, { timeout: 4000 });
    const sheet = document.querySelector('[role="dialog"]');
    expect(sheet?.classList.contains('celebrate')).toBe(true);
    expect(sheet?.querySelectorAll('.spark').length).toBeGreaterThan(0);

    cleanup();
    // each re-render is a FRESH summarization for this tier test — the
    // §4.15.3.3 session cache would legitimately answer with the earlier
    // cached Summary, so it resets between renders here
    summaries.set(new Map());
    // GREAT is inclusive of 80 (owner revision, 2026-11-20)
    mockedApi.hardMatch.mockResolvedValue({ summary: summaryFixture(80), created: true });
    render(Page, { props: {} });
    await screen.findByText(ru['chat.summary.checklist'], undefined, { timeout: 4000 });
    expect(document.querySelector('[role="dialog"]')?.classList.contains('celebrate')).toBe(true);

    cleanup();
    summaries.set(new Map());
    mockedApi.hardMatch.mockResolvedValue({ summary: summaryFixture(79), created: true });
    render(Page, { props: {} });
    await screen.findByText(ru['chat.summary.checklist'], undefined, { timeout: 4000 });
    expect(document.querySelector('[role="dialog"]')?.classList.contains('celebrate')).toBe(false);
  });

  it('the share-contact slide is embedded in the sheet sharing to the counterpart', async () => {
    withMessages(message('tx1', '0xa', 'Прощальный ответ агентов.', 60));
    fixture.chat = { ...baseChat(), done: true };
    localStorage.setItem('bleak.contactCard', JSON.stringify({ '0xroom|0xme': 'telegram: @me' }));
    await renderPage();
    await screen.findByText(ru['chat.summary.checklist'], undefined, { timeout: 4000 });

    const dialog = document.querySelector('[role="dialog"]');
    const sheetSlide = dialog?.querySelector('.slide');
    expect(sheetSlide).toBeTruthy();
    // the SHEET-variant hint is the sheet's own copy (§4.15.C-8/§4.15.E)
    expect(sheetSlide?.textContent).toContain(ru['chat.contact_share.sheet_label']);
    // completing the EMBEDDED slide fires the same share (to = counterpart)
    mockedApi.shareContact.mockResolvedValue({
      content: 'telegram: @me',
      created_at: new Date().toISOString(),
      from: ME,
      to: '0xa'
    });
    await (sheetSlide?.querySelector('.thumb') as HTMLButtonElement).click();
    await waitFor(() =>
      expect(mockedApi.shareContact).toHaveBeenCalledWith('0xa', 'telegram: @me', ME)
    );
  });

  it('a hardMatch failure surfaces inline with retry and never crashes the transcript', async () => {
    withMessages(message('tx1', '0xa', 'Прощальный ответ агентов.', 60));
    fixture.chat = { ...baseChat(), done: true };
    mockedApi.hardMatch.mockRejectedValue(new NetworkError('/api/hard-match', new Error('offline')));
    await renderPage();
    await screen.findByText(ru['common.error.network'], undefined, { timeout: 4000 });
    expect(document.querySelector('.ring')).toBeNull();
    // retry affordance re-issues the call; the transcript stays intact
    mockedApi.hardMatch.mockResolvedValue({ summary: summaryFixture(66), created: true });
    await screen.getByRole('button', { name: ru['common.retry'] }).click();
    await screen.findByText(ru['chat.summary.checklist'], undefined, { timeout: 4000 });
    expect(screen.getByText('Прощальный ответ агентов.')).toBeTruthy();
  });
});

describe('§4.15.3.3 lazy background summary fetch + animated loading (Concept §18.3)', () => {
  /**
   * A deferred hardMatch mock: the background fetch stays pending until the
   * test releases it — the loading-while-pending window.
   */
  function deferHardMatch(): (summary: Summary) => void {
    let release: ((summary: Summary) => void) | undefined;
    mockedApi.hardMatch.mockImplementation(
      () =>
        new Promise<HardMatchResult>((resolve) => {
          release = (summary) => resolve({ summary, created: true });
        })
    );
    return (summary) => release?.(summary);
  }

  it('the fetch fires on done-observation (the background cadence) and the sheet shows the animated loading state while pending, swapping to the summary when it lands', async () => {
    withMessages(message('tx1', '0xa', 'Прощальный ответ агентов.', 60));
    fixture.chat = { ...baseChat(), done: true };
    const release = deferHardMatch();

    await renderPage();
    // the background fetch started at done-observation — before any open
    expect(mockedApi.hardMatch).toHaveBeenCalledTimes(1);
    expect(mockedApi.hardMatch).toHaveBeenCalledWith(ROOM, ME, '0xa');
    // the auto-opened sheet reads the cache: nothing there yet → the
    // animated loading state, no ring, no checklist
    expect(screen.getByText(ru['chat.summary.loading'])).toBeTruthy();
    expect(document.querySelector('.loading .dot')).toBeTruthy();
    expect(document.querySelector('.ring')).toBeNull();

    // the fetch lands while the sheet is open → the content swaps in
    release(summaryFixture(66));
    await screen.findByText(ru['chat.summary.checklist'], undefined, { timeout: 4000 });
    expect(screen.queryByText(ru['chat.summary.loading'])).toBeNull();
    // still exactly one background fetch
    expect(mockedApi.hardMatch).toHaveBeenCalledTimes(1);
  });

  it('cache hit on re-open: a re-mount shows the cached Summary instantly — no second hardMatch, no loading row', async () => {
    withMessages(message('tx1', '0xa', 'Прощальный ответ агентов.', 60));
    fixture.chat = { ...baseChat(), done: true };
    await renderPage();
    await screen.findByText(ru['chat.summary.checklist'], undefined, { timeout: 4000 });
    expect(mockedApi.hardMatch).toHaveBeenCalledTimes(1);

    cleanup();
    render(Page, { props: {} }); // re-enter the same finished chat
    await waitFor(() => expect(document.querySelector('[role="dialog"]')).toBeTruthy());
    await screen.findByText(ru['chat.summary.checklist'], undefined, { timeout: 2000 });
    expect(screen.queryByText(ru['chat.summary.loading'])).toBeNull();
    expect(mockedApi.hardMatch).toHaveBeenCalledTimes(1); // the session cache answered
  });

  it('the manual summary badge never forces a second request — it opens the sheet over the pending state (no double-post)', async () => {
    withMessages(message('tx1', '0xa', 'Прощальный ответ агентов.', 60));
    fixture.chat = { ...baseChat(), done: true };
    const release = deferHardMatch();
    await renderPage();
    expect(mockedApi.hardMatch).toHaveBeenCalledTimes(1);

    await (document.querySelector('[role="dialog"] .close') as HTMLButtonElement).click();
    await waitFor(() => expect(document.querySelector('[role="dialog"]')).toBeNull());

    // the badge opens the sheet over the still-pending background
    // fetch — the loading state shows, and NO second request is posted
    await (document.querySelector('.summary-badge') as HTMLButtonElement).click();
    await waitFor(() => expect(document.querySelector('[role="dialog"]')).toBeTruthy());
    expect(screen.getByText(ru['chat.summary.loading'])).toBeTruthy();
    expect(mockedApi.hardMatch).toHaveBeenCalledTimes(1);

    release(summaryFixture(66));
    await screen.findByText(ru['chat.summary.checklist'], undefined, { timeout: 4000 });
    expect(mockedApi.hardMatch).toHaveBeenCalledTimes(1);
  });

  it('the animated loading state respects reduced motion (the delay zeroing covers the dots)', async () => {
    // source-level contract (jsdom resolves no component CSS): the dots'
    // staggered delays collapse under prefers-reduced-motion, and the
    // animation is transform/opacity only (§4.6)
    expect(SHEET_SOURCE).toContain('animation: loading-pulse 1.2s steps(2, jump-none) infinite');
    expect(SHEET_SOURCE).toMatch(/@keyframes loading-pulse\s*\{[\s\S]*?opacity: 0\.25/);
    expect(SHEET_SOURCE).toMatch(
      /@media \(prefers-reduced-motion: reduce\)\s*\{[\s\S]*?\.loading \.dot\s*\{[\s\S]*?animation-delay: 0ms/
    );
  });
});

describe('v2.3 chat colors (Concept §9.1.5, DESIGN §4.10.5 — Deepa palette)', () => {
  it('their bubbles keep the full-opacity Deepa hue background; own bubbles are muted (no Deepa hue)', async () => {
    withMessages(
      message('tx1', '0xa', 'Привет, я твой новый контакт.', 60),
      message('tx2', ME, 'Привет! Чем занимаешься?', 30)
    );
    await renderPage();
    const bubbles = document.querySelectorAll('.bubble');
    // theirs: the speaker's Deepa hue (the class IS the hue name)
    expect(bubbles[0]?.classList.contains(codeHue('0xa'))).toBe(true);
    // mine: the muted neutral surface — never MY Deepa hue
    expect(bubbles[1]?.classList.contains('mine')).toBe(true);
    expect(bubbles[1]?.classList.contains(codeHue(ME))).toBe(false);
    expect(bubbles[1]?.className).not.toMatch(/deepa-[1-5]/);
  });
});

describe('states: 404 + §4.39.A/B placement (footer slide; the badge is page chrome)', () => {
  it('404 chat renders the not-found state with a working link back to /chats (AC 8)', async () => {
    mockedApi.getChat.mockRejectedValue(new ApiError(404, `/api/chat/${CHAT}`, 'chat not found'));
    render(Page, { props: {} });
    await screen.findByText(ru['chat.not_found'], undefined, { timeout: 4000 });
    await screen.getByRole('button', { name: ru['chat.back_to_list'] }).click();
    expect(goto).toHaveBeenCalledWith('/chats');
  });

  it('§4.39.A/§4.39.B placement, keyed on Chat.done (§55.10): !done → the non-interactive footer status + no badge; done → the slide + the badge', async () => {
    withMessages(message('tx1', '0xa', 'Привет.', 60));
    await renderPage(); // active dialog (baseChat() carries no done field)
    expect(document.querySelector('footer .share .slide')).toBeNull();
    const status = document.querySelector('footer .footer-status');
    expect(status).toBeTruthy();
    expect(status?.getAttribute('role')).toBe('status');
    expect(status?.textContent).toContain(ru['chat.summary.open.disabled']);
    expect(document.querySelector('.summary-badge')).toBeNull();
    expect(document.querySelector('footer .summary-open')).toBeNull();

    cleanup();
    withMessages(message('tx1', '0xa', 'Прощальный ответ агентов.', 60));
    fixture.chat = { ...baseChat(), done: true };
    render(Page, { props: {} });
    await screen.findByText('Прощальный ответ агентов.', undefined, { timeout: 4000 });
    await tick();
    expect(document.querySelector('footer .share .slide')).toBeTruthy();
    expect(document.querySelector('footer .footer-status')).toBeNull();
    expect(document.querySelector('.summary-badge')).toBeTruthy();
    expect(document.querySelector('footer .summary-open')).toBeNull();
  });

  it('§55.10: while !done NOTHING shares — the footer status is a plain status <p>, no swipe target, no badge markup at all', async () => {
    withMessages(message('tx1', '0xa', 'Привет.', 60));
    await renderPage(); // baseChat() carries no done field
    // the in-progress phrase is carried by NO interactive control: the
    // badge is gone (§55.10 removes the disabled pill) and the status is
    // a plain <p role="status"> — no button/a renders the phrase
    const phrase = ru['chat.summary.open.disabled'];
    const phraseButtons = Array.from(document.querySelectorAll('button, a')).filter(
      (el) => el.textContent?.includes(phrase)
    );
    expect(phraseButtons).toHaveLength(0);
    // no swipe affordance / share gesture target while !done
    expect(document.querySelector('footer .share .slide')).toBeNull();
    expect(document.querySelector('footer .thumb')).toBeNull();
    // and no share call fires (there is nothing to fire it)
    expect(mockedApi.shareContact).not.toHaveBeenCalled();
  });

  it('§4.39.B: a FINISHED dialog → the badge shows the Meeting-summary label in the accent treatment; pressing it opens the sheet', async () => {
    withMessages(message('tx1', '0xa', 'Прощальный ответ агентов.', 60));
    fixture.chat = { ...baseChat(), done: true };
    await renderPage();
    const badge = document.querySelector('.summary-badge') as HTMLButtonElement;
    expect(badge).toBeTruthy();
    expect(badge.disabled).toBe(false);
    expect(badge.getAttribute('aria-disabled')).toBeNull();
    expect(badge.textContent).toContain(ru['chat.summary.open']);
    // the page-chrome anatomy: the dialog-lines glyph + the label
    expect(badge.querySelector('svg')).toBeTruthy();

    // the tz5-06 auto-open already opened the sheet once — close it and
    // press the badge: the sheet re-opens on demand
    await (document.querySelector('[role="dialog"] .close') as HTMLButtonElement).click();
    await waitFor(() => expect(document.querySelector('[role="dialog"]')).toBeNull());
    await badge.click();
    await waitFor(() => expect(document.querySelector('[role="dialog"]')).toBeTruthy());
    // the re-open carried no new hard-match (once-per-pair holds)
    expect(mockedApi.hardMatch).toHaveBeenCalledTimes(1);
  });

  it('§4.39.B placement: the badge is page chrome pinned at the sheet top-edge offset over the transcript (36px pill, not sheet content)', async () => {
    // DOM: the badge renders OUTSIDE the dialog (the page owns it)
    withMessages(message('tx1', '0xa', 'Прощальный ответ агентов.', 60));
    fixture.chat = { ...baseChat(), done: true };
    await renderPage();
    const badge = document.querySelector('.page > .summary-badge, .summary-badge');
    expect(badge).toBeTruthy();
    expect(document.querySelector('[role="dialog"]')?.querySelector('.summary-badge')).toBeNull();
    // CSS (jsdom resolves no component CSS): the fixed pin + the exact top
    // edge + the 36px pill anatomy + the press/focus discipline
    const badgeBlock = PAGE_SOURCE.match(/\.summary-badge\s*\{[\s\S]*?\}/)?.[0] ?? '';
    expect(badgeBlock).toContain('position: fixed');
    expect(badgeBlock).toContain('top: max(10dvh, calc(56px + var(--space-2)))');
    expect(badgeBlock).toContain('height: 36px');
    expect(badgeBlock).toContain('border-radius: var(--radius-pill)');
    expect(badgeBlock).toContain('padding: 0 16px');
    expect(badgeBlock).toContain('gap: var(--space-2)');
    expect(badgeBlock).toContain('font-size: 14px');
    expect(badgeBlock).toContain(
      'background: color-mix(in srgb, var(--color-accent) 18%, transparent)'
    );
    expect(badgeBlock).toContain(
      'border: 1px solid color-mix(in srgb, var(--color-accent) 55%, transparent)'
    );
    const pageCss = PAGE_SOURCE;
    expect(pageCss).toContain('transform: translateX(-50%) scale(0.97)');
    expect(pageCss).toMatch(/transition: transform 90ms ease-out/);
    // the transcript's initial top padding grows by badge height + 12px
    const columnBlock = PAGE_SOURCE.match(/\.column\s*\{[\s\S]*?\}/)?.[0] ?? '';
    expect(columnBlock).toContain('padding-top: 48px');
  });

  it('§55.10: the disabled/not-done badge state is GONE from the source — the badge renders only under {#if done}', () => {
    // the disabled ink/surface block was removed with the state (§55.10)
    expect(PAGE_SOURCE).not.toContain('.summary-badge:disabled');
    // the badge button carries no disabled wiring and no phrase ternary:
    // it renders ONLY when `done`, always the enabled opener
    const badgeButton = PAGE_SOURCE.match(/<button[^>]*class="summary-badge"[^>]*>/)?.[0] ?? '';
    expect(badgeButton).not.toContain('disabled');
    expect(badgeButton).not.toContain('aria-disabled');
    // the badge renders inside a `{#if done}` block whose body carries no
    // disabled/in-progress phrase (the ternary label is gone)
    const badgeBlock = PAGE_SOURCE.match(
      /\{#if done\}\s*\n\s*<button[\s\S]*?class="summary-badge"[\s\S]*?\{\/if\}/
    );
    expect(badgeBlock).toBeTruthy();
    expect(badgeBlock?.[0]).not.toContain('chat.summary.open.disabled');
  });

  it('§4.15.B: a finished dialog + no local card → the SHEET slide stays disabled with the no-card hint', async () => {
    withMessages(message('tx1', '0xa', 'Прощальный ответ агентов.', 60));
    fixture.chat = { ...baseChat(), done: true };
    await renderPage();
    await screen.findByText(ru['chat.summary.checklist'], undefined, { timeout: 4000 });
    const slide = document.querySelector('[role="dialog"] .slide');
    expect(slide).toBeTruthy();
    expect(slide?.getAttribute('aria-disabled')).toBe('true');
    expect(slide?.textContent).toContain(ru['chat.contact_share.no_card']);
    expect((slide?.querySelector('.thumb') as HTMLButtonElement | null)?.disabled).toBe(true);
    expect(mockedApi.shareContact).not.toHaveBeenCalled();
  });

  it('§4.15.B: a finished dialog + a stored card → completing the SHEET slide shares it (to=counterpart, from=me) and lands the shared state (201)', async () => {
    withMessages(message('tx1', '0xa', 'Прощальный ответ агентов.', 60));
    fixture.chat = { ...baseChat(), done: true };
    localStorage.setItem(
      'bleak.contactCard',
      JSON.stringify({ '0xroom|0xme': 'telegram: @me' })
    );
    mockedApi.shareContact.mockResolvedValue({
      content: 'telegram: @me',
      created_at: new Date().toISOString(),
      from: ME,
      to: '0xa'
    });
    await renderPage();
    await screen.findByText(ru['chat.summary.checklist'], undefined, { timeout: 4000 });
    const slide = document.querySelector('[role="dialog"] .slide');
    expect(slide?.getAttribute('aria-disabled')).toBe('false');
    expect(slide?.textContent).toContain(ru['chat.contact_share.sheet_label']);
    await (slide?.querySelector('.thumb') as HTMLButtonElement).click();
    await waitFor(() =>
      expect(mockedApi.shareContact).toHaveBeenCalledWith('0xa', 'telegram: @me', ME)
    );
    // The 201 lands the shared state + the chat-keyed pair mark; a gesture
    // made in the sheet swaps the hint to the completion copy (§4.15.C-8).
    await waitFor(() =>
      expect(document.querySelector('[role="dialog"] .slide')?.textContent).toContain(
        ru['chat.contact_share.shared_done']
      )
    );
    expect(document.querySelector('[role="dialog"] .slide')?.querySelector('svg')).toBeTruthy();
    // §4.14.1: the shared TRANSITION plays the slide's 12-flake confetti
    const confetti = document
      .querySelector('[role="dialog"] .slide')
      ?.querySelector('.confetti');
    expect(confetti).toBeTruthy();
    expect(confetti?.querySelectorAll('.flake')).toHaveLength(12);
    // §4.39.A-2: the chat-keyed pair mark (stores/contactPairMarks.ts)
    expect(
      JSON.parse(localStorage.getItem('bleak.contactPairMarks') ?? '{}')
    ).toMatchObject({
      '0xchat1': { counterpart: '0xa', content: 'telegram: @me', createdAt: expect.any(String) }
    });
  });

  it('§4.15.B: a repeated share answers 409 — the shared state, NEVER an error (once per pair)', async () => {
    withMessages(message('tx1', '0xa', 'Прощальный ответ агентов.', 60));
    fixture.chat = { ...baseChat(), done: true };
    localStorage.setItem(
      'bleak.contactCard',
      JSON.stringify({ '0xroom|0xme': 'telegram: @me' })
    );
    mockedApi.shareContact.mockRejectedValue(
      new ApiError(409, '/api/contact', 'contact already shared')
    );
    await renderPage();
    await screen.findByText(ru['chat.summary.checklist'], undefined, { timeout: 4000 });
    await (
      document.querySelector('[role="dialog"] .slide')?.querySelector('.thumb') as HTMLButtonElement
    ).click();
    await waitFor(() =>
      expect(mockedApi.shareContact).toHaveBeenCalledWith('0xa', 'telegram: @me', ME)
    );
    // the sheet treats the 409 as the success moment (§4.14.1): the
    // gesture-made completion copy + the confetti, never an alert
    await waitFor(() =>
      expect(document.querySelector('[role="dialog"] .slide')?.textContent).toContain(
        ru['chat.contact_share.shared_done']
      )
    );
    expect(screen.queryByRole('alert')).toBeNull(); // 409 is not an error
    expect(document.querySelector('[role="dialog"] .slide')?.querySelector('.confetti')).toBeTruthy();
    expect(
      JSON.parse(localStorage.getItem('bleak.contactPairMarks') ?? '{}')
    ).toMatchObject({
      '0xchat1': { counterpart: '0xa', createdAt: expect.any(String) }
    });
  });

  it('§4.15.B: a locally marked pair renders the SHEET slide shared WITHOUT any share call (no confetti replay)', async () => {
    withMessages(message('tx1', '0xa', 'Прощальный ответ агентов.', 60));
    fixture.chat = { ...baseChat(), done: true };
    localStorage.setItem(
      'bleak.contactCard',
      JSON.stringify({ '0xroom|0xme': 'telegram: @me' })
    );
    localStorage.setItem(
      'bleak.contactPairMarks',
      JSON.stringify({
        '0xchat1': {
          counterpart: '0xa',
          content: 'telegram: @me',
          createdAt: '2026-11-19T10:00:00.000Z'
        }
      })
    );
    await renderPage();
    await screen.findByText(ru['chat.summary.checklist'], undefined, { timeout: 4000 });
    const slide = document.querySelector('[role="dialog"] .slide');
    // no gesture was made here → the 409 "already shared" label, not the
    // completion copy (§4.15.C-8 replay gating)
    expect(slide?.textContent).toContain(ru['chat.contact_share.shared']);
    expect(slide?.textContent).not.toContain(ru['chat.contact_share.shared_done']);
    expect(mockedApi.shareContact).not.toHaveBeenCalled();
    // §4.14.1: an already-shared hydration does NOT replay the confetti —
    // it celebrates only a completion gesture followed by the shared state
    expect(slide?.querySelector('.confetti')).toBeNull();
    expect(document.querySelector('[role="dialog"] .confetti')).toBeNull();
  });

  it('§4.15.B.1: a failed share (400) surfaces through the SHEET only — the slide returns armed, no footer alert', async () => {
    withMessages(message('tx1', '0xa', 'Прощальный ответ агентов.', 60));
    fixture.chat = { ...baseChat(), done: true };
    localStorage.setItem(
      'bleak.contactCard',
      JSON.stringify({ '0xroom|0xme': 'telegram: @me' })
    );
    mockedApi.shareContact.mockRejectedValue(
      new ApiError(400, '/api/contact', 'content must be 1..255 symbols')
    );
    await renderPage();
    await screen.findByText(ru['chat.summary.checklist'], undefined, { timeout: 4000 });
    await (
      document.querySelector('[role="dialog"] .slide')?.querySelector('.thumb') as HTMLButtonElement
    ).click();
    await waitFor(() =>
      expect(mockedApi.shareContact).toHaveBeenCalledWith('0xa', 'telegram: @me', ME)
    );
    await tick();
    await tick();
    // No alert anywhere (the footer alert left with the slide — §4.15.B.1);
    // the pair was NOT marked shared.
    expect(screen.queryByRole('alert')).toBeNull();
    expect(localStorage.getItem('bleak.contactPairMarks')).toBeNull();
    // The control stays armed — the sheet's slide is the failure surface.
    const slide = document.querySelector('[role="dialog"] .slide');
    expect(
      (slide?.querySelector('.thumb') as HTMLButtonElement).disabled
    ).toBe(false);
    // §4.14.1: a failed share is never celebrated — no confetti, and the
    // candy-cane stripes return with the armed state
    expect(slide?.querySelector('.confetti')).toBeNull();
    expect(slide?.querySelector('.candy')).toBeTruthy();
  });
});

describe('NO-COMPOSER (owner ruling 4, permanent — §3.5 AC 13)', () => {
  it('the transcript UI contains no input/textarea/send control; outside the §4.15.C sheet the buttons are the back control, the summary badge and the footer slide thumb', async () => {
    withMessages(message('tx1', '0xa', 'Прощальный ответ агентов.', 60));
    fixture.chat = { ...baseChat(), done: true };
    await renderPage();

    const root = document.querySelector('.page');
    expect(root).toBeTruthy();
    // no composer of any kind, in any state (badge + slide are NOT ones)
    expect(root?.querySelector('input, textarea, [contenteditable="true"]')).toBeNull();
    expect(root?.querySelector('form')).toBeNull();
    // The summary sheet is a dialog overlay, not a composer — its own
    // controls (X close, its embedded slide thumb) sit INSIDE it and are
    // excluded from the page-level count.
    const dialog = document.querySelector('[role="dialog"]');
    const buttons = Array.from(root?.querySelectorAll('button') ?? []).filter(
      (button) => !(dialog && dialog.contains(button))
    );
    const labels = buttons.map(
      (button) =>
        button.textContent?.trim() || button.getAttribute('aria-label') || ''
    );
    expect(labels).toContain(ru['common.back']);
    // the summary badge is the page-chrome control (§4.39.B); the footer
    // slide thumb's accessible name carries the disabled hint (§4.39.A —
    // no card in this fixture)
    expect(labels).toContain(ru['chat.summary.open']);
    expect(labels).toContain(ru['chat.contact_share.no_card']);
    // every button outside the sheet: back + badge + footer thumb
    expect(buttons).toHaveLength(3);
    // POST /api/message is not wired: the api mock exposes no sendMessage usage
    expect(mockedApi).not.toHaveProperty('sendMessage');
  });

  it('the ACTIVE dialog has the back control and the non-interactive footer status — no badge, no slide thumb (§55.10)', async () => {
    withMessages(message('tx1', '0xa', 'Привет.', 60));
    await renderPage(); // baseChat() carries no done field

    const root = document.querySelector('.page');
    expect(root?.querySelector('input, textarea, [contenteditable="true"]')).toBeNull();
    expect(root?.querySelector('form')).toBeNull();
    const buttons = Array.from(root?.querySelectorAll('button') ?? []);
    const labels = buttons.map(
      (button) =>
        button.textContent?.trim() || button.getAttribute('aria-label') || ''
    );
    expect(labels).toContain(ru['common.back']);
    // §55.10: while !done the badge is GONE (no disabled pill) and the
    // footer slide thumb is GONE (the non-interactive status replaces it)
    expect(labels).not.toContain(ru['chat.summary.open.disabled']);
    expect(labels).not.toContain(ru['chat.contact_share.no_card']);
    // the only control outside the sheet is the back button
    expect(buttons).toHaveLength(1);
    // the footer status carries the phrase as plain status text
    expect(
      document.querySelector('footer .footer-status')?.textContent
    ).toContain(ru['chat.summary.open.disabled']);
    expect(mockedApi).not.toHaveProperty('sendMessage');
  });
});

describe('§4.39.E/F contact bubbles + contact parsing (TZ15-03, Concept §55.5/55.6)', () => {
  it('§4.39.E: completing the FOOTER slide renders the outgoing contact bubble immediately on the right — the motif, the kind glyph, the «Контакт» chip', async () => {
    localStorage.setItem('bleak.contactCard', JSON.stringify({ '0xroom|0xme': 'telegram: @me' }));
    mockedApi.shareContact.mockResolvedValue({
      content: 'telegram: @me',
      created_at: new Date().toISOString(),
      from: ME,
      to: '0xa'
    });
    withMessages(message('tx1', '0xa', 'Привет, я твой новый контакт.', 120));
    // §55.10: the footer slide exists only on the finished dialog — the
    // done flag arms it (the auto-opened sheet sits on top, harmless)
    fixture.chat = { ...baseChat(), done: true };
    await renderPage();
    expect(document.querySelector('.bubble.contact')).toBeNull();

    await (
      document.querySelector('footer .share .slide .thumb') as HTMLButtonElement
    ).click();
    await waitFor(() => expect(document.querySelector('.bubble.contact')).toBeTruthy());
    const row = document.querySelector('.bubble.contact')?.closest('li') as HTMLElement;
    // aligned as mine (right)
    expect(row.classList.contains('mine')).toBe(true);
    expect(row.textContent).toContain(ru['chat.contact.bubble.label']);
    expect(row.textContent).toContain('telegram: @me');
    expect(row.querySelector('svg')).toBeTruthy();
    // no new endpoint: the only call is the existing share POST
    expect(mockedApi.shareContact).toHaveBeenCalledTimes(1);
  });

  it('§4.39.E: a listContactsSharedWith record from the counterpart renders a theirs-side bubble within one poll tick', async () => {
    withMessages(message('tx1', '0xa', 'Привет!', 120));
    await renderPage();
    expect(document.querySelector('.bubble.contact')).toBeNull();

    fixture.contacts = [contact('0xa', ME, 'мой телеграм: tg: @alisa', 30)];
    await waitFor(
      () => expect(document.querySelectorAll('.bubble.contact')).toHaveLength(1),
      { timeout: 4000 }
    );
    const row = document.querySelector('.bubble.contact')?.closest('li') as HTMLElement;
    // aligned as theirs (left), sharer caption, accessible name
    expect(row.classList.contains('mine')).toBe(false);
    expect(row.textContent).toContain(ru['chat.contact.bubble.label']);
    expect(row.getAttribute('aria-label')).toContain('Алиса');
  });

  it('§4.39.E: contact bubbles merge with the messages by timestamp (an incoming record between two messages)', async () => {
    withMessages(message('tx1', '0xa', 'первое', 120), message('tx2', '0xa', 'второе', 30));
    fixture.contacts = [contact('0xa', ME, 'строка контакта', 60)];
    await renderPage();
    // the incoming read rides the poll tick — within one tick the bubble
    // lands in its timestamp position among the messages
    await waitFor(() => expect(document.querySelectorAll('ol.transcript > li')).toHaveLength(3), {
      timeout: 4000
    });
    const rows = document.querySelectorAll('ol.transcript > li');
    expect(rows[0]?.textContent).toContain('первое');
    expect(rows[1]?.querySelector('.bubble.contact')).toBeTruthy();
    expect(rows[2]?.textContent).toContain('второе');
  });

  it('§4.39.E: a reload keeps the outgoing bubble (the persisted pair mark) with no share call', async () => {
    localStorage.setItem(
      'bleak.contactPairMarks',
      JSON.stringify({
        '0xchat1': {
          counterpart: '0xa',
          content: 'telegram: @me',
          createdAt: '2026-11-19T10:00:00.000Z'
        }
      })
    );
    withMessages(message('tx1', '0xa', 'Привет.', 120));
    await renderPage();
    const row = document.querySelector('.bubble.contact')?.closest('li') as HTMLElement;
    expect(row).toBeTruthy();
    expect(row.classList.contains('mine')).toBe(true);
    expect(row.textContent).toContain('telegram: @me');
    expect(mockedApi.shareContact).not.toHaveBeenCalled();
  });

  it('§4.39.F as amended §4.41.F: phones/emails/@nicks are underlined in ordinary messages (currentColor ink) with the side icon swapped (mine LEFT, theirs RIGHT)', async () => {
    withMessages(
      message('tx1', '0xa', 'звони +7 (999) 123-45-67', 120),
      message('tx2', ME, 'лови tg: @ivan', 60)
    );
    await renderPage();
    const rows = document.querySelectorAll('ol.transcript > li');
    const theirsRow = rows[0] as HTMLElement;
    expect(theirsRow.classList.contains('mine')).toBe(false);
    const theirsMatch = theirsRow.querySelector('a.match') as HTMLAnchorElement;
    expect(theirsMatch.getAttribute('href')).toBe('tel:+79991234567');
    const theirsBubble = theirsRow.querySelector('.bubble') as HTMLElement;
    const theirsIcon = theirsRow.querySelector('a.action') as HTMLElement;
    // §4.41.F-3: theirs → the icon RIGHT of the bubble (it follows the bubble)
    expect(
      theirsIcon.compareDocumentPosition(theirsBubble) & Node.DOCUMENT_POSITION_PRECEDING
    ).toBeTruthy();
    const mineRow = rows[1] as HTMLElement;
    expect(mineRow.classList.contains('mine')).toBe(true);
    const mineBubble = mineRow.querySelector('.bubble') as HTMLElement;
    const mineIcon = mineRow.querySelector('a.action') as HTMLElement;
    // §4.41.F-3: mine → the icon LEFT of the bubble (it precedes the bubble)
    expect(
      mineIcon.compareDocumentPosition(mineBubble) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    const mineMatch = mineRow.querySelector('a.match') as HTMLAnchorElement;
    expect(mineMatch.getAttribute('href')).toBe('https://t.me/ivan');
    // web matches open in a new context with rel="noopener noreferrer"
    expect(mineMatch.getAttribute('target')).toBe('_blank');
    expect(mineMatch.getAttribute('rel')).toBe('noopener noreferrer');
    expect(theirsMatch.getAttribute('target')).toBeNull();
    expect(theirsMatch.getAttribute('rel')).toBeNull();
    // the exact underline contract (source-level CSS, §4.41.F-2: the ink
    // is the bubble text ink — currentColor, no accent)
    const underline = MESSAGE_BUBBLE_SOURCE.match(/\.match\s*\{[\s\S]*?\}/)?.[0] ?? '';
    expect(underline).toContain('text-decoration: underline');
    expect(underline).toContain('text-decoration-thickness: 2px');
    expect(underline).toContain('text-underline-offset: 3px');
    expect(underline).toContain('text-decoration-color: currentColor');
    expect(underline).not.toContain('--color-accent');
  });

  it('§4.39.F: malformed candidates render plain with no console error and no broken bubble', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    withMessages(message('tx1', '0xa', 'странная строка @ и ###', 60));
    await renderPage();
    expect(document.querySelectorAll('a.match')).toHaveLength(0);
    expect(document.querySelectorAll('a.action')).toHaveLength(0);
    expect(screen.getByText('странная строка @ и ###')).toBeTruthy();
    expect(errorSpy).not.toHaveBeenCalled();
    errorSpy.mockRestore();
  });

  it('§4.39.J: with contact bubbles + parsed matches rendered the transcript still contains no composer/input (§1c-4)', async () => {
    localStorage.setItem(
      'bleak.contactPairMarks',
      JSON.stringify({
        '0xchat1': {
          counterpart: '0xa',
          content: 'мой +7 (999) 123-45-67',
          createdAt: '2026-11-19T10:00:00.000Z'
        }
      })
    );
    withMessages(message('tx1', '0xa', 'звони +7 (999) 123-45-67', 60));
    await renderPage();
    expect(document.querySelectorAll('.bubble.contact')).toHaveLength(1);
    expect(document.querySelectorAll('a.match').length).toBeGreaterThan(0);
    const root = document.querySelector('.page');
    expect(root?.querySelector('input, textarea, [contenteditable="true"]')).toBeNull();
    expect(root?.querySelector('form')).toBeNull();
  });
});

describe('transcript viewer fallback (§3.5 AC 14, ARCHITECTURE §10.3)', () => {
  function storeHostSession(): void {
    saveHostRoom({
      code: '123456',
      roomAddress: ROOM,
      roomToken: 'r-tok'
    });
  }

  it('persona read 403 + a stored room token → room-token retries via apiRaw; host-view persists for the session', async () => {
    storeHostSession();
    mockedApi.getChat.mockRejectedValue(
      new ApiError(403, `/api/chat/${CHAT}`, 'not a participant')
    );
    mockedApi.listChatMessages.mockRejectedValue(
      new ApiError(403, `/api/chat/${CHAT}/message`, 'not a participant')
    );

    await renderPage();

    await waitFor(() => expect(mockedApiRaw.getChat).toHaveBeenCalled());
    await waitFor(() => expect(mockedApiRaw.listChatMessages).toHaveBeenCalled());
    // Every retry carries the stored room token (never a second persona flavor).
    for (const call of mockedApiRaw.getChat.mock.calls) {
      expect(call[1]).toEqual({ token: 'r-tok' });
    }
    expect(screen.getByText(ru['chat.host_view'])).toBeTruthy();
    expect(JSON.parse(localStorage.getItem('bleak.identity') ?? 'null')).toMatchObject({
      userAddress: ME
    });

    // A later poll tick: no new persona attempt, room token used directly.
    const callsAfterFirstTick = mockedApiRaw.listChatMessages.mock.calls.length;
    withMessages(message('tx1', '0xa', 'Наблюдаем.', 5));
    await screen.findByText('Наблюдаем.', undefined, { timeout: 4000 });
    const laterCall =
      mockedApiRaw.listChatMessages.mock.calls[
        mockedApiRaw.listChatMessages.mock.calls.length - 1
      ];
    expect(mockedApiRaw.listChatMessages.mock.calls.length).toBeGreaterThan(callsAfterFirstTick);
    expect(laterCall?.[1]).toEqual({ token: 'r-tok' });
  });

  it('a host-context 401 on the retry replicates the hostApi gate: host room cleared + hostNotice flag, identity untouched', async () => {
    storeHostSession();
    mockedApi.getChat.mockRejectedValue(
      new ApiError(403, `/api/chat/${CHAT}`, 'not a participant')
    );
    mockedApiRaw.getChat.mockRejectedValue(
      new ApiError(401, `/api/chat/${CHAT}`, 'room token revoked')
    );

    render(Page, { props: {} });

    await waitFor(() =>
      expect(sessionStorage.getItem('bleak.hostNotice')).toBe('1')
    );
    expect(localStorage.getItem('bleak.hostRoom')).toBeNull();
    expect(JSON.parse(localStorage.getItem('bleak.identity') ?? 'null')).toMatchObject({
      userAddress: ME
    });
    expect(goto).not.toHaveBeenCalled();
  });

  it('without a stored room token a 401 renders NO transcript error UI (the §2.8 global gate owns it — AC 15)', async () => {
    mockedApi.getChat.mockRejectedValue(new ApiError(401, `/api/chat/${CHAT}`, 'no token'));
    mockedApi.listChatMessages.mockRejectedValue(
      new ApiError(401, `/api/chat/${CHAT}/message`, 'no token')
    );

    render(Page, { props: {} });
    await waitFor(() => expect(mockedApi.getChat).toHaveBeenCalled());
    await tick();
    await tick();
    expect(screen.queryByText(ru['common.error.network'])).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
    // The fallback never engaged (no room token to retry with).
    expect(mockedApiRaw.getChat).not.toHaveBeenCalled();
    expect(screen.queryByText(ru['chat.host_view'])).toBeNull();
  });
});
