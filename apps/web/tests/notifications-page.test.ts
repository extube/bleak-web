/** /notifications page tests (DESIGN §4.40.G as amended by §4.42.A): the
 * client-derived feed — handshake + contact items merged newest-first with
 * the REWORKED item anatomy (the former /people item: surface radius-md
 * card, 56px PixelAvatar keyed by the address, 16px/600 name, 14px muted
 * secondary line, right-aligned relative time; contact rows keep the
 * open-chat pill link) and the handshake action rows (G2 accept → POST +
 * chatting morph; G3 403 inline §2.9 state, action row stays, no other
 * request; G4 decline collapses locally only). §4.42.A: NO dialog rows ever
 * render. The seen-marker write on visit (G7), the cap at 50, the
 * loading/empty/error states, the identity guard and the poller teardown
 * (G9) — the §4.41 header/title-row/feedHealthy/skeleton/empty matrix from
 * TZ17 stays. Plus the notif.* RU/EN i18n parity (the 4 dead keys absent). */
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/svelte';
import { tick } from 'svelte';
import { get } from 'svelte/store';
import { ApiError, NetworkError, type Chat, type Contact, type Handshake, type User } from '@bleak/api-client';
import {
  getNotificationsSeen,
  markNotificationsSeen,
  notificationsUnseen
} from '../src/lib/stores/notifications';
import { identity } from '../src/lib/stores/identity';
import { en } from '../src/lib/i18n/en';
import { ru } from '../src/lib/i18n/ru';

vi.mock('$app/navigation', () => ({ goto: vi.fn() }));
vi.mock('$app/paths', () => ({
  resolve: (route: string, params?: { address?: string }) =>
    params?.address !== undefined ? route.replace('[address]', params.address) : route
}));

vi.mock('#lib/api/client', () => ({
  api: {
    getRoom: vi.fn(),
    listRoomUsers: vi.fn(),
    listHandshakesOfUser: vi.fn(),
    listContactsSharedWith: vi.fn(),
    listChatsOfUser: vi.fn(),
    createHandshake: vi.fn()
  }
}));

import { api } from '#lib/api/client';
import Page from '../src/routes/notifications/+page.svelte';
import { setFeedHealth } from '../src/lib/stores/notifications';

const ME = '0xme';
const ROOM = '0xroom';
const mockedApi = vi.mocked(api, true);

const room = {
  address: ROOM,
  name: 'Хостел «Пиксель»',
  description: 'Митап по пиксель-арту',
  language: 'ru',
  max_user: 50,
  created_at: '',
  updated_at: '',
  deleted_at: null
};

const fixture = {
  users: [] as User[],
  handshakes: [] as Handshake[],
  contacts: [] as Contact[],
  chats: [] as Chat[]
};

function minutesAgo(minutes: number): string {
  return new Date(Date.now() - minutes * 60_000).toISOString();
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
    created_at: minutesAgo(30),
    updated_at: minutesAgo(30),
    deleted_at: null
  };
}

function handshake(from: string, ageMinutes: number): Handshake {
  return {
    tx_id: `${from}-${ME}`,
    from_address: from,
    to_address: ME,
    room: ROOM,
    status: 1,
    value: 1,
    created_at: minutesAgo(ageMinutes)
  };
}

function contact(from: string, content: string, ageMinutes: number): Contact {
  return { content, created_at: minutesAgo(ageMinutes), from, to: ME };
}

function chat(address: string, counterpart: string, done: boolean, ageMinutes: number): Chat {
  return {
    address,
    room: ROOM,
    phase: 'networking',
    phase_started_at: '',
    scenario: 'ai-future',
    language: 'ru',
    done,
    created_at: minutesAgo(ageMinutes),
    participants: [
      { chat: address, user: ME },
      { chat: address, user: counterpart }
    ]
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  localStorage.setItem(
    'bleak.identity',
    JSON.stringify({ roomAddress: ROOM, userAddress: ME, token: 'p-tok' })
  );
  identity.set({ roomAddress: ROOM, userAddress: ME, token: 'p-tok' });
  notificationsUnseen.set(false);
  fixture.users = [];
  fixture.handshakes = [];
  fixture.contacts = [];
  fixture.chats = [];
  mockedApi.listRoomUsers.mockImplementation(async () => structuredClone(fixture.users));
  mockedApi.listHandshakesOfUser.mockImplementation(async () => structuredClone(fixture.handshakes));
  mockedApi.listContactsSharedWith.mockImplementation(async () => structuredClone(fixture.contacts));
  mockedApi.listChatsOfUser.mockImplementation(async () => structuredClone(fixture.chats));
  mockedApi.createHandshake.mockResolvedValue({} as Handshake);
  // §4.41.C: the SHARED RoomHeaderBar gets the room name via ONE getRoom.
  mockedApi.getRoom.mockResolvedValue(structuredClone(room));
});

