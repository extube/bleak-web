/** /chats list page tests (TZ-07 as amended by DESIGN §4.11.5–7 / Concept
 * §10.1.5–7): one card per chat with the counterpart (participants minus
 * me), the v2.4 item content — theme chips REMOVED, last-message preview
 * (fetched per chat from the listChatMessages endpoint into the
 * lastMessages cache, muted + single-line ellipsis truncation) + the last
 * message's time — the §4.39.G FOUR-STATE right icon (TZ15-04, Concept
 * §55.7: exactly one of the §4.13.4 spinner / the 16px Deepa disc / the
 * phone-email-bubble glyph per the received record's content / the
 * handshake glyph, priority handshake > contact > finished >
 * in-progress; the derivation is frontend-only from Chat.done + the
 * contacts stores — the recipient-side listContactsSharedWith poll leg +
 * the local contactPairMarks; the §4.15.2 color dot and the old reminder
 * mark are GONE), derived from the AUTHORITATIVE Chat.done
 * (CONCEPT §13 R2 / DESIGN §4.13.2) with the disc ↔ spinner 16px size
 * matching (§4.15.3.2 carried over),
 * «+N»,
 * empty state CTA → /room («Кто вокруг»/"Who's around", §4.40.E-2),
 * §4.15.7 time sort (Concept §20, owner change): the list orders by
 * `stableChats` — a single time-based sort, newest first — with NO
 * match/v2 fetch wiring (the score-first ordering + score cache retired),
 * skeletons, in-place poll updates (removed chats disappear), the §4.12.2
 * restyle (neutral LIST surface — the Deepa hue moved from the card to
 * the color dot in the chat's message color; the avatar carries the
 * coding like /people), chatsSeen write-through on visit, error banner
 * with dimmed last-known list, poller teardown,
 * §4.40.F restructure (TZ16-04): the fixed 56px header (room name via ONE
 * getRoom per mount + the QR icon-button → /profile?tab=qr + the
 * notifications icon-button → /notifications with the unread dot + the
 * §3.2 live-dot), the title row, the §4.40.E searching badge as the list's
 * first element (self exists + active + initial load complete).
 * §4.15.8 (Concept §21): the list on ONE common background block (the
 * container carries the surface; items are transparent) split by thin
 * dividers in the page background color (centered, ≤95% width), the
 * unfinished item's muted look re-expressed as DIMMED CONTENT on the
 * content wrapper (no opacity panel). */
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import { cleanup, render, screen, waitFor } from '@testing-library/svelte';
import { tick } from 'svelte';
import { get } from 'svelte/store';
import { NetworkError, type Chat, type Contact, type Message, type Room, type User } from '@bleak/api-client';
import { chatsUnseen } from '../src/lib/stores/chatsSeen';
import { lastMessages } from '../src/lib/stores/lastMessage';
import { codeHue, fnv1a, CODE_HUES } from '../src/lib/avatar/traits';
import { ru } from '../src/lib/i18n/ru';

vi.mock('$app/navigation', () => ({ goto: vi.fn() }));
vi.mock('$app/paths', () => ({
  resolve: (route: string, params?: { address?: string }) =>
    params?.address ? route.replace('[address]', params.address) : route
}));

vi.mock('#lib/api/client', () => ({
  api: {
    getRoom: vi.fn(),
    listChatsOfUser: vi.fn(),
    listRoomUsers: vi.fn(),
    listChatMessages: vi.fn(),
    listContactsSharedWith: vi.fn(),
    matchV2: vi.fn()
  }
}));

import { api } from '#lib/api/client';
import { identity } from '#lib/stores/identity';
import {
  clearAllContactPairMarks,
  getChatPairMark,
  markChatPairShared
} from '#lib/stores/contactPairMarks';
import Page from '../src/routes/chats/+page.svelte';
import ChatCard from '../src/lib/components/chats/ChatCard.svelte';

const ME = '0xme';
const ROOM = '0xroom';
const mockedApi = vi.mocked(api, true);

const room: Room = {
  address: ROOM,
  name: 'Хостел «Пиксель»',
  description: 'Митап по пиксель-арту',
  language: 'ru',
  max_user: 50,
  created_at: '',
  updated_at: '',
  deleted_at: null
};

// Source-level CSS assertions (§4.12.2 restyle) read the component file —
// same pattern as the radar orbit tests (jsdom resolves no component CSS).
const WEB_ROOT = process.cwd().endsWith(sep + 'apps' + sep + 'web')
  ? process.cwd()
  : join(process.cwd(), 'apps', 'web');
function source(relativePath: string): string {
  return readFileSync(join(WEB_ROOT, relativePath), 'utf8');
}

const fixture = {
  chats: [] as Chat[],
  users: [] as User[],
  contacts: [] as Contact[]
};

function minutesAgo(minutes: number): string {
  return new Date(Date.now() - minutes * 60_000).toISOString();
}

function person(address: string, name: string, createdMinutesAgo: number, bio = ''): User {
  return {
    active: true,
    address,
    room: ROOM,
    name,
    greeting: '',
    public_bio: bio,
    private_bio: '',
    language: 'ru',
    created_at: minutesAgo(createdMinutesAgo),
    updated_at: minutesAgo(createdMinutesAgo),
    deleted_at: null
  };
}

function chat(address: string, participants: string[], createdMinutesAgo: number): Chat {
  return {
    address,
    room: ROOM,
    phase: 'networking',
    phase_started_at: minutesAgo(createdMinutesAgo),
    scenario: 'ai-future',
    language: 'ru',
    created_at: minutesAgo(createdMinutesAgo),
    participants: participants.map((user) => ({ chat: address, user }))
  };
}

function message(chatAddress: string, content: string, minutesAgoValue: number): Message {
  return {
    tx_id: `tx-${chatAddress}-${content}`,
    chat: chatAddress,
    from: '0xa',
    to: ME,
    content,
    created_at: minutesAgo(minutesAgoValue)
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  // The page hydrates the store from localStorage defensively (initIdentity),
  // so both the storage and the store must carry the identity before render.
  localStorage.clear();
  localStorage.setItem(
    'bleak.identity',
    JSON.stringify({ roomAddress: ROOM, userAddress: ME, token: 'p-tok' })
  );
  identity.set({ roomAddress: ROOM, userAddress: ME, token: 'p-tok' });
  chatsUnseen.set(false);
  lastMessages.set(new Map());
  clearAllContactPairMarks();
  fixture.chats = [];
  fixture.users = [];
  fixture.contacts = [];
  mockedApi.getRoom.mockResolvedValue(structuredClone(room));
  mockedApi.listChatsOfUser.mockImplementation(async () => structuredClone(fixture.chats));
  mockedApi.listRoomUsers.mockImplementation(async () => structuredClone(fixture.users));
  // §4.39.G: the four-state derivation's incoming leg — no shared contacts
  // by default.
  mockedApi.listContactsSharedWith.mockImplementation(async () => structuredClone(fixture.contacts));
  // Default: no transcripts fetched yet → cards render without a preview.
  mockedApi.listChatMessages.mockImplementation(async () => []);
  // Default match/v2 mock: the list NEVER grades pairs (§4.15.7 time sort —
  // the score fetch/cache retired; the API methods stay for the summary).
  mockedApi.matchV2.mockImplementation(async () => ({
    points: 50,
    exact_interest_matches: 0,
    shared_groups: 0,
    handshake: false,
    mutual_handshake: false
  }));
});

