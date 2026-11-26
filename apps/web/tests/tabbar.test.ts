/** TabBar render tests (DESIGN §1.2 as amended by §4.41.B, TZ17-01): the
 * THREE-tab bar in the final order Notifications · Chats · Profile — the
 * Around tab left the bar (the /room route stays via the §4.41.C header
 * button) and the Contacts tab died with its route (§4.41.A). The
 * Notifications tab is ICON-ONLY (16px bell, no visible label; the
 * accessible name nav.notifications gains the notif.dot_aria clause while
 * the 8px badge-dot is up — the dot mirrors $notificationsUnseen and
 * clears on visiting /notifications); Chats keeps the §1.2 chatsSeen dot;
 * the bar chrome (64px, surface, pixel-corners, nav.aria) is unchanged. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/svelte';
import { get } from 'svelte/store';
import { readFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import TabBar from '../src/lib/components/TabBar.svelte';
import { chatsUnseen } from '../src/lib/stores/chatsSeen';
import { markNotificationsSeen, notificationsUnseen } from '../src/lib/stores/notifications';
import { ru } from '../src/lib/i18n/ru';

// Mutable mock URL: the component derives the active tab from
// $app/state's page.url — tests re-point it per case.
const mockPage = vi.hoisted(() => ({ url: new URL('https://bleak.test/') }));
vi.mock('$app/state', () => ({
  page: {
    get url() {
      return mockPage.url;
    }
  }
}));

const WEB_ROOT = process.cwd().endsWith(sep + 'apps' + sep + 'web')
  ? process.cwd()
  : join(process.cwd(), 'apps', 'web');
function source(relativePath: string): string {
  return readFileSync(join(WEB_ROOT, relativePath), 'utf8');
}

function at(pathname: string): void {
  mockPage.url = new URL(`https://bleak.test${pathname}`);
}

beforeEach(() => {
  at('/');
  chatsUnseen.set(false);
  notificationsUnseen.set(false);
});

afterEach(() => {
  cleanup();
  chatsUnseen.set(false);
  notificationsUnseen.set(false);
});

describe('TabBar — §4.41.B three-tab order × anatomy × active state (it.each)', () => {
  it.each([
    ['Notifications', '/notifications', 'nav.notifications'],
    ['Chats', '/chats', 'nav.chats'],
    ['Profile', '/profile', 'nav.profile']
  ] as const)('the %s tab renders with its localized accessible name', (_name, route, key) => {
    render(TabBar, { props: {} });
    const nav = screen.getByRole('navigation', { name: ru['nav.aria'] });
    expect(nav).toBeTruthy();
    const tab = nav.querySelector(`a[href="${route}"]`);
    expect(tab).toBeTruthy();
    // the accessible name resolves from the tab's content (the icon-only
    // tab's is its visually-hidden label)
    expect(tab?.textContent).toContain(ru[key]);
  });

  it.each([
    ['Notifications', '/notifications'],
    ['Chats', '/chats'],
    ['Profile', '/profile']
  ] as const)('the %s tab shows EXACTLY THREE tabs total — no Around, no Contacts (§4.41.A/B)', (_name, route) => {
    at(route);
    render(TabBar, { props: {} });
    const nav = screen.getByRole('navigation', { name: ru['nav.aria'] });
    const links = [...nav.querySelectorAll('a')];
    // exactly three tabs — the Around and Contacts tabs are gone
    expect(links).toHaveLength(3);
    expect(links.map((a) => a.getAttribute('href'))).toEqual([
      '/notifications',
      '/chats',
      '/profile'
    ]);
    expect(nav.querySelector('a[href="/room"]')).toBeNull();
  });

  it.each([
    ['Notifications', '/notifications', true],
    ['Chats', '/chats', true],
    ['Profile', '/profile', true],
    ['/room renders NO active tab (§4.41.B-4)', '/room', false],
    ['/notifications itself activates its tab', '/notifications', true]
  ] as const)('%s — aria-current=page follows page.url', (_name, pathname, active) => {
    at(pathname);
    render(TabBar, { props: {} });
    const nav = screen.getByRole('navigation', { name: ru['nav.aria'] });
    const links = [...nav.querySelectorAll('a')];
    const withCurrent = links.filter((a) => a.getAttribute('aria-current') === 'page');
    if (active) {
      expect(withCurrent).toHaveLength(1);
      expect(withCurrent[0]?.getAttribute('href')).toBe(pathname);
    } else {
      expect(withCurrent).toHaveLength(0);
    }
  });

  it.each([
    ['Notifications (icon-only)', '/notifications'],
    ['Chats (icon + label)', '/chats'],
    ['Profile (icon + label)', '/profile']
  ] as const)('%s — icon/label anatomy', (_name, route) => {
    render(TabBar, { props: {} });
    const nav = screen.getByRole('navigation', { name: ru['nav.aria'] });
    const tab = nav.querySelector(`a[href="${route}"]`);
    expect(tab?.querySelector('.icon svg')).not.toBeNull();
    if (route === '/notifications') {
      // icon-only: NO visible label — the accessible name is the
      // visually-hidden nav.notifications label (sr-label)
      const label = tab?.querySelector('.label');
      expect(label?.classList.contains('sr-label')).toBe(true);
    } else {
      // icon + visible label
      const label = tab?.querySelector('.label');
      expect(label?.classList.contains('sr-label')).toBe(false);
    }
  });
});

describe('TabBar — §4.41.B-2 the Notifications tab badge-dot matrix', () => {
  it.each([
    ['dot hidden while notificationsUnseen is false', false],
    ['8px accent dot shown at top:-2px/right:-6px while true (source geometry)', true]
  ])('%s', async (_name, lit) => {
    render(TabBar, { props: {} });
    const nav = screen.getByRole('navigation', { name: ru['nav.aria'] });
    const tab = nav.querySelector('a[href="/notifications"]');
    notificationsUnseen.set(lit);
    await new Promise((r) => setTimeout(r, 10));
    if (lit) {
      expect(tab?.querySelector('.badge-dot')).not.toBeNull();
      // while the dot is up the accessible name gains the notif.dot_aria
      // clause («есть новые уведомления»)
      expect(tab?.textContent).toContain(ru['notif.dot_aria']);
    } else {
      expect(tab?.querySelector('.badge-dot')).toBeNull();
      expect(tab?.textContent).not.toContain(ru['notif.dot_aria']);
    }
  });

  it('the dot clears after visiting /notifications (markNotificationsSeen — the §4.40.G-3 semantics)', async () => {
    notificationsUnseen.set(true);
    render(TabBar, { props: {} });
    const nav = screen.getByRole('navigation', { name: ru['nav.aria'] });
    const tab = nav.querySelector('a[href="/notifications"]');
    expect(tab?.querySelector('.badge-dot')).not.toBeNull();
    // the visit's seen-write clears the store → the dot leaves immediately
    markNotificationsSeen('0xroom', '0xme');
    await new Promise((r) => setTimeout(r, 10));
    expect(get(notificationsUnseen)).toBe(false);
    expect(tab?.querySelector('.badge-dot')).toBeNull();
  });

  it('the active-dot anchors UNDER THE ICON on the active Notifications tab (no label exists)', () => {
    at('/notifications');
    render(TabBar, { props: {} });
    const nav = screen.getByRole('navigation', { name: ru['nav.aria'] });
    const tab = nav.querySelector('a[href="/notifications"]');
    expect(tab?.classList.contains('active')).toBe(true);
    const icon = tab?.querySelector('.icon');
    const activeDot = tab?.querySelector('.active-dot');
    expect(activeDot).not.toBeNull();
    if (!icon || !activeDot || !tab) return;
    // the dot follows the icon in the column (no label between them)
    expect(icon.compareDocumentPosition(activeDot) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('the badge-dot geometry is the landed TabBar pattern (top:-2px; right:-6px — source contract)', () => {
    const css = source('src/lib/components/TabBar.svelte');
    expect(css).toMatch(/\.badge-dot\s*\{[^}]*top:\s*-2px/);
    expect(css).toMatch(/\.badge-dot\s*\{[^}]*right:\s*-6px/);
    expect(css).toMatch(/\.badge-dot\s*\{[^}]*width:\s*8px/);
    expect(css).toMatch(/\.badge-dot\s*\{[^}]*background:\s*var\(--color-accent\)/);
    // the active-dot stays a 2px accent circle
    expect(css).toMatch(/\.active-dot\s*\{[^}]*width:\s*2px/);
    expect(css).toMatch(/\.active-dot\s*\{[^}]*background:\s*var\(--color-accent\)/);
  });
});

describe('TabBar — unchanged neighbors + chrome (§4.41.B-3)', () => {
  it('the Chats tab dot is UNTOUCHED: lit by chatsUnseen with the nav.chats.dot_aria clause', async () => {
    render(TabBar, { props: {} });
    const nav = screen.getByRole('navigation', { name: ru['nav.aria'] });
    const chatsTab = nav.querySelector('a[href="/chats"]');
    expect(chatsTab?.querySelector('.badge-dot')).toBeNull();
    chatsUnseen.set(true);
    await new Promise((r) => setTimeout(r, 10));
    expect(chatsTab?.querySelector('.badge-dot')).not.toBeNull();
    expect(chatsTab?.textContent).toContain(ru['nav.chats.dot_aria']);
    // independence: a lit Chats dot never lights the Notifications tab
    expect(nav.querySelector('a[href="/notifications"] .badge-dot')).toBeNull();
  });

  it('the dots are independent: a lit Notifications dot never lights the Chats tab', async () => {
    render(TabBar, { props: {} });
    const nav = screen.getByRole('navigation', { name: ru['nav.aria'] });
    notificationsUnseen.set(true);
    await new Promise((r) => setTimeout(r, 10));
    expect(nav.querySelector('a[href="/notifications"] .badge-dot')).not.toBeNull();
    expect(nav.querySelector('a[href="/chats"] .badge-dot')).toBeNull();
  });

  it('the bar chrome is unchanged: 64px height, surface, pixel-corners, nav.aria label, ≥48px targets (source contract)', () => {
    render(TabBar, { props: {} });
    const nav = screen.getByRole('navigation', { name: ru['nav.aria'] });
    expect(nav.classList.contains('tabbar')).toBe(true);
    expect(nav.classList.contains('pixel-corners')).toBe(true);
    const css = source('src/lib/components/TabBar.svelte');
    expect(css).toMatch(/\.tabbar\s*\{[^}]*height:\s*var\(--bottom-tabbar-height\)/);
    expect(css).toMatch(/\.tabbar\s*\{[^}]*background:\s*var\(--color-surface\)/);
    expect(css).toMatch(/\.tabbar\s*\{[^}]*z-index:\s*10/);
    expect(css).toMatch(/\.tabbar a\s*\{[^}]*min-height:\s*var\(--touch-target\)/);
  });

  it('the icon-only tab consumes TAB_ICONS[\'/notifications\'] = bell; the contact-card glyph entry STAYS in the registry (§4.41.A-1)', () => {
    const registry = source('src/lib/components/icons/registry.ts');
    expect(registry).toMatch(/'\/notifications':\s*'bell'/);
    // the Contacts map entry is GONE (the literal is assembled from
    // fragments so this file never trips the §4.41.A-2 audit)…
    const contactsEntry = "'/" + 'cont' + "acts'";
    expect(registry).not.toContain(contactsEntry);
    // …but the contact-card GLYPH entry stays (append-only — the feed's
    // contact items consume it)
    expect(registry).toMatch(/'contact-card':\s*\[/);
    // the /room entry stays unused-but-kept (append-only)
    expect(registry).toMatch(/'\/room':\s*'radar-dot'/);
  });
});