afterEach(() => {
  cleanup();
  identity.set(null);
  localStorage.clear();
  notificationsUnseen.set(false);
  setFeedHealth(true);
});

async function renderPage(): Promise<void> {
  render(Page, { props: {} });
  await waitFor(() => expect(mockedApi.listChatsOfUser).toHaveBeenCalled());
  await tick();
  await tick();
}

/** The feed row containing a given text fragment. */
function rowOf(text: string): HTMLElement | null {
  for (const row of document.querySelectorAll('.feed > li')) {
    if (row.textContent?.includes(text)) return row as HTMLElement;
  }
  return null;
}

describe('/notifications — feed items (G1; §4.42.A reworked item anatomy)', () => {
  it('renders handshake + contact items newest-first with avatar, name, description and relative time', async () => {
    fixture.users = [person('0xa', 'Алиса'), person('0xb', 'Борис')];
    fixture.handshakes = [handshake('0xa', 30)];
    fixture.contacts = [contact('0xb', 'telegram: @bob', 20)];
    await renderPage();
    const rows = [...document.querySelectorAll('.feed > li')];
    expect(rows).toHaveLength(2);
    // newest first: contact (20 мин) → incoming handshake (30 мин)
    const contactRow = rowOf('telegram: @bob');
    const hsRow = rowOf(ru['hs.added_you']);
    expect(
      contactRow && hsRow &&
        (rows.indexOf(contactRow) < rows.indexOf(hsRow))
    ).toBe(true);
    // contact anatomy: avatar keyed by the sharer, «Контакт от {name}», content, time
    const avatar = contactRow?.querySelector('.row .frame') as HTMLElement | null;
    expect(avatar?.style.width).toBe('56px');
    expect(avatar?.style.height).toBe('56px');
    expect(avatar?.querySelector('svg')?.getAttribute('aria-label')).toBe(
      ru['notif.contact.title'].replace('{name}', 'Борис')
    );
    expect(contactRow?.querySelector('.name')?.textContent).toBe(
      ru['notif.contact.title'].replace('{name}', 'Борис')
    );
    expect(contactRow?.querySelector('.description')?.textContent).toBe('telegram: @bob');
    expect(contactRow?.querySelector('.time')?.textContent).toBe('20 мин');
    // handshake anatomy: sender name + hs.added_you + relative time
    expect(hsRow?.querySelector('.name')?.textContent).toBe('Алиса');
    expect(hsRow?.querySelector('.description')?.textContent).toBe(ru['hs.added_you']);
    expect(hsRow?.querySelector('.time')?.textContent).toBe('30 мин');
    // §4.42.A: NO pixel-corners on the item cards (the recovered /people style)
    for (const row of rows) expect(row.classList.contains('pixel-corners')).toBe(false);
    // the item style recovered: surface card with radius-md (source-level)
    const source = await import('node:fs').then((fs) =>
      fs.readFileSync(
        (process.cwd().endsWith('/apps/web') ? process.cwd() : process.cwd() + '/apps/web') +
          '/src/lib/components/notifications/NotificationItem.svelte',
        'utf8'
      )
    );
    expect(source).toContain('border-radius: var(--radius-md)');
    expect(source).not.toContain('pixel-corners');
    expect(source).toContain('size={56}');
  });

  it('§4.42.A: chats in the snapshot render NO dialog rows — the feed keeps handshake + contact items only', async () => {
    fixture.users = [person('0xa', 'Алиса'), person('0xb', 'Борис')];
    fixture.contacts = [contact('0xa', 'tg: @alice', 20)];
    fixture.chats = [chat('0xc1', '0xb', false, 10), chat('0xc2', '0xa', true, 5)];
    await renderPage();
    const rows = [...document.querySelectorAll('.feed > li')];
    expect(rows).toHaveLength(1); // the contact only — no dialog items
    expect(rows[0]?.textContent).toContain('tg: @alice');
    expect(document.body.textContent).not.toContain('Новый диалог');
    expect(document.body.textContent).not.toContain('Диалог завершён');
  });

  it('caps the feed at the newest 50 items (G1)', async () => {
    fixture.contacts = Array.from({ length: 60 }, (_, i) => contact(`0x${i}`, `row ${i}`, i + 1));
    await renderPage();
    expect(document.querySelectorAll('.feed > li')).toHaveLength(50);
  });

  it('a roster-less sender falls back to the raw address', async () => {
    fixture.handshakes = [handshake('0xstranger', 15)];
    await renderPage();
    expect(screen.getByText('0xstranger')).toBeTruthy();
  });
});