afterEach(() => {
  cleanup();
  identity.set(null);
  localStorage.clear();
  lastMessages.set(new Map());
  clearAllContactPairMarks();
});

async function renderPage(): Promise<void> {
  render(Page, { props: {} });
  await waitFor(() => expect(mockedApi.listChatsOfUser).toHaveBeenCalled());
  await tick();
  await tick();
}

describe('/chats — cards (§3.4 as amended by §4.11.5–7, §4.12.2)', () => {
  beforeEach(() => {
    fixture.users = [person(ME, 'Я', 30), person('0xa', 'Алиса', 10, 'Поттер')];
    fixture.chats = [chat('0xchat1', [ME, '0xa'], 5)];
  });

  it('renders one card per chat: counterpart name + avatar, theme text REMOVED (§4.11.6)', async () => {
    mockedApi.listChatMessages.mockImplementation(async () => [
      message('0xchat1', 'Агенты обсудили книжный клуб', 1)
    ]);
    await renderPage();
    const link = screen.getByRole('link', {
      name: ru['chats.card.aria']
        .replace('{name}', 'Алиса')
        .replace('{status}', ru['chat.list.state.loading'])
    });
    expect(link.getAttribute('href')).toBe('/chats/0xchat1');
    // the dialog-theme chips are gone from list items (§4.11.6)
    expect(screen.queryByText('networking')).toBeNull();
    expect(screen.queryByText('ai-future')).toBeNull();
    // my own name is not the counterpart
    expect(link.textContent).not.toContain('Я');
  });

  it('last-message preview: fetched per listed chat, muted + time in the preview line (§4.11.6)', async () => {
    mockedApi.listChatMessages.mockImplementation(async (address: string) =>
      address === '0xchat1' ? [message('0xchat1', 'Агенты обсудили книжный клуб', 1)] : []
    );
    await renderPage();
    // the transcript endpoint was queried for the visible chat
    expect(mockedApi.listChatMessages).toHaveBeenCalledWith('0xchat1');
    const link = await screen.findByRole('link', { name: /Диалог с Алиса/ });
    await waitFor(() => expect(link.querySelector('.preview')).toBeTruthy());
    expect(link.querySelector('.preview')?.textContent).toBe('Агенты обсудили книжный клуб');
    // the preview line carries the LAST message's absolute time (hh:mm)
    const line = link.querySelector('.preview-line');
    expect(line?.querySelector('.time')?.textContent).toMatch(/^\d{2}:\d{2}$/);
  });

  it('no preview while the transcript is not fetched (no placeholder spinner)', async () => {
    await renderPage();
    const link = screen.getByRole('link', { name: /Диалог с Алиса/ });
    expect(link.querySelector('.preview-line')).toBeNull();
  });

  it('preview comes from the lastMessages store cache, refreshed by the poll tick (§4.11.6)', async () => {
    await renderPage();
    const link = screen.getByRole('link', { name: /Диалог с Алиса/ });
    expect(link.querySelector('.preview-line')).toBeNull();
    // the poll tick fetched the visible chat's transcript into the cache
    await waitFor(() => expect(mockedApi.listChatMessages).toHaveBeenCalledWith('0xchat1'));
    // seeding the cache renders the preview without any page reload
    lastMessages.set(
      new Map([
        [
          '0xchat1',
          { owner: ME, content: 'Новое сообщение агентов', from: '0xa', created_at: minutesAgo(1) }
        ]
      ])
    );
    await waitFor(() =>
      expect(
        screen.getByRole('link', { name: /Диалог с Алиса/ }).querySelector('.preview')?.textContent
      ).toBe('Новое сообщение агентов')
    );
  });

  it('empty transcript (fresh/cleared chat) → the card shows without a preview', async () => {
    mockedApi.listChatMessages.mockImplementation(async () => []);
    await renderPage();
    await waitFor(() => expect(mockedApi.listChatMessages).toHaveBeenCalledWith('0xchat1'));
    const link = screen.getByRole('link', { name: /Диалог с Алиса/ });
    expect(link.querySelector('.preview-line')).toBeNull();
  });

  it('truncation approach: single-line CSS ellipsis on the preview (§4.11.6 «…»)', async () => {
    await renderPage();
    // the poll tick fetched (empty) transcripts first; seed the cache after
    await waitFor(() => expect(mockedApi.listChatMessages).toHaveBeenCalledWith('0xchat1'));
    lastMessages.set(
      new Map([
        [
          '0xchat1',
          { owner: ME, content: 'х'.repeat(255), from: '0xa', created_at: minutesAgo(1) }
        ]
      ])
    );
    await waitFor(() => expect(screen.getByText('х'.repeat(255))).toBeTruthy());
    const preview = screen.getByText('х'.repeat(255));
    // the full content is rendered verbatim; the CSS truncates the overflow
    // (white-space: nowrap + text-overflow: ellipsis → the «…» glyph).
    expect(preview.className).toContain('preview');
    expect(preview.getAttribute('title')).toBe('х'.repeat(255));
  });

  it('§4.39.G state matrix on the page: unfinished → the spinner; finished → the Deepa disc; contact/mutual per the contacts stores', async () => {
    await renderPage();
    // UNFINISHED (default: Chat.done missing/undefined → state #1): the
    // §4.13.4 spinner only — no disc, no glyph
    const link = screen.getByRole('link', {
      name: ru['chats.card.aria']
        .replace('{name}', 'Алиса')
        .replace('{status}', ru['chat.list.state.loading'])
    });
    expect(link.querySelector('.loader')).toBeTruthy();
    expect(link.querySelector('.disc')).toBeNull();
    expect(link.querySelector('.state-icon svg')).toBeNull();

    // FINISHED: state #2 — the 16px disc in the interlocutor's Deepa hue
    fixture.chats = [{ ...chat('0xchat1', [ME, '0xa'], 5), done: true }];
    const finishedLink = await waitFor(
      () =>
        screen.getByRole('link', {
          name: ru['chats.card.aria']
            .replace('{name}', 'Алиса')
            .replace('{status}', ru['chat.list.state.finished'])
        }),
      { timeout: 6000 }
    );
    const disc = finishedLink.querySelector('.disc');
    expect(disc).toBeTruthy();
    expect(disc?.classList.contains(codeHue('0xa'))).toBe(true);
    // no loader and no glyph on the finished disc (never coexist)
    expect(disc?.querySelector('svg')).toBeNull();
    expect(finishedLink.querySelector('.loader')).toBeNull();
    expect(finishedLink.querySelector('.state-icon svg')).toBeNull();
    // the disc is decoration: the accessible name carries the state label
    expect(disc?.getAttribute('aria-hidden')).toBe('true');
  }, 20_000);

  it('§4.39.G: state #3 — the contacts poll delivers the counterpart record → the phone/email/bubble glyph per content; state #4 — the pair mark → handshake', async () => {
    fixture.chats = [{ ...chat('0xchat1', [ME, '0xa'], 5), done: true }];
    // tick 1: no contacts → the disc
    await renderPage();
    expect(screen.getByRole('link', { name: /Диалог с Алиса/ }).querySelector('.disc')).toBeTruthy();

    // the counterpart shares a PHONE contact → the next tick flips #2 → #3
    fixture.contacts = [{ content: '+7 912 345-67-89', created_at: minutesAgo(1), from: '0xa', to: ME }];
    const pollLink = () => screen.getByRole('link', { name: /Диалог с Алиса/ });
    await waitFor(() => expect(pollLink().querySelector('.state-icon svg')).toBeTruthy(), {
      timeout: 6000
    });
    const phoneLink = pollLink();
    expect(phoneLink.querySelector('.disc')).toBeNull();
    expect(phoneLink.querySelector('.loader')).toBeNull();
    // the accessible name carries the state #3 label
    expect(
      screen.getByRole('link', {
        name: ru['chats.card.aria']
          .replace('{name}', 'Алиса')
          .replace('{status}', ru['chat.list.state.contact'])
      })
    ).toBeTruthy();

    // the local pair mark (sending from either slide) flips #3 → #4 —
    // no poll needed, the store is reactive
    markChatPairShared('0xchat1', '0xa', 'tg: @me');
    await waitFor(() => expect(pollLink().querySelector('.state-icon svg')).toBeTruthy(), {
      timeout: 6000
    });
    const mutualLink = pollLink();
    expect(getChatPairMark('0xchat1')?.counterpart).toBe('0xa');
    // the accessible name carries the state #4 label
    expect(
      screen.getByRole('link', {
        name: ru['chats.card.aria']
          .replace('{name}', 'Алиса')
          .replace('{status}', ru['chat.list.state.mutual'])
      })
    ).toBeTruthy();
    expect(mutualLink.querySelector('.disc')).toBeNull();
    expect(mutualLink.querySelector('.loader')).toBeNull();
  }, 20_000);

  it('§4.39.G: glyph classification per the received record — email content and nickname content both light the state #3 label (the glyph is data-driven)', async () => {
    fixture.chats = [{ ...chat('0xchat1', [ME, '0xa'], 5), done: true }];
    const recordLink = () => screen.getByRole('link', { name: /Диалог с Алиса/ });
    fixture.contacts = [
      { content: 'agent@example.com', created_at: minutesAgo(1), from: '0xa', to: ME }
    ];
    await renderPage();
    // the email record → the email glyph (a data-driven PixelIcon)
    await waitFor(() => expect(recordLink().querySelector('.state-icon svg')).toBeTruthy(), {
      timeout: 6000
    });
    // the accessible name carries the state #3 label for the record
    expect(
      screen.getByRole('link', {
        name: ru['chats.card.aria']
          .replace('{name}', 'Алиса')
          .replace('{status}', ru['chat.list.state.contact'])
      })
    ).toBeTruthy();

    fixture.contacts = [{ content: 'tg: @alice', created_at: minutesAgo(1), from: '0xa', to: ME }];
    // the nickname record → the bubble glyph — same state #3 label
    await waitFor(
      () => expect(recordLink().querySelector('.state-icon svg')).toBeTruthy(),
      { timeout: 6000 }
    );
    expect(
      screen.getByRole('link', {
        name: ru['chats.card.aria']
          .replace('{name}', 'Алиса')
          .replace('{status}', ru['chat.list.state.contact'])
      })
    ).toBeTruthy();
  }, 20_000);

  it('counterpart derived from participants minus me; a ≠2 chat shows first counterpart + «+N» (AC 2)', async () => {
    fixture.users.push(person('0xb', 'Борис', 8), person('0xc', 'Вера', 6));
    fixture.chats = [chat('0xchat3', ['0xb', ME, '0xa', '0xc'], 2)];
    await renderPage();
    // the copy template renders «Диалог с {name}» verbatim
    const link = screen.getByRole('link', { name: /Диалог с Борис/ });
    expect(link.textContent).toContain('Борис');
    expect(screen.getByText('+2')).toBeTruthy();
  });

  it('§4.12.2 neutral list role: the card drops the Deepa background; the INTERLOCUTOR\'S hue (fnv1a % 5) moves to the state #2 disc (finished, no contacts) and stays stable across polls', async () => {
    // the disc renders on finished cards without contacts (§4.39.G state #2)
    fixture.chats = [{ ...chat('0xchat1', [ME, '0xa'], 5), done: true }];
    await renderPage();
    // the address-hash contract: fnv1a(counterpart address) % 5 → the hue
    expect(codeHue('0xa')).toBe(CODE_HUES[fnv1a('0xa') % CODE_HUES.length]);
    const link = screen.getByRole('link', { name: /Диалог с Алиса/ });
    // neutral LIST surface (§4.12.2 / Concept §11.1.2): no hue class on the
    // card itself — the Deepa background left with §4.11.5
    expect(link.className).not.toMatch(/deepa-[1-5]/);
    // the chat's message color lives on the state #2 disc instead
    // (§4.15.2.2's hue coding preserved by §4.39.G)
    const disc = link.querySelector('.disc');
    expect(disc?.classList.contains(codeHue('0xa'))).toBe(true);
    // the avatar carries the color-coding like /people: plain PixelAvatar,
    // no extra hue wrapper around it
    expect(link.querySelectorAll('.deepa-1, .deepa-2, .deepa-3, .deepa-4, .deepa-5')).toHaveLength(1);
    // cross-visit determinism: a fresh poll (new snapshot) keeps the hue
    fixture.chats = [{ ...chat('0xchat1', [ME, '0xa'], 4), done: true }];
    await waitFor(() =>
      expect(
        screen
          .getByRole('link', { name: /Диалог с Алиса/ })
          .querySelector('.disc')
          ?.classList.contains(codeHue('0xa'))
      ).toBe(true)
    );
  });

  it('§4.12.2 + §4.39.G CSS: neutral surface, no Deepa card background, the state #2 disc in the chat\'s hue, the old marks AND the §4.15.2 color dot gone, the circle loader kept', async () => {
    const cardCss = source('src/lib/components/chats/ChatCard.svelte');
    // §4.15.8: the COMMON BLOCK (the route's list container) carries the
    // surface behind the whole list — the item itself is transparent (no
    // per-item background panel); no Deepa hue is ever a card background
    // anymore (the LIST role amendment)
    expect(cardCss).toMatch(/\.chat-card\s*\{[^}]*background:\s*transparent/);
    expect(cardCss).not.toMatch(/\.chat-card\.deepa-\d/);
    // the state #2 disc takes the chat's message color: every Deepa hue
    // maps the disc to its token — and the danger red is gone
    for (let n = 1; n <= 5; n += 1) {
      expect(cardCss).toMatch(new RegExp(`\\.disc\\.deepa-${n}\\s*\\{[^}]*var\\(--color-deepa-${n}\\)`));
    }
    expect(cardCss).not.toMatch(/--color-danger/);
    // the OLD marks are gone: no .status span (line-anchored so the
    // i18n key `chats.status.*` never trips the check), and the
    // §4.15.2 color dot left with §4.39.G (no .dot selector at all)
    expect(cardCss).not.toMatch(/^\s*\.status\b/m);
    expect(cardCss).not.toMatch(/\.dot\b/);
    expect(cardCss).not.toMatch(/chat-status-spin/);
    // the §4.13.4 circular loader stays as state #1 (now 16px)
    expect(cardCss).toMatch(/\.loader\s*\{[^}]*border-radius:\s*50%/);
    expect(cardCss).toMatch(/\.loader\s*\{[^}]*animation:\s*loader-spin/);
    expect(cardCss).toMatch(/@keyframes loader-spin\s*\{[^}]*rotate\(360deg\)/);
    // the state #2 disc is a small round element
    expect(cardCss).toMatch(/\.disc\s*\{[^}]*border-radius:\s*50%/);
    // §4.39.G-4: the right column stacks the 16px state icon in a
    // 20px-high row above the relative time, 8px gap; the disc ↔ spinner
    // size-matching carries over (§4.15.3.2) at the §4.39.G 16px size
    expect(cardCss).toMatch(/\.side\s*\{[^}]*flex-direction:\s*column/);
    expect(cardCss).toMatch(/\.side\s*\{[^}]*gap:\s*var\(--space-2\)/);
    expect(cardCss).toMatch(/\.side\s*\{[^}]*align-items:\s*flex-end/);
    expect(cardCss).toMatch(/\.state-icon\s*\{[^}]*height:\s*20px/);
    const discBlock = cardCss.match(/\.disc\s*\{([^}]*)\}/)?.[1] ?? '';
    const loaderBlock = cardCss.match(/\.loader\s*\{([^}]*)\}/)?.[1] ?? '';
    const discWidth = discBlock.match(/width:\s*(\d+)px/)?.[1];
    const loaderWidth = loaderBlock.match(/width:\s*(\d+)px/)?.[1];
    expect(discWidth).toBeTruthy();
    expect(discWidth).toBe(loaderWidth);
    const discHeight = discBlock.match(/height:\s*(\d+)px/)?.[1];
    const loaderHeight = loaderBlock.match(/height:\s*(\d+)px/)?.[1];
    expect(discHeight).toBe(loaderHeight);
    expect(discWidth).toBe('16');
    // no raw hex in the component (token discipline)
    expect(cardCss).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });
});

