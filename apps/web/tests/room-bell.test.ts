/** /room header bell tests (DESIGN §4.40.G, TZ16-03 — G7): the
 * notifications icon-button sits BETWEEN the room name and the scan button
 * (scan stays the header's last control before the live-dot/count), is a
 * 48px target linking to /notifications, carries the accent badge-dot while
 * `$notificationsUnseen` with the visually-hidden notif.dot_aria clause in
 * its accessible name, and the dot state is fed by the EXISTING
 * listHandshakesOfUser/listChatsOfUser poll ticks (no new poller, G8). */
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
import { ru } from '../src/lib/i18n/ru';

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

describe('/room — the notifications bell (§4.40.G, G7)', () => {
  it('renders between the room name and the scan button — scan stays the header\u2019s last control before the live-dot/count', async () => {
    mountIdentity();
    render(RoomPage, { props: {} });
    await screen.findByText(room.name);
    const tools = document.querySelector('.top-bar .tools');
    expect(tools).toBeTruthy();
    const bell = tools?.querySelector('a.bell');
    const scan = tools?.querySelector('button.scan');
    const liveDot = tools?.querySelector('.live-dot');
    // DOM order: bell → scan → live-dot → members count
    expect(bell).toBeTruthy();
    expect(scan).toBeTruthy();
    expect(liveDot).toBeTruthy();
    if (!bell || !scan || !liveDot) return; // narrowed for compareDocumentPosition
    const order = bell.compareDocumentPosition(scan) & Node.DOCUMENT_POSITION_FOLLOWING;
    expect(order).toBeTruthy();
    // scan stays the header's LAST control before the live-dot/count
    expect(scan.compareDocumentPosition(liveDot) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // the bell navigates to /notifications with the §4.40.G accessible name
    expect(bell.getAttribute('href')).toBe('/notifications');
    expect(bell.getAttribute('aria-label')).toBe(ru['notif.open']);
  });

  it('carries the accent badge-dot while $notificationsUnseen with the visually-hidden dot_aria clause; clears when seen', async () => {
    mountIdentity();
    notificationsUnseen.set(true);
    render(RoomPage, { props: {} });
    await screen.findByText(room.name);
    const bell = document.querySelector('a.bell');
    expect(bell?.querySelector('.badge-dot')).toBeTruthy();
    expect(bell?.textContent).toContain(ru['notif.dot_aria']);
    // visiting /notifications marks seen (markNotificationsSeen) — the dot clears immediately
    const { markNotificationsSeen } = await import('../src/lib/stores/notifications');
    markNotificationsSeen(room.address, ME);
    await waitFor(() => expect(get(notificationsUnseen)).toBe(false));
    expect(bell?.querySelector('.badge-dot')).toBeNull();
  });

  it('the dot lights from the EXISTING poll ticks — a newer incoming handshake on a tick sets it (no new poller, G8)', async () => {
    mountIdentity();
    render(RoomPage, { props: {} });
    await screen.findByText(room.name);
    // fresh storage → the persona has never visited /notifications → the
    // incoming handshake on the FIRST tick is newer than the seen marker
    data.handshakes = [hs('0xalice', ME, '2026-11-25T11:30:00Z')];
    await waitFor(() => expect(get(notificationsUnseen)).toBe(true), { timeout: 6000 });
    await waitFor(() => expect(document.querySelector('a.bell .badge-dot')).toBeTruthy());
    // outgoing handshakes create no events — the dot stays off for them
    notificationsUnseen.set(false);
    data.handshakes = [hs(ME, '0xalice', '2026-11-25T11:30:00Z')];
    await waitFor(() => {
      // the tick re-evaluates: no incoming → the dot stays cleared
      return expect(document.querySelector('a.bell .badge-dot')).toBeNull();
    }, { timeout: 6000 });
  });
});
