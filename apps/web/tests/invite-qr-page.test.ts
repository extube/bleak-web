/**
 * /invite/[code]/qr page tests (TZ16-02, DESIGN §4.40.B AC B1–B6): the
 * client-side QR of the invite deep link (ZERO network — B1), the
 * tappable 6-digit code button (copies the digits, polite «Скопировано» —
 * B2), the square copy-link icon-button (clipboard gets the link, the
 * copy_link accessible name — B3), the LINK-NEVER-RENDERED DOM scan (B4
 * hard AC), the identity-free chrome + back rule (B5) and the
 * invalid-param render (no crash, no fetch — B6). Parametrized with
 * it.each per the TZ testing points. The host tree's invite-qr.test.ts is
 * untouched (the shared renderer has its own suite).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';

const { mockPage } = vi.hoisted(() => ({
  mockPage: {
    params: {} as Record<string, string | undefined>,
    url: new URL('http://localhost/invite/123456/qr')
  }
}));
vi.mock('$app/state', () => ({ page: mockPage }));

vi.mock('$app/navigation', () => ({ goto: vi.fn() }));
vi.mock('$app/paths', () => ({
  resolve: (route: string, params?: Record<string, string>) => {
    let out = route;
    if (params) {
      for (const [key, value] of Object.entries(params)) {
        out = out.replace(`[${key}]`, value);
      }
    }
    return out;
  }
}));

import { goto } from '$app/navigation';
import Page from '../src/routes/invite/[code]/qr/+page.svelte';
import { inviteQrPayload, svgQr } from '../src/lib/qr/svgQr';
import { setLocale } from '../src/lib/i18n/locale';
import { en } from '../src/lib/i18n/en';
import { ru } from '../src/lib/i18n/ru';

const mockedGoto = vi.mocked(goto);

const CODE = '123456';
const PAYLOAD = () => inviteQrPayload(CODE);

let clipboardWrite: ReturnType<typeof vi.fn>;

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  mockPage.params = { code: CODE };
  // Zero-network contract: any fetch during render FAILS the test — the
  // page renders from the param alone (B1/B6, §4.40.B ruling).
  vi.stubGlobal(
    'fetch',
    vi.fn(() => {
      throw new Error('the invite QR page must not issue network requests');
    })
  );
  // Clipboard stub (happy-dom may or may not expose one).
  clipboardWrite = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: clipboardWrite },
    configurable: true
  });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  localStorage.clear();
  setLocale('ru');
  Reflect.deleteProperty(navigator, 'clipboard');
});

async function renderPage(): Promise<void> {
  render(Page, { props: {} });
  await tick();
  await tick();
}

describe('§4.40.B — the QR (B1)', () => {
  it('renders the client-side 280px pixel-cornered QR of {INVITE_URL_BASE}?code={code} with ZERO network requests', async () => {
    await renderPage();
    const frame = document.querySelector('.frame') as HTMLElement;
    expect(frame).toBeTruthy();
    expect(frame.style.width).toBe('280px');
    expect(frame.style.height).toBe('280px');
    expect(frame.className).toContain('pixel-corners');
    // The EXACT shared-renderer SVG of the invite deep link — the payload
    // is {INVITE_URL_BASE}?code={code} (svgQr is deterministic).
    const dom = (frame.innerHTML ?? '').trim().replace(/><\/(rect|path)>/g, '/>');
    expect(dom).toBe(svgQr(PAYLOAD()));
    // The code aria-label rides the frame.
    expect(frame.getAttribute('aria-label')).toBe(ru['invite.qr.aria'].replace('{code}', CODE));
    // No network access happened — the fetch stub would have thrown.
    expect(vi.mocked(fetch).mock.calls.length).toBe(0);
  });
});

describe('§4.40.B — the tappable code (B2)', () => {
  it.each([
    ['RU', 'ru' as const],
    ['EN', 'en' as const]
  ])('%s: tapping the 6-digit code copies the digits and shows the polite «Скопировано» line', async (_name, loc) => {
    setLocale(loc);
    await renderPage();
    const codeBtn = screen.getByRole('button', {
      name: loc === 'ru' ? `Скопировать код ${CODE}` : `Copy code ${CODE}`
    });
    await codeBtn.click();
    await vi.waitFor(() => expect(clipboardWrite).toHaveBeenCalledWith(CODE));
    const note = await screen.findByText(loc === 'ru' ? ru['common.copied'] : en['common.copied']);
    expect(note.getAttribute('aria-live')).toBe('polite');
    // The failure line is NOT up.
    expect(screen.queryByText(ru['invite.qr.copy_failed'])).toBeNull();
  });

  it('the trailing copy glyph is decorative (aria-hidden)', async () => {
    await renderPage();
    const codeBtn = screen.getByRole('button', { name: ru['invite.qr.copy_code'].replace('{code}', CODE) });
    const glyphs = codeBtn.querySelectorAll('svg[aria-hidden="true"]');
    expect(glyphs.length).toBe(1);
  });

  it('clipboard rejection (and a failing fallback) shows the polite copy-failed line', async () => {
    clipboardWrite.mockRejectedValue(new Error('denied'));
    // The execCommand fallback fails too (unsupported).
    Object.defineProperty(document, 'execCommand', {
      value: () => {
        throw new Error('unsupported');
      },
      configurable: true
    });
    await renderPage();
    await screen
      .getByRole('button', { name: ru['invite.qr.copy_code'].replace('{code}', CODE) })
      .click();
    const note = await screen.findByText(ru['invite.qr.copy_failed']);
    expect(note.getAttribute('aria-live')).toBe('polite');
    expect(screen.queryByText(ru['common.copied'])).toBeNull();
  });
});

describe('§4.40.B — the square copy-link button (B3)', () => {
  it('copies the invite deep link; its accessible name is the copy_link label; NO native Share', async () => {
    await renderPage();
    const btn = screen.getByRole('button', { name: ru['invite.qr.copy_link'] });
    expect(btn.getAttribute('title')).toBe(ru['invite.qr.copy_link']);
    // 56×56 square icon-button (one glyph inside, decorative).
    expect(btn.className).toContain('pixel-corners');
    expect(btn.querySelectorAll('svg')).toHaveLength(1);
    await btn.click();
    await vi.waitFor(() => expect(clipboardWrite).toHaveBeenCalledWith(PAYLOAD()));
    // NO native Share anywhere on this page (§4.40.B ruling).
    expect(document.querySelectorAll('button')).toHaveLength(3); // code, copy-link, back
  });
});

describe('§4.40.B — the link is NEVER rendered (B4, hard AC)', () => {
  it('no text node, no title, no aria-label anywhere carries the link URL', async () => {
    await renderPage();
    // Tap both controls first (the confirmation lines render — still no URL).
    await screen.getByRole('button', { name: ru['invite.qr.copy_code'].replace('{code}', CODE) }).click();
    await screen.getByRole('button', { name: ru['invite.qr.copy_link'] }).click();
    await vi.waitFor(() => expect(clipboardWrite).toHaveBeenCalledTimes(2));
    const root = document.body;
    expect(root.textContent).not.toContain(PAYLOAD());
    expect(root.textContent).not.toContain('code=');
    for (const el of Array.from(root.querySelectorAll('[title]'))) {
      expect(el.getAttribute('title')).not.toContain(PAYLOAD());
    }
    for (const el of Array.from(root.querySelectorAll('[aria-label]'))) {
      expect(el.getAttribute('aria-label')).not.toContain(PAYLOAD());
    }
    expect(vi.mocked(fetch).mock.calls.length).toBe(0);
  });
});

describe('§4.40.B — chrome + back (B5)', () => {
  it('renders with NO identity present (public page — nothing redirects, nothing fetched)', async () => {
    expect(localStorage.getItem('bleak.identity')).toBeNull();
    await renderPage();
    expect(screen.getByRole('heading', { name: ru['invite.qr.title'] })).toBeTruthy();
    expect(mockedGoto).not.toHaveBeenCalled();
    expect(vi.mocked(fetch).mock.calls.length).toBe(0);
  });

  it.each([
    ['meaningful history → history.back()', 3, 'back'],
    ['empty history → the /invite/[code] fallback', 1, 'fallback']
  ])('%s', async (_name, historyLength, mode) => {
    Object.defineProperty(globalThis, 'history', {
      value: { length: historyLength, back: vi.fn() },
      configurable: true
    });
    await renderPage();
    await screen.getByRole('button', { name: ru['common.back'] }).click();
    if (mode === 'back') {
      expect(globalThis.history.back).toHaveBeenCalled();
      expect(mockedGoto).not.toHaveBeenCalled();
    } else {
      expect(globalThis.history.back).not.toHaveBeenCalled();
      expect(mockedGoto).toHaveBeenCalledWith('/invite/123456');
    }
  });
});

describe('§4.40.B — invalid param (B6)', () => {
  it.each([
    ['too short', '123'],
    ['too long', '1234567'],
    ['not digits', 'abcdef'],
    ['url-hostile', '12/4+6'],
    ['empty', '']
  ])('%s param still renders the page verbatim — no crash, no fetch', async (_name, bad) => {
    mockPage.params = { code: bad };
    await renderPage();
    expect(screen.getByRole('heading', { name: ru['invite.qr.title'] })).toBeTruthy();
    // The digits render verbatim inside the code control.
    const codeBtn = screen.getByRole('button', {
      name: ru['invite.qr.copy_code'].replace('{code}', bad).trim()
    });
    expect(codeBtn.textContent).toContain(bad);
    // The QR still renders (client-side, from the param alone).
    expect(document.querySelector('.frame svg')).toBeTruthy();
    expect(vi.mocked(fetch).mock.calls.length).toBe(0);
  });
});