describe('/chats — states (§3.4 AC 5, 7, 8)', () => {
  it('two skeleton cards before the first arrival, then they swap away', async () => {
    fixture.users = [person('0xa', 'Алиса', 10)];
    let resolveChats: ((chats: Chat[]) => void) | undefined;
    mockedApi.listChatsOfUser.mockImplementation(
      () => new Promise<Chat[]>((resolve) => (resolveChats = resolve))
    );
    mockedApi.listRoomUsers.mockImplementation(async () => structuredClone(fixture.users));
    render(Page, { props: {} });
    expect(document.querySelectorAll('.skeleton-card')).toHaveLength(2);
    resolveChats?.([chat('0xchat1', [ME, '0xa'], 1)]);
    await screen.findByText('Алиса');
    expect(document.querySelectorAll('.skeleton-card')).toHaveLength(0);
  });

  it('zero chats → the empty state with the specified copy and a Who-s-around CTA → /room (§4.40.E-2, E7)', async () => {
    await renderPage();
    expect(screen.getByText(ru['chats.empty'])).toBeTruthy();
    const cta = screen.getByRole('link', { name: ru['chats.empty.cta'] });
    expect(cta.getAttribute('href')).toBe('/room');
  });

  it('the list refreshes in place every 4 s; a removed chat disappears without a reload (AC 7)', async () => {
    fixture.users = [person('0xa', 'Алиса', 10), person('0xb', 'Борис', 8)];
    fixture.chats = [chat('0xchat1', [ME, '0xa'], 5), chat('0xchat2', [ME, '0xb'], 3)];
    await renderPage();
    expect(screen.getByText('Алиса')).toBeTruthy();
    expect(screen.getByText('Борис')).toBeTruthy();

    fixture.chats = [chat('0xchat2', [ME, '0xb'], 3)];
    await waitFor(() => expect(screen.queryByText('Алиса')).toBeNull(), { timeout: 5000 });
    expect(screen.getByText('Борис')).toBeTruthy();
  });

  it('network failure shows the banner and preserves the last-known list dimmed (AC 8)', async () => {
    fixture.users = [person('0xa', 'Алиса', 10)];
    fixture.chats = [chat('0xchat1', [ME, '0xa'], 5)];
    let fail = false;
    mockedApi.listChatsOfUser.mockImplementation(async () => {
      if (fail) throw new NetworkError('/api/user/x/chat', new Error('offline'));
      return structuredClone(fixture.chats);
    });

    await renderPage();
    expect(screen.getByText('Алиса')).toBeTruthy();

    fail = true;
    await screen.findByText(ru['common.error.network'], undefined, { timeout: 5000 });
    expect(document.querySelector('.cards')?.classList.contains('dimmed')).toBe(true);

    fail = false;
    await screen.getByRole('button', { name: ru['common.retry'] }).click();
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
    expect(document.querySelector('.cards')?.classList.contains('dimmed')).toBe(false);
  });

});

