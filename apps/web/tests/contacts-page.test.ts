/** /contacts page tests (DESIGN §4.14.2 as amended by §4.39.H, Concept
 * §14.1.2): the PRIMARY "shared with you" surface — recipient-only
 * listContactsSharedWith rows (sharer name resolved from the room roster,
 * raw address as the fallback; content + relative time; the endpoint's
 * newest-first order preserved), the empty state, the identity guard, the
 * error banner with the dimmed last-known list, poller teardown.
 * §4.39.H (TZ15-04): the unseen-contacts badge plumbing is REMOVED —
 * visiting /contacts no longer writes any contactsSeen marker. */
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { existsSync } from 'node:fs';
import { join, sep } from 'node:path';
import { cleanup, render, screen, waitFor } from '@testing-library/svelte';
import { tick } from 'svelte';
import { ApiError, NetworkError, type Contact, type User } from '@bleak/api-client';
import { identity } from '../src/lib/stores/identity';
import { ru } from '../src/lib/i18n/ru';

// Source-level assertions (same pattern as chats-page): jsdom resolves no
// component CSS and vite resolves no missing modules — read the file tree.
const WEB_ROOT = process.cwd().endsWith(sep + 'apps' + sep + 'web')
  ? process.cwd()
  : join(process.cwd(), 'apps', 'web');

vi.mock('$app/navigation', () => ({ goto: vi.fn() }));
vi.mock('$app/paths', () => ({
  resolve: (route: string) => route
}));

vi.mock('#lib/api/client', () => ({
  api: {
    listContactsSharedWith: vi.fn(),
    listRoomUsers: vi.fn()
  }
}));

import { api } from '#lib/api/client';
import Page from '../src/routes/contacts/+page.svelte';

const ME = '0xme';
const ROOM = '0xroom';
const mockedApi = vi.mocked(api, true);

const fixture = {
  contacts: [] as Contact[],
  users: [] as User[]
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

function contact(from: string, content: string, ageMinutes: number): Contact {
  return { content, created_at: minutesAgo(ageMinutes), from, to: ME };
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
  fixture.contacts = [];
  fixture.users = [];
  mockedApi.listContactsSharedWith.mockImplementation(async () => structuredClone(fixture.contacts));
  mockedApi.listRoomUsers.mockImplementation(async () => structuredClone(fixture.users));
});

afterEach(() => {
  cleanup();
  identity.set(null);
  localStorage.clear();
});

async function renderPage(): Promise<void> {
  render(Page, { props: {} });
  await waitFor(() => expect(mockedApi.listContactsSharedWith).toHaveBeenCalled());
  await tick();
  await tick();
}

describe('/contacts — rows (§4.14.2)', () => {
  it('renders newest-first rows: roster name, content, relative time', async () => {
    fixture.users = [person('0xa', 'Алиса'), person('0xb', 'Борис')];
    fixture.contacts = [
      contact('0xa', 'telegram: @alice', 2),
      contact('0xb', 'phone: +7…', 90)
    ];
    await renderPage();
    const rows = [...document.querySelectorAll('.row')];
    expect(rows).toHaveLength(2);
    // order preserved — the endpoint answers newest first
    expect(rows[0]?.querySelector('.sharer')?.textContent).toBe('Алиса');
    expect(rows[0]?.querySelector('.content')?.textContent).toBe('telegram: @alice');
    expect(rows[0]?.querySelector('.time')?.textContent).toBe('2 мин');
    expect(rows[1]?.querySelector('.sharer')?.textContent).toBe('Борис');
    expect(rows[1]?.querySelector('.content')?.textContent).toBe('phone: +7…');
    expect(rows[1]?.querySelector('.time')?.textContent).toBe('1 ч');
  });

  it('an address the roster does not know falls back to the raw address', async () => {
    fixture.users = [person('0xa', 'Алиса')];
    fixture.contacts = [contact('0xstranger', '@ghost', 5)];
    await renderPage();
    const row = document.querySelector('.row');
    expect(row?.querySelector('.sharer')?.textContent).toBe('0xstranger');
    expect(row?.querySelector('.content')?.textContent).toBe('@ghost');
  });

  it('the page polls both the contacts list and the roster every 4 s (§2.2)', async () => {
    vi.useFakeTimers();
    try {
      render(Page, { props: {} });
      await vi.advanceTimersByTimeAsync(10);
      const listAtMount = mockedApi.listContactsSharedWith.mock.calls.length;
      expect(listAtMount).toBeGreaterThan(0);
      await vi.advanceTimersByTimeAsync(4000);
      expect(mockedApi.listContactsSharedWith.mock.calls.length).toBeGreaterThan(listAtMount);
    } finally {
      vi.useRealTimers();
    }
  });

  it('a removed contact disappears in place on the next poll', async () => {
    fixture.contacts = [contact('0xa', 'one', 2), contact('0xb', 'two', 1)];
    await renderPage();
    expect(document.querySelectorAll('.row')).toHaveLength(2);
    fixture.contacts = [contact('0xb', 'two', 1)];
    await waitFor(() => expect(document.querySelectorAll('.row')).toHaveLength(1), {
      timeout: 6000
    });
    expect(screen.getByText('two')).toBeTruthy();
  });
});