describe('/notifications — states', () => {
  it('two skeleton cards before the first arrival, then they swap away', async () => {
    let resolveAll: (() => void) | undefined;
    mockedApi.listChatsOfUser.mockImplementation(
      () => new Promise<Chat[]>((resolve) => (resolveAll = () => resolve([])))
    );
    mockedApi.listRoomUsers.mockImplementation(async () => []);
    mockedApi.listHandshakesOfUser.mockImplementation(async () => []);
    mockedApi.listContactsSharedWith.mockImplementation(async () => []);
    render(Page, { props: {} });
    expect(document.querySelectorAll('.skeleton-card')).toHaveLength(2);
    resolveAll?.();
    await tick();
    await tick();
    expect(document.querySelectorAll('.skeleton-card')).toHaveLength(0);
  });

  it('no items → the EmptyState with the §4.40.G copy + hint', async () => {
    await renderPage();
    expect(screen.getByText(ru['notif.empty'])).toBeTruthy();
    expect(screen.getByText(ru['notif.empty.hint'])).toBeTruthy();
  });

  it('network failure shows the banner and preserves the last-known list dimmed (G9)', async () => {
    fixture.contacts = [contact('0xa', 'one', 2)];
    let fail = false;
    mockedApi.listContactsSharedWith.mockImplementation(async () => {
      if (fail) throw new NetworkError('/api/contact/x', new Error('offline'));
      return structuredClone(fixture.contacts);
    });
    await renderPage();
    expect(screen.getByText('one')).toBeTruthy();
    fail = true;
    await screen.findByText(ru['common.error.network'], undefined, { timeout: 5000 });
    expect(document.querySelector('.feed')?.classList.contains('dimmed')).toBe(true);
    fail = false;
    await screen.getByRole('button', { name: ru['common.retry'] }).click();
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
    expect(document.querySelector('.feed')?.classList.contains('dimmed')).toBe(false);
  });
});

