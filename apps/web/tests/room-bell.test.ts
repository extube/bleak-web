/** /room header tests (DESIGN §4.41.C-5, TZ17-01): the notifications BELL
 * is REMOVED from the header (the footer Notifications tab — §4.41.B —
 * renders on /room with the same destination and the same unread dot, so
 * the header bell duplicated it; `notif.open` goes inert, key kept
 * unused). The header returns to room name · scan button · live-dot ·
 * members count — the §3.2 family; notifications stay reachable via the
 * footer tab and the §4.40.G detection still rides the EXISTING poll
 * ticks (no new poller, G8). */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/svelte';
import { get } from 'svelte/store';
import type { Chat, Handshake, Room, User } from '@bleak/api-client';

vi.mock('$app/navigation', () => ({ goto: vi.fn() }));
vi.mock('$app/paths', () => ({ resolve: (route: string) => route }));

vi.mock('#lib/api/client', () => ({
  api: {
    getRoom: vi.fn(),
    listRoomUsers: vi.fn(),
    listHandshakesOfUser: vi.fn(),
    listChatsOfUser: vi.fn(),
    createHandshake: vi.fn()
  }
}));

import { api } from '#lib/api/client';
import { identity } from '#lib/stores/identity';
import { notificationsUnseen } from '#lib/stores/notifications';
import RoomPage from '../src/routes/room/+page.svelte';

const ME = '0xme';

const room: Room = {
  address: '0xroom',
  name: 'Хостел «Пиксель»',
  description: 'Митап по пиксель-арту',
  language: 'ru',
  max_user: 50,
  created_at: '',
  updated_at: '',
  deleted_at: null
};

function user(address: string, name: string): User {
  return {
    active: true,
    address,
    room: room.address,
    name,
    greeting: '',
    public_bio: '',
    private_bio: '',
    language: 'ru',
    created_at: '',
    updated_at: '',
    deleted_at: null
  };
}

function hs(from: string, to: string, createdAt: string): Handshake {
  return {
    tx_id: `${from}-${to}`,
    from_address: from,
    to_address: to,
    room: room.address,
    status: 1,
    value: 1,
    created_at: createdAt
  };
}

const alice = user('0xalice', 'Алиса');

const data = {
  users: [] as User[],
  handshakes: [] as Handshake[],
  chats: [] as Chat[]
};

function mountIdentity(): void {
  localStorage.setItem(
    'bleak.identity',
    JSON.stringify({ roomAddress: room.address, userAddress: ME, token: 'p-tok' })
  );
  identity.set({ roomAddress: room.address, userAddress: ME, token: 'p-tok' });
}

const mockedApi = vi.mocked(api, true);

beforeEach(() => {
  localStorage.clear();
  identity.set(null);
  notificationsUnseen.set(false);
  vi.clearAllMocks();
  data.users = [user(ME, 'Я'), alice];
  data.handshakes = [];
  data.chats = [];
  mockedApi.getRoom.mockResolvedValue(room);
  mockedApi.listRoomUsers.mockImplementation(() => Promise.resolve(data.users));
  mockedApi.listHandshakesOfUser.mockImplementation(() => Promise.resolve(data.handshakes));
  mockedApi.listChatsOfUser.mockImplementation(() => Promise.resolve(data.chats));
  mockedApi.createHandshake.mockResolvedValue({} as Handshake);
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  identity.set(null);
  notificationsUnseen.set(false);
});

describe('/room — the header bell is REMOVED (§4.41.C-5, TZ17-01)', () => {
  it('the header shows NO bell in any state — even while $notificationsUnseen is lit', async () => {
    mountIdentity();
    notificationsUnseen.set(true);
    render(RoomPage, { props: {} });
    await screen.findByText(room.name);
    const tools = document.querySelector('.top-bar .tools');
    expect(tools).toBeTruthy();
    expect(tools?.querySelector('a.bell')).toBeNull();
    // no /notifications link lives in the header at all
    expect(tools?.querySelector('a[href="/notifications"]')).toBeNull();
    // the header's room name still renders
    expect(screen.getByText(room.name)).toBeTruthy();
  });

  it('the header returns to room name · scan button · live-dot · members count (the §3.2 family; scan is the last control before the dot/count)', async () => {
    mountIdentity();
    render(RoomPage, { props: {} });
    await screen.findByText(room.name);
    const tools = document.querySelector('.top-bar .tools');
    expect(tools).toBeTruthy();
    const scan = tools?.querySelector('button.scan');
    const liveDot = tools?.querySelector('.live-dot');
    const members = tools?.querySelector('.members');
    expect(scan).toBeTruthy();
    expect(liveDot).toBeTruthy();
    expect(members).toBeTruthy();
    if (!scan || !liveDot || !members) return; // narrowed for compareDocumentPosition
    expect(scan.compareDocumentPosition(liveDot) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(
      liveDot.compareDocumentPosition(members) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });

  it('notifications stay reachable via the footer tab: a newer incoming handshake on a poll tick still lights $notificationsUnseen (no new poller, G8)', async () => {
    mountIdentity();
    render(RoomPage, { props: {} });
    await screen.findByText(room.name);
    // fresh storage → the persona has never visited /notifications → the
    // incoming handshake on the FIRST tick is newer than the seen marker
    data.handshakes = [hs('0xalice', ME, '2026-11-25T11:30:00Z')];
    await waitFor(() => expect(get(notificationsUnseen)).toBe(true), { timeout: 6000 });
    // the footer Notifications tab renders the same dot (the TabBar suite
    // covers its anatomy) — here only the store wiring matters
    expect(get(notificationsUnseen)).toBe(true);
    // outgoing handshakes create no events — the dot stays off for them
    notificationsUnseen.set(false);
    data.handshakes = [hs(ME, '0xalice', '2026-11-25T11:30:00Z')];
    await waitFor(() => {
      return expect(get(notificationsUnseen)).toBe(false);
    }, { timeout: 6000 });
  });
});