describe('/chats — badge + poller (§1.2, §2.2)', () => {
  it('visiting /chats writes chatsSeen and clears the badge dot (AC 6)', async () => {
    chatsUnseen.set(true);
    await renderPage();
    expect(localStorage.getItem('bleak.chatsSeen')).not.toBeNull();
    expect(get(chatsUnseen)).toBe(false);
  });


  it('stops the 4 s poller on unmount — no network requests after teardown', async () => {
    vi.useFakeTimers();
    try {
      render(Page, { props: {} });
      await vi.advanceTimersByTimeAsync(10);
      const callsAtMount = mockedApi.listChatsOfUser.mock.calls.length;
      expect(callsAtMount).toBeGreaterThan(0);

      cleanup();
      await vi.advanceTimersByTimeAsync(16_000);
      expect(mockedApi.listChatsOfUser.mock.calls.length).toBe(callsAtMount);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('ChatCard — §4.39.G four-state right icon (TZ15-04; the card directly, the route derives)', () => {
  const cardChat = chat('0xchat1', [ME, '0xa'], 5);
  const entry = { owner: ME, content: 'привет', from: '0xa', created_at: minutesAgo(2) };

  it('Chat.done drives the fallback state without a derivation override (§4.13.2): done → the DISC (no loader); missing/false → the spinner only', async () => {
    render(ChatCard, {
      props: {
        chat: { ...cardChat, done: true },
        counterpart: person('0xa', 'Алиса', 10),
        counterpartAddress: '0xa',
        lastMessage: entry
      }
    });
    expect(document.querySelector('.disc')).toBeTruthy();
    expect(document.querySelector('.loader')).toBeNull();
    const aria = ru['chats.card.aria']
      .replace('{name}', 'Алиса')
      .replace('{status}', ru['chat.list.state.finished']);
    expect(screen.getByRole('link', { name: aria })).toBeTruthy();
    cleanup();

    render(ChatCard, {
      props: {
        chat: { ...cardChat, done: false },
        counterpart: person('0xa', 'Алиса', 10),
        counterpartAddress: '0xa',
        lastMessage: entry
      }
    });
    // state #1: NO disc, the circle spinner only
    expect(document.querySelector('.disc')).toBeNull();
    expect(document.querySelector('.loader')).toBeTruthy();
    const activeAria = ru['chats.card.aria']
      .replace('{name}', 'Алиса')
      .replace('{status}', ru['chat.list.state.loading']);
    expect(screen.getByRole('link', { name: activeAria })).toBeTruthy();
    cleanup();

    // missing done (fixture-compat optionality) means NOT finished
    render(ChatCard, {
      props: {
        chat: cardChat,
        counterpart: person('0xa', 'Алиса', 10),
        counterpartAddress: '0xa',
        lastMessage: entry
      }
    });
    expect(document.querySelector('.disc')).toBeNull();
    expect(document.querySelector('.loader')).toBeTruthy();
  });

  it('the disc carries the interlocutor\'s hue; the §4.15.2 dot and the old marks are gone (§4.39.G criterion 4)', async () => {
    render(ChatCard, {
      props: {
        chat: { ...cardChat, done: true },
        counterpart: person('0xa', 'Алиса', 10),
        counterpartAddress: '0xa',
        lastMessage: entry
      }
    });
    const disc = document.querySelector('.disc');
    expect(disc?.classList.contains(codeHue('0xa'))).toBe(true);
    expect(disc?.querySelector('svg')).toBeNull();
    expect(disc?.getAttribute('aria-hidden')).toBe('true');
    // the §10.1.7-era rotated-dots loader (the animated glyph spin) left
    // with the marks: no .status element, no chat-status-spin keyframes —
    // and §4.39.G retired the §4.15.2 color dot for good
    expect(document.querySelector('.status')).toBeNull();
    const cardSource = readFileSync(
      join(WEB_ROOT, 'src/lib/components/chats/ChatCard.svelte'),
      'utf8'
    );
    expect(cardSource).not.toMatch(/chat-status-spin/);
    expect(cardSource).not.toMatch(/^\s*\.dot\b/m);
    // finished → no spinner either (the disc and the circle never coexist)
    expect(document.querySelector('.loader')).toBeNull();
    cleanup();

    render(ChatCard, {
      props: {
        chat: { ...cardChat, done: false },
        counterpart: person('0xa', 'Алиса', 10),
        counterpartAddress: '0xa',
        lastMessage: entry
      }
    });
    // state #1: NO disc, the circle spinner stays exactly as landed
    expect(document.querySelector('.disc')).toBeNull();
    expect(document.querySelector('.loader')).toBeTruthy();
    const aria = ru['chats.card.aria']
      .replace('{name}', 'Алиса')
      .replace('{status}', ru['chat.list.state.loading']);
    const link = screen.getByRole('link', { name: aria });
    // the card itself stays neutral (no Deepa background class)
    expect(link.className).not.toMatch(/deepa-[1-5]/);
  });

  it('the full derivation arrives as the listState prop: contact glyph and handshake states render their PixelIcons; icons are aria-hidden with the §4.39.I labels', async () => {
    // state #3: the phone glyph
    render(ChatCard, {
      props: {
        chat: { ...cardChat, done: true },
        counterpart: person('0xa', 'Алиса', 10),
        counterpartAddress: '0xa',
        lastMessage: entry,
        listState: { kind: 'contact', glyph: 'phone', labelKey: 'chat.list.state.contact' }
      }
    });
    const icon = document.querySelector('.state-icon svg');
    expect(icon).toBeTruthy();
    expect(icon?.getAttribute('aria-hidden')).toBe('true');
    expect(document.querySelector('.disc')).toBeNull();
    expect(document.querySelector('.loader')).toBeNull();
    expect(
      screen.getByRole('link', {
        name: ru['chats.card.aria']
          .replace('{name}', 'Алиса')
          .replace('{status}', ru['chat.list.state.contact'])
      })
    ).toBeTruthy();
    cleanup();

    // state #4: the handshake glyph
    render(ChatCard, {
      props: {
        chat: { ...cardChat, done: true },
        counterpart: person('0xa', 'Алиса', 10),
        counterpartAddress: '0xa',
        lastMessage: entry,
        listState: { kind: 'mutual', labelKey: 'chat.list.state.mutual' }
      }
    });
    expect(document.querySelector('.state-icon svg')).toBeTruthy();
    expect(
      screen.getByRole('link', {
        name: ru['chats.card.aria']
          .replace('{name}', 'Алиса')
          .replace('{status}', ru['chat.list.state.mutual'])
      })
    ).toBeTruthy();
  });

  it('§4.39.G-4: the right column stacks the state icon above the §3.4 relative time (20px state row, muted time)', () => {
    render(ChatCard, {
      props: {
        chat: { ...cardChat, done: true },
        counterpart: person('0xa', 'Алиса', 10),
        counterpartAddress: '0xa',
        lastMessage: entry
      }
    });
    const side = document.querySelector('.chat-card .side');
    expect(side).toBeTruthy();
    // the state icon row first, then the relative time — top → bottom
    expect(side?.firstElementChild?.classList.contains('state-icon')).toBe(true);
    const time = side?.querySelector('.time');
    expect(time?.textContent).toMatch(/мин|min/);
    expect(time?.getAttribute('aria-hidden')).toBe('true');
    // source contract: 20px-high state row, column stack, 8px gap
    const cardCss = readFileSync(
      join(WEB_ROOT, 'src/lib/components/chats/ChatCard.svelte'),
      'utf8'
    );
    expect(cardCss).toMatch(/\.state-icon\s*\{[^}]*height:\s*20px/);
    expect(cardCss).toMatch(/\.side\s*\{[^}]*flex-direction:\s*column/);
    expect(cardCss).toMatch(/\.side\s*\{[^}]*gap:\s*var\(--space-2\)/);
  });
});

describe('ChatCard — §4.13.4 unfinished treatment (Concept §13.1.4)', () => {
  const cardChat = chat('0xchat1', [ME, '0xa'], 5);
  const entry = { owner: ME, content: 'привет', from: '0xa', created_at: minutesAgo(2) };

  it('UNFINISHED (active) → the unfinished card class + DIMMED CONTENT on the content wrapper (§4.15.8 owner amendment) + the circular loader', () => {
    render(ChatCard, {
      props: {
        chat: { ...cardChat, done: false },
        counterpart: person('0xa', 'Алиса', 10),
        counterpartAddress: '0xa',
        lastMessage: entry
      }
    });
    const link = document.querySelector('.chat-card');
    expect(link?.classList.contains('unfinished')).toBe(true);
    // the muted look lives on the CONTENT (name / preview / time), not on
    // a background panel: the dimmed-content class on the content wrapper
    expect(link?.querySelector('.main')?.classList.contains('dimmed-content')).toBe(true);
    expect(link?.querySelector('.loader')).toBeTruthy();
    // the loader is decoration (the accessible name carries the status)
    expect(link?.querySelector('.loader')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('FINISHED → full emphasis: no unfinished class, no dimmed content, no loader', () => {
    render(ChatCard, {
      props: {
        chat: { ...cardChat, done: true },
        counterpart: person('0xa', 'Алиса', 10),
        counterpartAddress: '0xa',
        lastMessage: entry
      }
    });
    const link = document.querySelector('.chat-card');
    expect(link?.classList.contains('unfinished')).toBe(false);
    expect(link?.querySelector('.main')?.classList.contains('dimmed-content')).toBe(false);
    expect(link?.querySelector('.loader')).toBeNull();
  });

  it('§4.13.4 CSS: the muted treatment and the transform-only circular loader', () => {
    const cardCss = source('src/lib/components/chats/ChatCard.svelte');
    // §4.15.8 owner amendment (Concept §21): the muted look is DIMMED
    // CONTENT — reduced opacity on the content wrapper (name / preview /
    // time), NOT an opacity panel behind the item
    expect(cardCss).toMatch(/\.main\.dimmed-content\s*\{[^}]*opacity:\s*0\.6/);
    // the loader stays a standard spinning circle: border ring,
    // transform-only rotation
    expect(cardCss).toMatch(/\.loader\s*\{[^}]*border-radius:\s*50%/);
    expect(cardCss).toMatch(/\.loader\s*\{[^}]*animation:\s*loader-spin/);
    expect(cardCss).toMatch(/@keyframes loader-spin\s*\{[^}]*rotate\(360deg\)/);
    // no raw hex in the component (token discipline)
    expect(cardCss).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });
});

describe('/chats — §4.15.8 common block + thin dividers (Concept §21)', () => {
  const cardChat = chat('0xchat1', [ME, '0xa'], 5);
  const entry = { owner: ME, content: 'привет', from: '0xa', created_at: minutesAgo(2) };

  it('the chat list renders on ONE common background block (the container carries the surface)', async () => {
    fixture.users = [person(ME, 'Я', 30), person('0xa', 'Алиса', 10), person('0xb', 'Борис', 8)];
    fixture.chats = [chat('0xchat1', [ME, '0xa'], 5), chat('0xchat2', [ME, '0xb'], 3)];
    await renderPage();
    // the list container is the common block; every item sits inside it
    const list = document.querySelector('ul.cards.common-block');
    expect(list).toBeTruthy();
    expect(list?.querySelectorAll('.chat-item')).toHaveLength(2);
    // source contract: the block carries the surface token (no raw hex)
    const pageCss = source('src/routes/chats/+page.svelte');
    expect(pageCss).toMatch(/\.common-block\s*\{[^}]*background:\s*var\(--color-surface\)/);
    expect(pageCss).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    // the skeleton list is NOT a common block (placeholder cards keep
    // their own surfaces while loading)
    expect(document.querySelectorAll('ul.cards:not(.common-block)')).toHaveLength(0);
  });

  it('thin dividers split the items: every item after the first, page-background color, centered, ≤95% width', async () => {
    fixture.users = [person(ME, 'Я', 30), person('0xa', 'Алиса', 10), person('0xb', 'Борис', 8)];
    fixture.chats = [chat('0xchat1', [ME, '0xa'], 5), chat('0xchat2', [ME, '0xb'], 3)];
    await renderPage();
    // n items → n−1 dividers: the first item has none
    const items = [...document.querySelectorAll('.chat-item')];
    expect(items).toHaveLength(2);
    expect(items[0]?.querySelector('.divider') ?? null).toBeNull();
    const dividers = document.querySelectorAll('.chat-item .divider');
    expect(dividers).toHaveLength(1);
    expect(dividers[0]?.getAttribute('aria-hidden')).toBe('true');
    // source contracts: page-background token, thin (1px), centered, ≤95%
    const cardCss = source('src/lib/components/chats/ChatCard.svelte');
    expect(cardCss).toMatch(/\.divider\s*\{[^}]*background:\s*var\(--color-bg\)/);
    expect(cardCss).toMatch(/\.divider\s*\{[^}]*height:\s*1px/);
    expect(cardCss).toMatch(/\.divider\s*\{[^}]*width:\s*95%/);
    expect(cardCss).toMatch(/\.divider\s*\{[^}]*margin-inline:\s*auto/);
    // no raw hex in the divider (token discipline)
    expect(cardCss).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });

  it('ChatCard renders the divider only when asked (the divider prop)', () => {
    render(ChatCard, {
      props: {
        chat: cardChat,
        counterpart: person('0xa', 'Алиса', 10),
        counterpartAddress: '0xa',
        lastMessage: entry,
        divider: true
      }
    });
    expect(document.querySelector('.chat-item .divider')).toBeTruthy();
    cleanup();

    render(ChatCard, {
      props: {
        chat: cardChat,
        counterpart: person('0xa', 'Алиса', 10),
        counterpartAddress: '0xa',
        lastMessage: entry
      }
    });
    // default (the first item): no divider
    expect(document.querySelector('.divider')).toBeNull();
  });

  it('§4.15.8 owner amendment: the unfinished item dims its CONTENT (no opacity panel); finished items keep full emphasis', async () => {
    fixture.users = [person(ME, 'Я', 30), person('0xa', 'Алиса', 10), person('0xb', 'Борис', 8)];
    // one unfinished, one finished dialog
    fixture.chats = [chat('0xu1', [ME, '0xa'], 5), { ...chat('0xf1', [ME, '0xb'], 3), done: true }];
    await renderPage();
    const links = [...document.querySelectorAll('.chat-card')];
    const unfinished = links.find((link) => link.classList.contains('unfinished'));
    const finished = links.find((link) => !link.classList.contains('unfinished'));
    expect(unfinished).toBeTruthy();
    expect(finished).toBeTruthy();
    // UNFINISHED: the content wrapper carries the dimmed-content class
    // (name / preview / time at reduced opacity); no opacity panel — the
    // card background stays transparent (the common block is untouched)
    expect(unfinished?.querySelector('.main')?.classList.contains('dimmed-content')).toBe(true);
    expect(unfinished?.querySelector('.loader')).toBeTruthy();
    // FINISHED: full emphasis — no dimmed-content class, no loader
    expect(finished?.querySelector('.main')?.classList.contains('dimmed-content')).toBe(false);
    expect(finished?.querySelector('.loader')).toBeNull();
    expect(finished?.querySelector('.disc')).toBeTruthy();
  });
});

describe('/chats — §4.15.7 time sort + no score-fetch wiring (Concept §20)', () => {
  function finished(address: string, participants: string[], createdMinutesAgo: number): Chat {
    return { ...chat(address, participants, createdMinutesAgo), done: true };
  }

  function cardOrder(): string[] {
    return [...document.querySelectorAll('.chat-card')].map(
      (link) => link.getAttribute('href') ?? ''
    );
  }

  it('a SINGLE time sort: newest created_at first — finished chats do NOT float above unfinished ones', async () => {
    fixture.users = [
      person(ME, 'Я', 30),
      person('0xa', 'Алиса', 10),
      person('0xb', 'Борис', 9),
      person('0xc', 'Вера', 8),
      person('0xd', 'Гриша', 7)
    ];
    fixture.chats = [
      chat('0xu1', [ME, '0xc'], 6), // unfinished, oldest
      finished('0xf1', [ME, '0xa'], 4),
      chat('0xu2', [ME, '0xd'], 2), // unfinished, newest
      finished('0xf2', [ME, '0xb'], 3)
    ];
    await renderPage();
    // pure created_at DESCENDING across the done/active split:
    // 0xu2 (2 min) → 0xf2 (3) → 0xf1 (4) → 0xu1 (6)
    expect(cardOrder()).toEqual(['/chats/0xu2', '/chats/0xf2', '/chats/0xf1', '/chats/0xu1']);
  });

  it('no score-fetch wiring: match/v2 is never called from the list (the store is retired)', async () => {
    fixture.users = [person(ME, 'Я', 30), person('0xa', 'Алиса', 10)];
    fixture.chats = [finished('0xf1', [ME, '0xa'], 2), chat('0xu1', [ME, '0xa'], 3)];
    await renderPage();
    // let several poll ticks pass (the fetch would fire within the first)
    await waitFor(
      () => expect(mockedApi.listChatsOfUser.mock.calls.length).toBeGreaterThan(1),
      { timeout: 6000 }
    );
    expect(mockedApi.matchV2).not.toHaveBeenCalled();
    expect(cardOrder()).toEqual(['/chats/0xf1', '/chats/0xu1']);
  }, 20_000);

  it('the time sort updates in place on polls: a newer chat takes the top without a reload', async () => {
    fixture.users = [person(ME, 'Я', 30), person('0xa', 'Алиса', 10), person('0xb', 'Борис', 9)];
    fixture.chats = [chat('0xchat1', [ME, '0xa'], 5), chat('0xchat2', [ME, '0xb'], 3)];
    await renderPage();
    // 0xchat2 (3 min ago) is newer than 0xchat1 (5 min ago)
    expect(cardOrder()).toEqual(['/chats/0xchat2', '/chats/0xchat1']);
    // a fresh chat created after both → sorts to the top on the next poll
    fixture.chats = [
      chat('0xchat1', [ME, '0xa'], 5),
      chat('0xchat2', [ME, '0xb'], 3),
      chat('0xchat3', [ME, '0xa'], 1)
    ];
    await waitFor(() => expect(cardOrder()).toEqual(['/chats/0xchat3', '/chats/0xchat2', '/chats/0xchat1']), {
      timeout: 6000
    });
  }, 20_000);
});

describe('/chats — §4.41.C header anatomy via the SHARED RoomHeaderBar (TZ17-01: C1/C2)', () => {
  beforeEach(() => {
    fixture.users = [person(ME, 'Я', 30), person('0xa', 'Алиса', 10)];
    fixture.chats = [chat('0xchat1', [ME, '0xa'], 5)];
  });

  function headerParts(): {
    bar: Element | null;
    roomName: Element | null;
    tools: Element | null;
    qr: Element | null;
    around: Element | null;
    dot: Element | null;
  } {
    const bar = document.querySelector('.top-bar');
    return {
      bar,
      roomName: bar?.querySelector('.room-name') ?? null,
      tools: bar?.querySelector('.tools') ?? null,
      qr: bar?.querySelector('.tools a.icon-btn') ?? null,
      around: bar?.querySelector('.tools a.around') ?? null,
      dot: bar?.querySelector('.tools .live-dot') ?? null
    };
  }

  it('C1: the fixed header renders left → right: room name, QR icon-button, Around icon-button, blinking live-dot', async () => {
    await renderPage();
    const { bar, roomName, tools, qr, around, dot } = headerParts();
    expect(bar).toBeTruthy();
    expect(roomName?.textContent).toBe(room.name);
    expect(qr).toBeTruthy();
    expect(around).toBeTruthy();
    expect(dot).toBeTruthy();
    if (!roomName || !tools) return;
    // room name LEFT of the right-aligned cluster
    expect(roomName.compareDocumentPosition(tools) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // inside the cluster: QR → Around → live-dot (§4.41.C-1 order; no member count)
    if (!qr || !around || !dot) return;
    expect(qr.compareDocumentPosition(around) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(around.compareDocumentPosition(dot) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(tools.querySelector('.members')).toBeNull();
  });

  it('C1: NO notifications bell button — the footer Notifications tab supersedes it (§4.41.C-1)', async () => {
    await renderPage();
    const { bar, tools } = headerParts();
    expect(bar).toBeTruthy();
    expect(tools?.querySelector('a.bell')).toBeNull();
    // no /notifications link lives in the header at all
    expect(tools?.querySelector('a[href="/notifications"]')).toBeNull();
  });

  it('F3: the QR icon-button navigates to /profile?tab=qr (the user\'s OWN persona QR) with a localized accessible name', async () => {
    await renderPage();
    const { qr } = headerParts();
    expect(qr?.getAttribute('href')).toBe('/profile?tab=qr');
    expect(qr?.getAttribute('aria-label')).toBe(ru['profile.tab.qr']);
  });

  it('C2: the Around button navigates to /room with the radar-dot glyph, the nav.room aria-label and the 90ms scale(0.88) press (source contract)', async () => {
    await renderPage();
    const { around } = headerParts();
    expect(around?.getAttribute('href')).toBe('/room');
    expect(around?.getAttribute('aria-label')).toBe(ru['nav.room']);
    // the glyph is the existing radar-dot registry entry (no new entry)
    const registry = source('src/lib/components/icons/registry.ts');
    expect(registry).toMatch(/'radar-dot':\s*\[/);
    // the §4.41.C-2 press spec: scale(0.88) over 90ms, no opacity fade;
    // :focus-visible accent ring; 48px target
    const css = source('src/lib/components/chats/RoomHeaderBar.svelte');
    expect(css).toMatch(/\.around\s*\{[^}]*transition:[^;]*transform\s+90ms\s+ease-out/);
    expect(css).toMatch(/\.around:active\s*\{[^}]*transform:\s*scale\(0\.88\)/);
    expect(css).toMatch(/\.around:focus-visible\s*\{[^}]*var\(--color-accent\)/);
    expect(css).toMatch(/\.around\s*\{[^}]*width:\s*var\(--touch-target\)/);
    expect(css).toMatch(/\.around\s*\{[^}]*height:\s*var\(--touch-target\)/);
  });

  it('C1/F7: the header icon-buttons are ≥48px targets with localized names; the live-dot is aria-hidden (shared-component source contract)', async () => {
    await renderPage();
    const { qr, around, dot } = headerParts();
    expect(qr?.getAttribute('aria-label')).toBeTruthy();
    expect(around?.getAttribute('aria-label')).toBeTruthy();
    expect(dot?.getAttribute('aria-hidden')).toBe('true');
    // happy-dom resolves no component CSS — the ≥48px contract is asserted
    // on the SHARED component source (the var(--touch-target) = 48px pattern).
    const css = source('src/lib/components/chats/RoomHeaderBar.svelte');
    expect(css).toMatch(/\.icon-btn\s*\{[^}]*width:\s*var\(--touch-target\)/);
    expect(css).toMatch(/\.icon-btn\s*\{[^}]*height:\s*var\(--touch-target\)/);
    expect(css).toMatch(/\.top-bar\s*\{[^}]*height:\s*56px/);
    expect(css).toMatch(/\.top-bar\s*\{[^}]*background:\s*var\(--color-surface\)/);
  });

  it('F2: the room name comes from ONE getRoom per mount (public read, no poller) and survives poll failures', async () => {
    await renderPage();
    await screen.findByText(room.name);
    expect(mockedApi.getRoom).toHaveBeenCalledTimes(1);
    expect(mockedApi.getRoom).toHaveBeenCalledWith(ROOM);
    // one mount-time call — the 4 s poll ticks never re-fetch the room
    await waitFor(
      () => expect(mockedApi.listChatsOfUser.mock.calls.length).toBeGreaterThan(1),
      { timeout: 6000 }
    );
    expect(mockedApi.getRoom).toHaveBeenCalledTimes(1);
    // a poll failure dims the list and shows the banner — the name stands
    mockedApi.listChatsOfUser.mockRejectedValueOnce(
      new NetworkError('/api/user/x/chat', new Error('offline'))
    );
    await screen.findByText(ru['common.error.network'], undefined, { timeout: 5000 });
    expect(screen.getByText(room.name)).toBeTruthy();
  }, 20_000);

  it('C4: the live-dot pulses while the poller is healthy and turns solid muted (stalled) in error/backoff — the healthy prop feeds the SHARED component', async () => {
    await renderPage();
    const { dot } = headerParts();
    // healthy after the first arrival: no .stalled class (pulsing accent)
    await waitFor(() => expect(dot?.classList.contains('stalled')).toBe(false));
    // a poll failure → onStall → solid muted
    mockedApi.listChatsOfUser.mockRejectedValueOnce(
      new NetworkError('/api/user/x/chat', new Error('offline'))
    );
    await waitFor(() => expect(dot?.classList.contains('stalled')).toBe(true), { timeout: 5000 });
    // recovery → pulsing again
    await waitFor(() => expect(dot?.classList.contains('stalled')).toBe(false), { timeout: 6000 });
  }, 20_000);

  it('F5: below the header — the title row, then the list region (structure order)', async () => {
    await renderPage();
    const main = document.querySelector('main.chats-page');
    const titleRow = main?.querySelector('.title-row');
    const h1 = titleRow?.querySelector('h1');
    expect(h1?.textContent).toBe(ru['chats.title']);
    expect(titleRow?.querySelector('.subtitle')?.textContent).toBe(ru['chats.subtitle']);
    // the title row renders BELOW the fixed header (DOM: header.top-bar first)
    const bar = document.querySelector('.top-bar');
    if (!bar || !main) return;
    expect(bar.compareDocumentPosition(main) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});

describe('/chats — §4.40.E searching badge (TZ16-04: E3/E4/E5/E6)', () => {
  beforeEach(() => {
    fixture.chats = [chat('0xchat1', [ME, '0xa'], 5)];
  });

  it.each([
    ['self + active → the badge IS the first list element', true, true],
    ['self + inactive → no badge', false, true],
    ['no self entry → no badge', true, false]
  ])('E3 visibility matrix: %s', async (_name, active, withSelf) => {
    fixture.users = withSelf
      ? [person(ME, 'Я', 30), person('0xa', 'Алиса', 10)]
      : [person('0xa', 'Алиса', 10)];
    if (!active) {
      fixture.users = fixture.users.map((user) =>
        user.address === ME ? { ...user, active: false } : user
      );
    }
    await renderPage();
    if (active && withSelf) {
      const list = document.querySelector('ul.cards.common-block');
      expect(list).toBeTruthy();
      // FIRST list element — above every dialog card
      expect(list?.querySelector(':scope > .searching-badge')).toBeTruthy();
      expect(list?.firstElementChild?.classList.contains('searching-badge')).toBe(true);
      expect(list?.querySelectorAll('.chat-item')).toHaveLength(1);
    } else {
      expect(document.querySelector('.searching-badge')).toBeNull();
    }
  });

  it('E3: the badge NEVER renders during the initial load (the skeleton phase)', async () => {
    fixture.users = [person(ME, 'Я', 30), person('0xa', 'Алиса', 10)];
    mockedApi.listChatsOfUser.mockImplementation(() => new Promise<Chat[]>(() => undefined));
    mockedApi.listRoomUsers.mockImplementation(async () => structuredClone(fixture.users));
    render(Page, { props: {} });
    expect(document.querySelectorAll('.skeleton-card')).toHaveLength(2);
    expect(document.querySelector('.searching-badge')).toBeNull();
  });

  it('E4: flipping the auto-handshake flag removes/adds the badge on a LATER poll tick without reordering the dialog list', async () => {
    fixture.users = [person(ME, 'Я', 30), person('0xa', 'Алиса', 10), person('0xb', 'Борис', 8)];
    fixture.chats = [chat('0xchat1', [ME, '0xa'], 5), chat('0xchat2', [ME, '0xb'], 3)];
    await renderPage();
    expect(document.querySelector('.searching-badge')).toBeTruthy();
    const orderBefore = [...document.querySelectorAll('.chat-card')].map((link) =>
      link.getAttribute('href')
    );
    // the flag flips OFF server-side (§4.35.C PUT) → lands on the next tick
    fixture.users = fixture.users.map((user) =>
      user.address === ME ? { ...user, active: false } : user
    );
    await waitFor(() => expect(document.querySelector('.searching-badge')).toBeNull(), {
      timeout: 6000
    });
    // …and back ON: the badge returns on a later tick
    fixture.users = fixture.users.map((user) =>
      user.address === ME ? { ...user, active: true } : user
    );
    await waitFor(() => expect(document.querySelector('.searching-badge')).toBeTruthy(), {
      timeout: 6000
    });
    // the dialog list itself never reordered
    const orderAfter = [...document.querySelectorAll('.chat-card')].map((link) =>
      link.getAttribute('href')
    );
    expect(orderAfter).toEqual(orderBefore);
  }, 20_000);

  it('E5: the badge\'s ONLY interactive element is the settings remark link → /profile/settings (§4.38.1 matrix)', async () => {
    fixture.users = [person(ME, 'Я', 30), person('0xa', 'Алиса', 10)];
    await renderPage();
    const badge = document.querySelector('.searching-badge') as HTMLElement;
    expect(badge).toBeTruthy();
    // E6 keys: the Concept §52 copy under the chats.* namespace
    expect(badge.querySelector('.title')?.textContent).toBe(ru['chats.searching']);
    const remark = badge.querySelector('a.remark');
    expect(remark?.textContent).toBe(ru['chats.searching_settings']);
    expect(remark?.getAttribute('href')).toBe('/profile/settings');
    // non-interactive otherwise: no button, no extra anchor, no tabindex
    expect(badge.querySelectorAll('button')).toHaveLength(0);
    expect(badge.querySelectorAll('a')).toHaveLength(1);
    expect(badge.querySelector('[tabindex]')).toBeNull();
    expect(badge.classList.contains('pixel-corners')).toBe(true);
  });

  it('E6: the relocated badge keeps the §4.38 footprint on the page source (li.searching-badge.pixel-corners, surface card)', () => {
    const css = source('src/lib/components/chats/SearchingBadge.svelte');
    expect(css).toMatch(/<li class="searching-badge pixel-corners">/);
    expect(css).toMatch(/\.searching-badge\s*\{[^}]*background:\s*var\(--color-surface\)/);
    expect(css).toMatch(/\.searching-badge\s*\{[^}]*border-radius:\s*var\(--radius-md\)/);
    expect(css).toMatch(/\.searching-badge\s*\{[^}]*padding:\s*var\(--space-4\)/);
    // the §4.38.C guarantee: the remark link is the only anchor in the
    // markup (HTML + block comments stripped first — the docs mention `<a>`)
    const markup = css
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/\/\*[\s\S]*?\*\//g, '');
    expect(markup.match(/<a\b/g)).toHaveLength(1);
    expect(markup).not.toMatch(/<button\b/);
    // the keys moved namespace — no people.searching consumers anywhere
    expect(css).not.toContain('people.searching');
  });
});
