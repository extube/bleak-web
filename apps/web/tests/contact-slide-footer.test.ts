/** TZ15-01 (DESIGN §4.39.A, Concept §55.1): the dialog FOOTER's second
 * ShareContactSlide instance — the sheet variant in the former
 * Summarization-button slot, driven by the ONE (me → counterpart) pair
 * state (stores/contactPairMarks.ts) together with the summary sheet's
 * slide. Parametrized `it.each` per TZ §8.8 rule 6:
 * - the four slide states (armed / disabled / pending / shared) × the two
 *   mounts {footer, sheet};
 * - the response matrix {201, 409, other-failure} → shared / shared /
 *   armed + inline hint (role="status", no ErrorBanner in the footer);
 * - cross-instance sync (a gesture in either flips both, no reload);
 * - the 12-flake confetti gates on "gesture made here + shared landed"
 *   (a re-mount replays nothing) and exactly one POST /api/contact fires
 *   per completed gesture.
 *
 * Concept §55.10: the FOOTER slide exists only on the FINISHED dialog
 * (Chat.done) — while !done a non-interactive status replaces it — so every
 * test here runs on the done path; the slide states themselves are
 * unchanged from the TZ15-01 landing. */
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/svelte';
import { get } from 'svelte/store';
import { tick } from 'svelte';
import { readFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import { ApiError, NetworkError, type Chat, type Contact, type Message, type User } from '@bleak/api-client';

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
    getRoom: vi.fn()
  },
  apiRaw: apiRawMock,
  HOST_NOTICE_KEY: 'bleak.hostNotice'
}));

import { api, apiRaw } from '#lib/api/client';
import { identity } from '#lib/stores/identity';
import { contactPairMarks } from '../src/lib/stores/contactPairMarks';
import Page from '../src/routes/chats/[address]/+page.svelte';
import { ru } from '../src/lib/i18n/ru';
import { en } from '../src/lib/i18n/en';

const ME = '0xme';
const ROOM = '0xroom';
const CHAT = '0xchat1';
const CARD = 'telegram: @me';
const mockedApi = vi.mocked(api, true);
const mockedApiRaw = vi.mocked(apiRaw, true);

// Source-level CSS assertions (§4.42.D width contract) read the page and
// tokens files — jsdom resolves no component CSS (the chats-page pattern).
const WEB_ROOT = process.cwd().endsWith(sep + 'apps' + sep + 'web')
  ? process.cwd()
  : join(process.cwd(), 'apps', 'web');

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
    created_at: new Date(Date.now() - 600_000).toISOString(),
    updated_at: new Date(Date.now() - 600_000).toISOString(),
    deleted_at: null
  };
}

function baseChat(done = false): Chat {
  return {
    address: CHAT,
    room: ROOM,
    phase: 'networking',
    phase_started_at: new Date(Date.now() - 300_000).toISOString(),
    scenario: 'ai-future',
    language: 'ru',
    created_at: new Date(Date.now() - 300_000).toISOString(),
    participants: [
      { chat: CHAT, user: ME },
      { chat: CHAT, user: '0xa' }
    ],
    ...(done ? { done: true } : {})
  };
}

function message(txId: string, from: string, content: string): Message {
  return {
    tx_id: txId,
    chat: CHAT,
    from,
    to: from === ME ? '0xa' : ME,
    content,
    created_at: new Date(Date.now() - 60_000).toISOString()
  };
}

function contactFixture(): Contact {
  return {
    content: CARD,
    created_at: new Date().toISOString(),
    from: ME,
    to: '0xa'
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  mockPage.params = { address: CHAT };
  localStorage.clear();
  sessionStorage.clear();
  contactPairMarks.set({});
  localStorage.setItem(
    'bleak.identity',
    JSON.stringify({ roomAddress: ROOM, userAddress: ME, token: 'p-tok' })
  );
  identity.set({ roomAddress: ROOM, userAddress: ME, token: 'p-tok' });
  mockedApi.getChat.mockImplementation(async () => baseChat());
  mockedApi.listRoomUsers.mockImplementation(async () => [person(ME, 'Я'), person('0xa', 'Алиса')]);
  mockedApi.listChatMessages.mockImplementation(async () => [message('tx1', '0xa', 'Привет.')]);
  mockedApiRaw.getChat.mockImplementation(async () => baseChat());
  mockedApiRaw.listChatMessages.mockImplementation(async () => [message('tx1', '0xa', 'Привет.')]);
  mockedApi.hardMatch.mockResolvedValue({
    summary: {
      chat: CHAT,
      checkpoints: [],
      created_at: new Date().toISOString(),
      description: 'd',
      room: ROOM,
      score: 66,
      user_a: ME,
      user_b: '0xa'
    },
    created: true
  });
});

