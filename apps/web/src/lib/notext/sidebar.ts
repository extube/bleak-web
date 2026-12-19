/**
 * Sidebar (drawer) open/closed preference in the browser (DESIGN §14.2.2).
 *
 * One localStorage key: `notext.sidebar` = `"open"` | `"closed"` — the
 * collapsible left panel's last state, read once on harness-layout mount
 * and written on every toggle. DESKTOP ONLY: below 768px the value is
 * ignored (and never written) — the mobile drawer always starts closed
 * (DESIGN §14.2.3); the desktop/mobile decision lives in the layout
 * (`(min-width: 768px)`), this module is breakpoint-free storage custody.
 *
 * Default when the key is absent (or unreadable/corrupt): open.
 *
 * Discipline: this module is the only writer of the `notext.sidebar`
 * key (storage-inventory rule, TZ §I4 — the sweep test pins the writer
 * set; ARCHITECTURE §7's inventory gains the key with pass 2, §14.6).
 */
const SIDEBAR_KEY = 'notext.sidebar';

export type SidebarPref = 'open' | 'closed';

/** The stored preference, or `null` when absent/corrupt (→ layout
 * default: open on desktop, closed on mobile). */
export function readSidebarPref(): SidebarPref | null {
  try {
    const value = localStorage.getItem(SIDEBAR_KEY);
    if (value === 'open' || value === 'closed') return value;
    return null;
  } catch {
    return null;
  }
}

/** Writes the preference (`"open"` | `"closed"`); failures (private
 * mode, quota) are silent — the drawer state is ephemeral then. */
export function writeSidebarPref(pref: SidebarPref): void {
  try {
    localStorage.setItem(SIDEBAR_KEY, pref);
  } catch {
    // storage unavailable — the in-session state is still correct
  }
}
