/** TabBar render tests (TZ-02 as amended by §4.39.H): pixel glyphs, aria,
 * badge dots — §4.39.H (TZ15-04, Concept §55.8): the CONTACTS tab carries
 * NO badge variant anymore (the unseen-contacts dot, §4.14.2, is REMOVED —
 * no dot in any state, the tab and its icon remain); the Chats tab's dot
 * still appears and clears per §1.2 (`bleak.chatsSeen`). */
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/svelte';
import TabBar from '../src/lib/components/TabBar.svelte';
import { chatsUnseen } from '../src/lib/stores/chatsSeen';
import { ru } from '../src/lib/i18n/ru';

afterEach(() => {
  cleanup();
  chatsUnseen.set(false);
});

describe('TabBar', () => {
  it('renders the FOUR tabs with the localized aria-label (§4.40.E: /people died with its route)', () => {
    render(TabBar, { props: {} });
    const nav = screen.getByRole('navigation', { name: ru['nav.aria'] });
    expect(nav).toBeTruthy();
    for (const key of ['nav.room', 'nav.contacts', 'nav.chats', 'nav.profile'] as const) {
      expect(screen.getByText(ru[key])).toBeTruthy();
    }
    // exactly four tabs — Around, Contacts, Chats, Profile (§1.2 minus row 2)
    expect(screen.getAllByRole('link')).toHaveLength(4);
    expect(screen.queryByText(ru['nav.people'])).toBeNull();
  });

  it('marks the active tab with aria-current', () => {
    // page.url defaults to "/" in tests → no tab is active
    render(TabBar, { props: {} });
    const links = screen.getAllByRole('link');
    for (const link of links) expect(link.getAttribute('aria-current')).toBeNull();
  });

  it('shows the badge dot on Chats only when a chat is newer than seen (§1.2 — UNTOUCHED by §4.39.H)', async () => {
    render(TabBar, { props: {} });
    const nav = screen.getByRole('navigation', { name: ru['nav.aria'] });
    const chatsTab = nav.querySelector('a[href="/chats"]');
    expect(chatsTab).toBeTruthy();
    expect(chatsTab?.querySelector('.badge-dot')).toBeNull();
    chatsUnseen.set(true);
    // store update → the reactive badge appears
    await new Promise((resolveTick) => setTimeout(resolveTick, 10));
    expect(chatsTab?.querySelector('.badge-dot')).not.toBeNull();
    // a lit Chats dot carries the unseen clause in the accessible name
    expect(chatsTab?.textContent).toContain(ru['nav.chats.dot_aria']);
  });

  it.each([
    ['badge off', false],
    ['badge lit', true]
  ])('§4.39.H: the Contacts tab renders NO badge dot in any state (%s)', async (_name, chatsLit) => {
    render(TabBar, { props: {} });
    const nav = screen.getByRole('navigation', { name: ru['nav.aria'] });
    const contactsTab = nav.querySelector('a[href="/contacts"]');
    expect(contactsTab).toBeTruthy();
    // the tab itself stays: same glyph, same route (the icon entry is intact)
    expect(contactsTab?.querySelector('svg')).not.toBeNull();
    // the dot variant is REMOVED — in every state, even a lit Chats dot
    chatsUnseen.set(chatsLit);
    await new Promise((resolveTick) => setTimeout(resolveTick, 10));
    expect(contactsTab?.querySelector('.badge-dot')).toBeNull();
    // no unseen clause in the accessible name either
    expect(contactsTab?.textContent).not.toContain(ru['nav.contacts.dot_aria']);
  });

  it('the dots are independent: a Chats dot never lights the Contacts tab (§4.39.H)', async () => {
    render(TabBar, { props: {} });
    const nav = screen.getByRole('navigation', { name: ru['nav.aria'] });
    chatsUnseen.set(true);
    await new Promise((resolveTick) => setTimeout(resolveTick, 10));
    expect(nav.querySelector('a[href="/chats"] .badge-dot')).not.toBeNull();
    expect(nav.querySelector('a[href="/contacts"] .badge-dot')).toBeNull();
  });

  it('resolves tab hrefs to literal routes in §1.2 order minus row 2 (four tabs: Around, Contacts, Chats, Profile — §4.40.E)', () => {
    render(TabBar, { props: {} });
    const hrefs = screen.getAllByRole('link').map((a) => a.getAttribute('href'));
    expect(hrefs).toEqual(['/room', '/contacts', '/chats', '/profile']);
  });
});