afterEach(() => {
  cleanup();
  identity.set(null);
  localStorage.clear();
  sessionStorage.clear();
  contactPairMarks.set({});
});

async function renderPage(done = false): Promise<void> {
  mockedApi.getChat.mockImplementation(async () => baseChat(done));
  mockedApiRaw.getChat.mockImplementation(async () => baseChat(done));
  if (done) {
    mockedApi.listChatMessages.mockImplementation(async () => [
      message('tx1', '0xa', 'Прощальный ответ агентов.')
    ]);
    mockedApiRaw.listChatMessages.mockImplementation(async () => [
      message('tx1', '0xa', 'Прощальный ответ агентов.')
    ]);
  }
  render(Page, { props: {} });
  await waitFor(() => expect(mockedApi.listChatMessages).toHaveBeenCalled());
  await tick();
  await tick();
  if (done) {
    // the tz5-06 auto-open + the background fetch: wait for the sheet's
    // content (and its embedded slide) to be on screen
    await waitFor(
      () => expect(document.querySelector('[role="dialog"] .share .slide')).toBeTruthy(),
      { timeout: 4000 }
    );
  }
}

function seedCard(): void {
  localStorage.setItem('bleak.contactCard', JSON.stringify({ [`0xroom|${ME}`]: CARD }));
}

function seedSharedMark(): void {
  localStorage.setItem(
    'bleak.contactPairMarks',
    JSON.stringify({
      [CHAT]: { counterpart: '0xa', content: CARD, createdAt: '2026-11-19T10:00:00.000Z' }
    })
  );
}

/** The slide of one mount: the footer's instance or the sheet's embed. */
function slideIn(mount: 'footer' | 'sheet'): HTMLElement {
  const selector =
    mount === 'footer' ? 'footer .share .slide' : '[role="dialog"] .share .slide';
  const slide = document.querySelector(selector) as HTMLElement | null;
  if (!slide) throw new Error(`no ${mount} slide rendered`);
  return slide;
}

describe('§4.39.A: the four slide states across BOTH mounts (one pair state)', () => {
  it.each([
    ['armed', 'footer'],
    ['armed', 'sheet'],
    ['disabled', 'footer'],
    ['disabled', 'sheet'],
    ['pending', 'footer'],
    ['pending', 'sheet'],
    ['shared', 'footer'],
    ['shared', 'sheet']
  ] as const)('%s × %s: both instances read the SAME pair state (§4.39.A-3)', async (state, mount) => {
    // §55.10: both mounts live on the finished dialog (done = true)
    if (state === 'disabled') {
      // no local card → the disabled state with the no-card hint
      await renderPage(true);
    } else {
      seedCard();
      if (state === 'shared') seedSharedMark();
      await renderPage(true);
    }

    if (state === 'pending') {
      // complete the gesture against a deferred request → in-flight
      let releaseContact: (() => void) | undefined;
      mockedApi.shareContact.mockImplementation(
        () =>
          new Promise<Contact>((resolveContact) => {
            releaseContact = () => resolveContact(contactFixture());
          })
      );
      const thumb = slideIn(mount).querySelector('.thumb') as HTMLButtonElement;
      await thumb.click();
      await tick();
      const slide = slideIn(mount);
      expect(slide.classList.contains('pending')).toBe(true);
      expect(thumb.disabled).toBe(true); // no second grip while in flight
      releaseContact?.();
      await tick();
      return;
    }

    const slide = slideIn(mount);
    const thumb = slide.querySelector('.thumb') as HTMLButtonElement;
    if (state === 'armed') {
      expect(slide.classList.contains('armed')).toBe(true);
      expect(slide.getAttribute('aria-disabled')).toBe('false');
      expect(slide.textContent).toContain(ru['chat.contact_share.sheet_label']);
      expect(thumb.disabled).toBe(false);
      expect(slide.querySelector('.candy')).toBeTruthy();
    } else if (state === 'disabled') {
      expect(slide.classList.contains('disabled')).toBe(true);
      expect(slide.getAttribute('aria-disabled')).toBe('true');
      expect(slide.textContent).toContain(ru['chat.contact_share.no_card']);
      expect(thumb.disabled).toBe(true);
      // cannot complete: clicking an inert thumb never fires the request
      await thumb.click();
      expect(mockedApi.shareContact).not.toHaveBeenCalled();
    } else {
      // shared (hydrated mark — no gesture made here): the 409 "already
      // shared" label, the terminal state, no confetti replay
      expect(slide.classList.contains('shared')).toBe(true);
      expect(slide.getAttribute('aria-disabled')).toBe('true');
      expect(slide.textContent).toContain(ru['chat.contact_share.shared']);
      expect(slide.textContent).not.toContain(ru['chat.contact_share.shared_done']);
      expect(thumb.disabled).toBe(true);
      expect(slide.querySelector('.confetti')).toBeNull();
      expect(mockedApi.shareContact).not.toHaveBeenCalled();
    }
  });
});