describe('/notifications — handshake action rows (G2/G3/G4)', () => {
  it('an incoming handshake renders active Handshake! + Decline; accept POSTs { from_address: me, to_address: sender, status: 1 } with the persona Bearer (auto-injected) and morphs the item to the Chatting link state on success (G2)', async () => {
    fixture.users = [person('0xa', 'Алиса')];
    fixture.handshakes = [handshake('0xa', 30)];
    await renderPage();
    const accept = await screen.getByRole('button', { name: ru['notif.handshake.accept'] });
    const decline = screen.getByRole('button', { name: ru['notif.handshake.decline'] });
    expect(accept).toBeTruthy();
    expect(decline).toBeTruthy();
    await accept.click();
    await waitFor(() =>
      expect(mockedApi.createHandshake).toHaveBeenCalledWith({
        from_address: ME,
        to_address: '0xa',
        status: 1
      })
    );
    // the item morphs to the «Общаемся» link state (hs.chatting reused —
    // the outline pill in the meta column)
    await waitFor(() => expect(screen.getByText(ru['hs.chatting'])).toBeTruthy());
    const chattingLink = screen.getByText(ru['hs.chatting']).closest('a');
    expect(chattingLink?.getAttribute('href')).toBe('/chats');
    // the morph collapses the action row
    expect(screen.queryByRole('button', { name: ru['notif.handshake.accept'] })).toBeNull();
  });

  it('a 403 income-rule rejection renders the §2.9 state inline (aria-live polite), the action row STAYS and no other request is sent (G3)', async () => {
    fixture.users = [person('0xa', 'Алиса')];
    fixture.handshakes = [handshake('0xa', 30)];
    mockedApi.createHandshake.mockRejectedValue(
      new ApiError(403, '/api/handshake', 'handshake income rule')
    );
    await renderPage();
    const ticksAtStart = mockedApi.listChatsOfUser.mock.calls.length;
    await screen.getByRole('button', { name: ru['notif.handshake.accept'] }).click();
    const income = await screen.findByText(ru['hs.income_limit']);
    expect(income.closest('.income')?.getAttribute('aria-live')).toBe('polite');
    // the server body surfaces muted (§2.9)
    expect(screen.getByText(/handshake income rule/)).toBeTruthy();
    // the action row stays
    expect(screen.getByRole('button', { name: ru['notif.handshake.accept'] })).toBeTruthy();
    expect(screen.getByRole('button', { name: ru['notif.handshake.decline'] })).toBeTruthy();
    // no other request: no refresh was triggered by the rejection
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(mockedApi.listChatsOfUser.mock.calls.length).toBe(ticksAtStart);
    expect(mockedApi.createHandshake).toHaveBeenCalledTimes(1);
  });

  it('Decline collapses ONLY the action row locally — nothing is sent, no rejection copy (G4)', async () => {
    fixture.users = [person('0xa', 'Алиса')];
    fixture.handshakes = [handshake('0xa', 30)];
    await renderPage();
    await screen.getByRole('button', { name: ru['notif.handshake.decline'] }).click();
    // the action row collapsed
    expect(screen.queryByRole('button', { name: ru['notif.handshake.accept'] })).toBeNull();
    expect(screen.queryByRole('button', { name: ru['notif.handshake.decline'] })).toBeNull();
    // the item itself stays (avatar + name + description + time)
    expect(screen.getByText('Алиса')).toBeTruthy();
    expect(screen.getByText(ru['hs.added_you'])).toBeTruthy();
    // nothing was sent — and no copy implies a server-side rejection
    expect(mockedApi.createHandshake).not.toHaveBeenCalled();
    expect(document.body.textContent).not.toContain(ru['hs.income_limit']);
  });
});

describe('/notifications — contact links (G5; §4.42.A the open-chat pill)', () => {
  it('a contact item keeps the chat link: the outline open-chat pill routes to the sharer\u2019s dialog when one exists, else to /chats (G5)', async () => {
    fixture.users = [person('0xa', 'Алиса'), person('0xb', 'Борис')];
    fixture.contacts = [contact('0xa', 'tg: @alice', 2), contact('0xb', 'tg: @bob', 3)];
    fixture.chats = [chat('0xc-alice', '0xa', false, 10)];
    await renderPage();
    const alicePill = rowOf('tg: @alice')?.querySelector('a.open-chat') as HTMLAnchorElement;
    const bobPill = rowOf('tg: @bob')?.querySelector('a.open-chat') as HTMLAnchorElement;
    expect(alicePill?.getAttribute('href')).toBe('/chats/0xc-alice');
    expect(bobPill?.getAttribute('href')).toBe('/chats');
    // the pill copy is the /people open-chat label
    expect(alicePill?.textContent).toBe(ru['people.action.open_chat']);
  });

  it('the whole card is NOT a link (the recovered /people anatomy — the pill is the only nav)', async () => {
    fixture.users = [person('0xa', 'Алиса')];
    fixture.contacts = [contact('0xa', 'tg: @alice', 2)];
    await renderPage();
    const row = rowOf('tg: @alice');
    expect(row?.querySelector('a.card')).toBeNull();
    expect(row?.querySelectorAll('a')).toHaveLength(1);
  });
});