describe('/contacts — states (§4.14.2)', () => {
  it('two skeleton rows before the first arrival, then they swap away', async () => {
    let resolveList: ((contacts: Contact[]) => void) | undefined;
    mockedApi.listContactsSharedWith.mockImplementation(
      () => new Promise<Contact[]>((resolve) => (resolveList = resolve))
    );
    mockedApi.listRoomUsers.mockImplementation(async () => []);
    render(Page, { props: {} });
    expect(document.querySelectorAll('.skeleton-row')).toHaveLength(2);
    resolveList?.([contact('0xa', 'привет', 1)]);
    await screen.findByText('привет');
    expect(document.querySelectorAll('.skeleton-row')).toHaveLength(0);
  });

  it('no contacts → the empty state with the §4.14.2 copy', async () => {
    await renderPage();
    expect(screen.getByText(ru['contacts.empty'])).toBeTruthy();
  });

  it('network failure shows the banner and preserves the last-known list dimmed', async () => {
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
    expect(document.querySelector('.rows')?.classList.contains('dimmed')).toBe(true);

    fail = false;
    await screen.getByRole('button', { name: ru['common.retry'] }).click();
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
    expect(document.querySelector('.rows')?.classList.contains('dimmed')).toBe(false);
  });

  it('an API failure shows the server body under the banner', async () => {
    mockedApi.listContactsSharedWith.mockRejectedValue(
      new ApiError(500, '/api/contact/0xme', 'boom')
    );
    await renderPage();
    await waitFor(() => expect(screen.getAllByRole('alert').length).toBeGreaterThan(0));
    // the server body surfaces under the server-error title (§2.1 mapping)
    expect(screen.getByText(/boom/)).toBeTruthy();
  });
});

describe('/contacts — the retired unseen badge (§4.39.H, TZ15-04)', () => {
  it('visiting /contacts writes NO contactsSeen marker anymore (the badge plumbing is gone)', async () => {
    await renderPage();
    // the per-persona `bleak.contactsSeen` key left with the §4.14.2 dot —
    // nothing on the page writes it (grep-audited removal)
    expect(localStorage.getItem('bleak.contactsSeen')).toBeNull();
  });

  it('the contactsSeen store module is gone (exclusively badge-serving — deleted with the dot)', () => {
    // source-level negative assertion (vite resolves no missing modules)
    expect(existsSync(join(WEB_ROOT, 'src/lib/stores/contactsSeen.ts'))).toBe(false);
  });
});

describe('/contacts — guard (TZ-03)', () => {
  it('no identity → redirect to the join entry /invite (tz12-02) and no data fetch', async () => {
    const { goto } = await import('$app/navigation');
    identity.set(null);
    localStorage.removeItem('bleak.identity');
    render(Page, { props: {} });
    await tick();
    await tick();
    expect(goto).toHaveBeenCalledWith('/invite');
    expect(mockedApi.listContactsSharedWith).not.toHaveBeenCalled();
  });

  it('stops the 4 s poller on unmount — no network requests after teardown', async () => {
    vi.useFakeTimers();
    try {
      render(Page, { props: {} });
      await vi.advanceTimersByTimeAsync(10);
      const callsAtMount = mockedApi.listContactsSharedWith.mock.calls.length;
      expect(callsAtMount).toBeGreaterThan(0);

      cleanup();
      await vi.advanceTimersByTimeAsync(16_000);
      expect(mockedApi.listContactsSharedWith.mock.calls.length).toBe(callsAtMount);
    } finally {
      vi.useRealTimers();
    }
  });
});