describe('§4.39.A: the footer response matrix — {201, 409, failure}', () => {
  it.each([
    ['201 shared', 201],
    ['409 already shared', 409],
    ['400 failure', 400]
  ])('%s: the footer slide lands the right state, the sheet untouched otherwise', async (_name, status) => {
    seedCard();
    await renderPage(true); // §55.10: the footer slide lives on the done dialog
    if (status === 201) {
      mockedApi.shareContact.mockResolvedValue(contactFixture());
    } else {
      mockedApi.shareContact.mockRejectedValue(
        new ApiError(status, '/api/contact', 'contact rejected')
      );
    }

    const slide = slideIn('footer');
    await (slide.querySelector('.thumb') as HTMLButtonElement).click();
    await waitFor(() =>
      expect(mockedApi.shareContact).toHaveBeenCalledWith('0xa', CARD, ME)
    );
    await tick();
    await tick();

    if (status === 400) {
      // any other failure keeps the slide ARMED + the inline retry hint
      // under the track (role="status") — no ErrorBanner in the footer
      expect(slide.classList.contains('armed')).toBe(true);
      expect(slide.querySelector('.candy')).toBeTruthy();
      expect((slide.querySelector('.thumb') as HTMLButtonElement).disabled).toBe(false);
      const hint = document.querySelector('footer .share-hint');
      expect(hint?.getAttribute('role')).toBe('status');
      expect(hint?.textContent).toContain(ru['chat.contact_share.footer.error']);
      expect(en['chat.contact_share.footer.error']).toContain('swipe again');
      expect(screen.queryByRole('alert')).toBeNull(); // no ErrorBanner
      // the pair was NOT marked shared
      expect(get(contactPairMarks)[CHAT]).toBeUndefined();
      expect(localStorage.getItem('bleak.contactPairMarks')).toBeNull();
    } else {
      // 201 AND 409 both land the shared state (a gesture made here swaps
      // the hint to the completion copy, mirroring the sheet's §4.15.C-8)
      expect(slide.classList.contains('shared')).toBe(true);
      expect(slide.textContent).toContain(ru['chat.contact_share.shared_done']);
      expect(slide.querySelector('.thumb')).toBeTruthy();
      // the chat-keyed pair mark persisted (the §4.39.E-4 contract)
      expect(get(contactPairMarks)[CHAT]).toMatchObject({
        counterpart: '0xa',
        content: CARD
      });
      expect(JSON.parse(localStorage.getItem('bleak.contactPairMarks') ?? '{}')).toMatchObject({
        [CHAT]: { counterpart: '0xa', createdAt: expect.any(String) }
      });
      // the shared transition plays the component-level 12-flake confetti
      const confetti = slide.querySelector('.confetti');
      expect(confetti).toBeTruthy();
      expect(confetti?.querySelectorAll('.flake')).toHaveLength(12);
      expect(screen.queryByRole('alert')).toBeNull();
    }
  });

  it('a network failure also keeps the footer armed with the retry hint', async () => {
    seedCard();
    await renderPage(true);
    mockedApi.shareContact.mockRejectedValue(
      new NetworkError('/api/contact', new Error('offline'))
    );
    const slide = slideIn('footer');
    await (slide.querySelector('.thumb') as HTMLButtonElement).click();
    await tick();
    await tick();
    expect(slide.classList.contains('armed')).toBe(true);
    expect(document.querySelector('footer .share-hint')?.getAttribute('role')).toBe('status');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('exactly ONE POST /api/contact fires per completed gesture (no double-submit)', async () => {
    seedCard();
    await renderPage(true);
    mockedApi.shareContact.mockResolvedValue(contactFixture());
    const thumb = slideIn('footer').querySelector('.thumb') as HTMLButtonElement;
    await thumb.click();
    await tick();
    await thumb.click(); // the pending thumb is inert — no second fire
    await tick();
    expect(mockedApi.shareContact).toHaveBeenCalledTimes(1);
  });
});

describe('§4.39.A-5: cross-instance sync without a reload', () => {
  it('sharing from the FOOTER flips the SHEET slide to shared in the same view', async () => {
    seedCard();
    await renderPage(true); // the sheet auto-opens over the transcript
    mockedApi.shareContact.mockResolvedValue(contactFixture());
    await (slideIn('footer').querySelector('.thumb') as HTMLButtonElement).click();
    await waitFor(() => expect(mockedApi.shareContact).toHaveBeenCalledTimes(1));
    await tick();
    await tick();
    // the sheet's slide shares the ONE pair state — shared, no reload
    const sheetSlide = slideIn('sheet');
    expect(sheetSlide.classList.contains('shared')).toBe(true);
    expect(sheetSlide.getAttribute('aria-disabled')).toBe('true');
    expect(sheetSlide.textContent).toContain(ru['chat.contact_share.shared']);
    // the footer instance shows the gesture-made completion copy
    expect(slideIn('footer').textContent).toContain(ru['chat.contact_share.shared_done']);
  });

  it('sharing from the SHEET flips the FOOTER slide to shared in the same view', async () => {
    seedCard();
    await renderPage(true);
    mockedApi.shareContact.mockResolvedValue(contactFixture());
    await (slideIn('sheet').querySelector('.thumb') as HTMLButtonElement).click();
    await waitFor(() => expect(mockedApi.shareContact).toHaveBeenCalledTimes(1));
    await tick();
    await tick();
    const footerSlide = slideIn('footer');
    expect(footerSlide.classList.contains('shared')).toBe(true);
    expect(footerSlide.getAttribute('aria-disabled')).toBe('true');
    // no gesture made in the FOOTER → the already-shared label, no confetti
    expect(footerSlide.textContent).toContain(ru['chat.contact_share.shared']);
    expect(footerSlide.querySelector('.confetti')).toBeNull();
  });
});

describe('§4.39.A-6: the footer confetti gates on "gesture made here + shared"', () => {
  it('a re-mount after a footer share replays nothing (the hydrated mark is not a gesture)', async () => {
    seedCard();
    await renderPage(true);
    mockedApi.shareContact.mockResolvedValue(contactFixture());
    await (slideIn('footer').querySelector('.thumb') as HTMLButtonElement).click();
    await waitFor(() =>
      expect(slideIn('footer').querySelector('.confetti')).toBeTruthy()
    );
    cleanup();

    // re-mount the same chat: the mark hydrates → shared, no confetti
    render(Page, { props: {} });
    await waitFor(() => expect(mockedApi.listChatMessages).toHaveBeenCalled());
    // §55.10: the footer slide mounts once the (done) chat resolves
    await waitFor(() => expect(document.querySelector('footer .share .slide')).toBeTruthy());
    await tick();
    await tick();
    const slide = slideIn('footer');
    await waitFor(() => expect(slide.classList.contains('shared')).toBe(true));
    expect(slide.textContent).toContain(ru['chat.contact_share.shared']);
    expect(slide.textContent).not.toContain(ru['chat.contact_share.shared_done']);
    expect(slide.querySelector('.confetti')).toBeNull();
    expect(mockedApi.shareContact).toHaveBeenCalledTimes(1); // no re-post
  });
});

describe('§4.39.A footer geometry + NO-COMPOSER (§1c-4)', () => {
  it('the footer renders the sheet-variant slide on the message column slot; no Summarization button remains', async () => {
    seedCard();
    await renderPage(true); // §55.10: the footer slide lives on the done dialog
    const slide = document.querySelector('footer .share .slide');
    expect(slide).toBeTruthy();
    expect(slide?.classList.contains('variant-sheet')).toBe(true);
    expect(document.querySelector('footer .summary-open')).toBeNull();
    // no composer of any kind anywhere in the dialog
    const root = document.querySelector('.page');
    expect(root?.querySelector('input, textarea, [contenteditable="true"]')).toBeNull();
    expect(root?.querySelector('form')).toBeNull();
  });
});

describe('§4.42.D footer geometry: the slide slot IS the message column (parametrized, TZ §8.8 rule 6)', () => {
  // Source-level width contract (jsdom resolves no component CSS — the
  // chats-page/summary-sheet pattern): the transcript page's geometry
  // chain is read from its <style> — the .scroll --space-4 insets, the
  // .column 640px cap from 720px up (.column centered), the footer's
  // mirrored content box and the .share slot rule — then the RESOLVED
  // widths are compared at each parametrized viewport width.
  const PAGE_SOURCE = readFileSync(
    join(WEB_ROOT, 'src/routes/chats/[address]/+page.svelte'),
    'utf8'
  );
  const TOKENS_SOURCE = readFileSync(
    join(WEB_ROOT, 'src/lib/styles/tokens.css'),
    'utf8'
  );

  function tokenPx(name: string): number {
    const value = TOKENS_SOURCE.match(new RegExp(`--${name}:\\s*(\\d+)px`))?.[1];
    expect(value, `token --${name} in tokens.css`).toBeTruthy();
    return Number(value);
  }

  function firstBlock(re: RegExp): string {
    const found = PAGE_SOURCE.match(re);
    expect(found, `block matching ${re}`).toBeTruthy();
    return (found as RegExpMatchArray)[0];
  }

  // the reference: the transcript content box inside .scroll
  const insetToken = firstBlock(/\.scroll\s*\{[\s\S]*?\}/).match(
    /padding:\s*var\((--space-\d+)\)\s+var\(\1\)/
  )?.[1] as string;
  const inset = tokenPx(insetToken.replace(/^--/, ''));
  // the media band: the breakpoint + the .column cap (the 640px column)
  const media = PAGE_SOURCE.match(/@media \(min-width:\s*(\d+)px\)\s*\{[\s\S]*?\n {2}\}/)?.[0] as string;
  const breakpoint = Number(media.match(/min-width:\s*(\d+)px/)?.[1]);
  const columnCap = Number(media.match(/\.column\s*\{[^}]*max-width:\s*(\d+)px/)?.[1]);
  // the footer's mirrored content box (same inline inset; the media
  // max-width carries the column + the footer's own two insets)
  const footerBaseMax = Number(
    firstBlock(/\.footer\s*\{[\s\S]*?\}/).match(/max-width:\s*(\d+)px/)?.[1]
  );
  const footerMediaMax = (media.match(
    /\.footer\s*\{[^}]*max-width:\s*calc\((\d+)px \+ 2 \* var\((--space-\d+)\)\)/
  ) ?? []) as unknown as [string, string, string];
  const footerInsetToken = firstBlock(/\.footer\s*\{[\s\S]*?\}/).match(
    /padding:\s*var\(--space-\d+\)\s+var\((--space-\d+)\)/
  )?.[1] as string;
  // the slot rule: full-width, the 90% factor and its slot centering gone
  const shareBlock = firstBlock(/\.share\s*\{[^}]*\}/);

  /** The message column at viewport W: the .scroll insets (phone), the
   *  640px cap from the breakpoint up (.column centered). */
  function messageColumnWidth(vw: number): number {
    return vw < breakpoint ? vw - 2 * inset : Math.min(vw - 2 * inset, columnCap);
  }

  /** The footer slot at viewport W: min(W, the band's footer cap) − 2×inset
   *  (the .share rule is width: 100%, so the slot IS the content box). */
  function footerSlotWidth(vw: number): number {
    const max = vw < breakpoint ? footerBaseMax : columnCap + 2 * inset;
    return Math.min(vw, max) - 2 * inset;
  }

  it('the slot rule is the full footer content box — the 90% factor and its centering are REMOVED', () => {
    expect(shareBlock).toContain('width: 100%');
    expect(shareBlock).not.toMatch(/margin-inline/);
    expect(shareBlock).not.toMatch(/max-width/);
    expect(PAGE_SOURCE).not.toContain('* 0.9');
  });

  it('the footer mirrors the transcript content box: the same inline inset; the media content box = the .column cap + the two insets', () => {
    expect(footerInsetToken).toBe(insetToken);
    expect(footerMediaMax[1]).toBe(String(columnCap));
    expect(footerMediaMax[2]).toBe(insetToken);
  });

  it.each([320, 390, 640, 719, 720, 820, 1280])(
    '%spx: the footer slide slot = the message column width (left edge = their bubbles, right edge = mine)',
    (vw) => {
      expect(footerSlotWidth(vw)).toBe(messageColumnWidth(vw));
    }
  );
});