describe('/notifications — §4.41.C SHARED header + title row + feedHealthy (TZ17-01: C3/C4)', () => {
  function headerParts(): {
    bar: Element | null;
    roomName: Element | null;
    qr: Element | null;
    around: Element | null;
    dot: Element | null;
  } {
    const bar = document.querySelector('.top-bar');
    return {
      bar,
      roomName: bar?.querySelector('.room-name') ?? null,
      qr: bar?.querySelector('.tools a.icon-btn') ?? null,
      around: bar?.querySelector('.tools a.around') ?? null,
      dot: bar?.querySelector('.tools .live-dot') ?? null
    };
  }

  it('C3: the SAME shared header structure renders — room name, QR, Around, blinking dot (one component with /chats)', async () => {
    await renderPage();
    const { bar, roomName, qr, around, dot } = headerParts();
    expect(bar).toBeTruthy();
    expect(roomName?.textContent).toBe(room.name);
    expect(qr?.getAttribute('href')).toBe('/profile?tab=qr');
    expect(around?.getAttribute('href')).toBe('/room');
    expect(around?.getAttribute('aria-label')).toBe(ru['nav.room']);
    expect(dot).toBeTruthy();
    // the SAME component as /chats renders it (the shared import)
    const pageSrc = await import('node:fs').then((fs) =>
      fs.readFileSync(
        (process.cwd().endsWith('/apps/web') ? process.cwd() : process.cwd() + '/apps/web') +
          '/src/routes/notifications/+page.svelte',
        'utf8'
      )
    );
    expect(pageSrc).toContain('RoomHeaderBar');
    // the header shows NO bell and NO member count (the shared anatomy)
    expect(bar?.querySelector('a.bell')).toBeNull();
    expect(bar?.querySelector('.members')).toBeNull();
  });

  it('C3: the room name comes from ONE getRoom per mount (public read, no poller)', async () => {
    await renderPage();
    await screen.findByText(room.name);
    expect(mockedApi.getRoom).toHaveBeenCalledTimes(1);
    expect(mockedApi.getRoom).toHaveBeenCalledWith(ROOM);
    // the 4 s feed ticks never re-fetch the room
    await waitFor(
      () => expect(mockedApi.listChatsOfUser.mock.calls.length).toBeGreaterThan(1),
      { timeout: 6000 }
    );
    expect(mockedApi.getRoom).toHaveBeenCalledTimes(1);
  }, 20_000);

  it('C3: the «Уведомления» title row renders BELOW the header; NO back control remains', async () => {
    await renderPage();
    const main = document.querySelector('main.notifications-page');
    const titleRow = main?.querySelector('.title-row');
    const h1 = titleRow?.querySelector('h1');
    expect(h1?.textContent).toBe(ru['notif.title']);
    // the back control is REMOVED (the footer Notifications tab is the
    // return path, §4.41.B)
    expect(document.querySelector('.back')).toBeNull();
    expect(screen.queryByRole('button', { name: ru['common.back'] })).toBeNull();
    // DOM order: the shared header first, the title row after it
    const bar = document.querySelector('.top-bar');
    if (!bar || !main || !titleRow) return;
    expect(bar.compareDocumentPosition(main) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(
      main.compareDocumentPosition(titleRow) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });

  it.each([
    ['healthy → the dot pulses (no .stalled)', true],
    ['error/backoff → the dot turns solid muted (.stalled)', false]
  ])('C4 feedHealthy matrix: %s', async (_name, healthy) => {
    await renderPage();
    const { dot } = headerParts();
    // the store-published health signal drives the shared component
    setFeedHealth(healthy);
    await tick();
    await tick();
    expect(dot?.classList.contains('stalled')).toBe(!healthy);
  });

  it('C4: the feedHealthy store publishes the health (no active error = healthy; no new poller)', async () => {
    const { feedHealthy, setFeedHealth: setHealth } = await import(
      '../src/lib/stores/notifications'
    );
    expect(get(feedHealthy)).toBe(true); // default = healthy
    setHealth(false);
    expect(get(feedHealthy)).toBe(false);
    setHealth(true);
    expect(get(feedHealthy)).toBe(true);
  });
});

describe('/notifications — seen marker on visit (G7) + guard + teardown (G9)', () => {
  it('visiting /notifications writes the per-persona notificationsSeen and clears the dot immediately', async () => {
    notificationsUnseen.set(true);
    markNotificationsSeen(ROOM, ME, Date.now() - 60_000); // an older marker
    await renderPage();
    expect(localStorage.getItem('bleak.notificationsSeen')).not.toBeNull();
    expect(getNotificationsSeen(ROOM, ME)).toBeGreaterThan(Date.now() - 30_000);
    expect(get(notificationsUnseen)).toBe(false);
  });

  it('the marker is per persona: another persona on the same device keeps its own timestamp (G8)', async () => {
    await renderPage();
    expect(getNotificationsSeen(ROOM, ME)).toBeGreaterThan(0);
    expect(getNotificationsSeen('0xother', '0xother')).toBe(0);
  });

  it('no identity → redirect to the join entry and no data fetch', async () => {
    const { goto } = await import('$app/navigation');
    identity.set(null);
    localStorage.removeItem('bleak.identity');
    render(Page, { props: {} });
    await tick();
    await tick();
    expect(goto).toHaveBeenCalledWith('/invite');
    expect(mockedApi.listChatsOfUser).not.toHaveBeenCalled();
  });

  it('stops the 4 s poller on unmount — no network requests after teardown (G9)', async () => {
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

  it('the page polls all four existing endpoints every 4 s — no new endpoint (G8)', async () => {
    vi.useFakeTimers();
    try {
      render(Page, { props: {} });
      await vi.advanceTimersByTimeAsync(10);
      const chatsAtMount = mockedApi.listChatsOfUser.mock.calls.length;
      await vi.advanceTimersByTimeAsync(4000);
      expect(mockedApi.listChatsOfUser.mock.calls.length).toBeGreaterThan(chatsAtMount);
      expect(mockedApi.listHandshakesOfUser).toHaveBeenCalled();
      expect(mockedApi.listContactsSharedWith).toHaveBeenCalled();
      expect(mockedApi.listRoomUsers).toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('notif.* i18n — RU/EN parity (§4.40.G; §4.42.A dead keys absent)', () => {
  it('all notif.* keys exist in BOTH dictionaries with the §4.40.G RU copy verbatim', () => {
    const keys = [
      'notif.title',
      'notif.open',
      'notif.dot_aria',
      'notif.empty',
      'notif.empty.hint',
      'notif.handshake.accept',
      'notif.handshake.decline',
      'notif.contact.title'
    ] as const;
    for (const key of keys) {
      expect(en[key]?.trim().length).toBeGreaterThan(0);
      expect(ru[key]?.trim().length).toBeGreaterThan(0);
    }
    // verbatim §4.40.G copy
    expect(ru['notif.title']).toBe('Уведомления');
    expect(en['notif.title']).toBe('Notifications');
    expect(ru['notif.empty']).toBe('Уведомлений пока нет');
    expect(en['notif.empty']).toBe('No notifications yet');
    expect(ru['notif.empty.hint']).toBe('Здесь появятся рукопожатия, контакты и диалоги.');
    expect(en['notif.empty.hint']).toBe('Handshakes, contacts and dialogs will appear here.');
    expect(ru['notif.handshake.accept']).toBe('Хендшейк!');
    expect(en['notif.handshake.accept']).toBe('Handshake!');
    // Decline avoids a rejection verb in RU (the §3.3 ruling-2 semantics)
    expect(ru['notif.handshake.decline']).toBe('Скрыть');
    expect(en['notif.handshake.decline']).toBe('Decline');
    expect(ru['notif.contact.title']).toBe('Контакт от {name}');
    expect(en['notif.contact.title']).toBe('Contact from {name}');
  });

  it('§4.42.A: the 4 dead keys are absent from BOTH dictionaries', () => {
    for (const dict of [en, ru]) {
      expect('notif.dialog.new' in dict).toBe(false);
      expect('notif.dialog.finished' in dict).toBe(false);
      expect('settings.notif.dialog' in dict).toBe(false);
      expect('settings.notif.finished' in dict).toBe(false);
    }
  });
});
