/** lib/stores/toastPrefs.ts tests (DESIGN §4.40.H, TZ16-05, amended
 * §4.42.A): the device-level pop-up prefs (bleak.toastPrefs — the locale
 * precedent, NOT per-persona; default all-on; corrupt storage → defaults;
 * legacy stored dialog/finished entries read harmlessly), the SYNCHRONOUS
 * spawn-time gate (a disabled type never spawns — H6; disable-all
 * suppresses every type — H7), the newest-on-top stack capped at 3 with the
 * oldest collapse (H2), the per-pop-up/all dismissal surfaces (H3/H4), NO
 * auto-dismiss (§4.40.Z-2) and the read-only detection bridge (§4.40.G item
 * pairs → pop-ups; §4.42.A — handshake + contact only, dialog/finished
 * never spawn). Nothing here touches the network — the bridge is fed
 * snapshots, the notifications store's detection/seen semantics stay
 * untouched (§11.4.5). */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { get } from 'svelte/store';
import type { Contact, Handshake } from '@bleak/api-client';
import {
  DEFAULT_TOAST_PREFS,
  dismissAllToasts,
  dismissToast,
  evaluateToastEvents,
  readToastPrefs,
  resetToasts,
  setToastAll,
  setToastType,
  spawnToast,
  toastAllowed,
  toastPrefs,
  TOAST_EXIT_MS,
  TOAST_PREFS_KEY,
  TOAST_TYPES,
  TOAST_VISIBLE_CAP,
  toasts
} from '../src/lib/stores/toastPrefs';
import { markNotificationsSeen } from '../src/lib/stores/notifications';

const ROOM = '0xroom';
const ME = '0xme';
const NOW = Date.parse('2026-11-25T12:00:00Z');

function minutesAgo(minutes: number): string {
  return new Date(NOW - minutes * 60_000).toISOString();
}

function handshake(from: string, to: string, ageMinutes: number): Handshake {
  return {
    tx_id: `${from}-${to}`,
    from_address: from,
    to_address: to,
    room: ROOM,
    status: 1,
    value: 1,
    created_at: minutesAgo(ageMinutes)
  };
}

function contact(from: string, ageMinutes: number, content = 'telegram: @x'): Contact {
  return { content, created_at: minutesAgo(ageMinutes), from, to: ME };
}

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
  resetToasts();
  toastPrefs.set({ all: true, types: { ...DEFAULT_TOAST_PREFS.types } });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('toastPrefs — device-level storage (§4.40.H-8, H8; §4.42.A two-type surface)', () => {
  it('§4.42.A: TOAST_TYPES carries handshake + contact ONLY', () => {
    expect(TOAST_TYPES).toEqual(['handshake', 'contact']);
  });

  it('defaults to the all-on shape with empty storage', () => {
    expect(readToastPrefs()).toEqual({
      all: true,
      types: { handshake: true, contact: true }
    });
    for (const type of TOAST_TYPES) expect(toastAllowed(type)).toBe(true);
  });

  it('persists the two-type JSON shape and survives a reload (a fresh synchronous read)', () => {
    setToastType('contact', false);
    setToastAll(true);
    expect(JSON.parse(localStorage.getItem(TOAST_PREFS_KEY) ?? '{}')).toEqual({
      all: true,
      types: { handshake: true, contact: false }
    });
    // "Reload" = a fresh read from bleak.toastPrefs (spawn-time reads do this).
    expect(readToastPrefs()).toEqual({
      all: true,
      types: { handshake: true, contact: false }
    });
  });

  it('the stored payload carries no persona dimension — device-level, not per-persona', () => {
    setToastType('contact', false);
    const stored = JSON.parse(localStorage.getItem(TOAST_PREFS_KEY) ?? '{}') as Record<
      string,
      unknown
    >;
    expect(Object.keys(stored).sort()).toEqual(['all', 'types']);
    expect(Object.keys(stored.types as Record<string, unknown>).sort()).toEqual([
      'contact',
      'handshake'
    ]);
  });

  it.each(['not-json', 'null', '[1,2,3]', '42', '{"all":"yes","types":"no"}'])(
    'corrupt storage %j resets to the all-on defaults',
    (raw) => {
      localStorage.setItem(TOAST_PREFS_KEY, raw);
      expect(readToastPrefs()).toEqual(DEFAULT_TOAST_PREFS);
      for (const type of TOAST_TYPES) expect(toastAllowed(type)).toBe(true);
    }
  );

  it('partially-valid prefs keep their booleans; missing entries fall back to on', () => {
    localStorage.setItem(TOAST_PREFS_KEY, '{"all":false,"types":{"contact":false}}');
    expect(readToastPrefs()).toEqual({
      all: false,
      types: { handshake: true, contact: false }
    });
  });

  it('legacy stored dialog/finished entries read harmlessly and migrate on the next write (§4.42.A)', () => {
    // the pre-§4.42.A four-type payload: the retired entries are ignored,
    // the surviving booleans keep their stored values
    localStorage.setItem(
      TOAST_PREFS_KEY,
      '{"all":true,"types":{"handshake":false,"contact":true,"dialog":false,"finished":true}}'
    );
    expect(readToastPrefs()).toEqual({
      all: true,
      types: { handshake: false, contact: true }
    });
    // the next write persists the two-type shape (migration)
    setToastType('handshake', true);
    expect(JSON.parse(localStorage.getItem(TOAST_PREFS_KEY) ?? '{}')).toEqual({
      all: true,
      types: { handshake: true, contact: true }
    });
  });
});

describe('spawn-time prefs reads (H6/H7)', () => {
  it('a disabled type never spawns a pop-up while the other types still do (H6)', () => {
    setToastType('contact', false);
    expect(spawnToast('contact', 'Контакт от 0xa', 'telegram: @x')).toBe(false);
    expect(get(toasts)).toEqual([]);
    expect(spawnToast('handshake', 'Алиса', 'Добавил вас')).toBe(true);
    expect(get(toasts)).toHaveLength(1);
  });

  it.each(TOAST_TYPES)(
    'the disable-all gate suppresses every pop-up regardless of the type toggles (H7) — %s',
    (type) => {
      setToastType(type, true); // every type toggle ON…
      setToastAll(false); // …but the master gate OFF
      expect(spawnToast(type, 'Заголовок', 'Описание')).toBe(false);
      expect(get(toasts)).toEqual([]);
    }
  );

  it('the gate is read AT SPAWN TIME — a storage edit between spawns is honored', () => {
    expect(spawnToast('contact', 'Контакт от 0xa', 'telegram: @x')).toBe(true);
    // Direct storage write: spawnToast must see it (a stale subscription would not).
    localStorage.setItem(TOAST_PREFS_KEY, '{"all":false,"types":{"contact":true}}');
    expect(spawnToast('contact', 'Контакт от 0xb', 'telegram: @y')).toBe(false);
    localStorage.setItem(TOAST_PREFS_KEY, '{"all":true,"types":{"handshake":false}}');
    expect(spawnToast('handshake', 'Алиса', 'Добавил вас')).toBe(false);
    expect(spawnToast('contact', 'Контакт от 0xb', 'telegram: @y')).toBe(true);
  });

  it('an event consumed while its type is gated off never re-toasts after re-enable', () => {
    setToastType('handshake', false);
    expect(evaluateToastEventsFrom([handshake('0xalice', ME, 1)])).toBe(0);
    setToastType('handshake', true);
    // The detection moment passed — no retroactive queue (§4.40.H ruling).
    expect(evaluateToastEventsFrom([handshake('0xalice', ME, 1)])).toBe(0);
    expect(get(toasts)).toEqual([]);
  });
});

/** Bridge helper: handshakes only, no name resolution. */
function evaluateToastEventsFrom(handshakes: readonly Handshake[]): number {
  const before = get(toasts).length;
  evaluateToastEvents({ room: ROOM, user: ME, handshakes });
  return get(toasts).length - before;
}

describe('the spawn stack (H2/H3/H4, §4.40.Z-2)', () => {
  it('spawns insert newest-on-top and cap at 3 — a 4th collapses the oldest out', () => {
    for (const title of ['первый', 'второй', 'третий', 'четвёртый']) {
      expect(spawnToast('handshake', title, 'Добавил вас')).toBe(true);
    }
    const stack = get(toasts);
    expect(stack.map((t) => t.title)).toEqual(['четвёртый', 'третий', 'второй', 'первый']);
    const live = stack.filter((t) => !t.leaving);
    expect(live).toHaveLength(TOAST_VISIBLE_CAP);
    expect(live.map((t) => t.title)).toEqual(['четвёртый', 'третий', 'второй']);
    expect(stack[3]?.leaving).toBe(true); // the OLDEST collapses out
    vi.advanceTimersByTime(TOAST_EXIT_MS);
    expect(get(toasts).map((t) => t.title)).toEqual(['четвёртый', 'третий', 'второй']);
  });

  it('dismissToast removes only its own pop-up (H3)', () => {
    spawnToast('handshake', 'первый', 'Добавил вас');
    spawnToast('handshake', 'второй', 'Добавил вас');
    const stack = get(toasts);
    const own = stack.find((t) => t.title === 'первый');
    if (!own) throw new Error('toast missing');
    dismissToast(own.id);
    expect(get(toasts).find((t) => t.id === own.id)?.leaving).toBe(true);
    vi.advanceTimersByTime(TOAST_EXIT_MS);
    expect(get(toasts).map((t) => t.title)).toEqual(['второй']);
  });

  it('dismissAll marks every pop-up with the slide-up-out (H4)', () => {
    spawnToast('handshake', 'Алиса', 'Добавил вас');
    spawnToast('contact', 'Контакт от 0xa', 'telegram: @x');
    dismissAllToasts();
    expect(get(toasts).every((t) => t.leaving)).toBe(true);
    vi.advanceTimersByTime(TOAST_EXIT_MS);
    expect(get(toasts)).toEqual([]);
  });

  it('pop-ups persist — NO auto-dismiss (§4.40.Z-2)', () => {
    spawnToast('handshake', 'Алиса', 'Добавил вас');
    vi.advanceTimersByTime(60_000);
    expect(get(toasts)).toHaveLength(1);
    expect(get(toasts)[0]?.leaving).toBe(false);
  });
});

describe('evaluateToastEvents — the read-only detection bridge (§4.40.H-1; §4.42.A)', () => {
  it('a newer incoming handshake spawns the §4.40.G pair (title = sender, description = hs.added_you)', () => {
    markNotificationsSeen(ROOM, ME, NOW - 10 * 60_000);
    evaluateToastEvents({
      room: ROOM,
      user: ME,
      handshakes: [handshake('0xalice', ME, 5)],
      nameOf: (address) => (address === '0xalice' ? 'Алиса' : address)
    });
    const stack = get(toasts);
    expect(stack).toHaveLength(1);
    expect(stack[0]).toMatchObject({
      type: 'handshake',
      glyph: 'contact-share',
      title: 'Алиса',
      description: 'Добавил вас',
      leaving: false
    });
  });

  it('outgoing handshakes spawn nothing (no items — §4.40.G)', () => {
    markNotificationsSeen(ROOM, ME, NOW - 10 * 60_000);
    expect(evaluateToastEventsFrom([handshake(ME, '0xalice', 5)])).toBe(0);
  });

  it('items at/before the seen marker spawn nothing', () => {
    markNotificationsSeen(ROOM, ME, NOW);
    expect(evaluateToastEventsFrom([handshake('0xalice', ME, 5)])).toBe(0);
    expect(get(toasts)).toEqual([]);
  });

  it('ticks re-feed the same snapshots — one pop-up per event (the dedupe keys)', () => {
    markNotificationsSeen(ROOM, ME, NOW - 10 * 60_000);
    const snapshots = [handshake('0xalice', ME, 5)];
    expect(evaluateToastEventsFrom(snapshots)).toBe(1);
    expect(evaluateToastEventsFrom(snapshots)).toBe(0);
    expect(get(toasts)).toHaveLength(1);
  });

  it('a newer contact event spawns the contact pair with the truncated content', () => {
    markNotificationsSeen(ROOM, ME, NOW - 10 * 60_000);
    evaluateToastEvents({
      room: ROOM,
      user: ME,
      contacts: [contact('0xa', 5, 'т'.repeat(70))]
    });
    const stack = get(toasts);
    expect(stack).toHaveLength(1);
    expect(stack[0]).toMatchObject({
      type: 'contact',
      glyph: 'contact-card',
      title: 'Контакт от 0xa',
      description: `${'т'.repeat(60)}…`
    });
  });

  it('§4.42.A: dialog/finished pop-ups NEVER spawn — the bridge emits handshake + contact types only', () => {
    markNotificationsSeen(ROOM, ME, NOW - 10 * 60_000);
    // the fullest input the bridge accepts: both surviving snapshots
    evaluateToastEvents({
      room: ROOM,
      user: ME,
      handshakes: [handshake('0xalice', ME, 5), handshake(ME, '0xbob', 4)],
      contacts: [contact('0xbob', 4)],
      nameOf: (address) => (address === '0xalice' ? 'Алиса' : address)
    });
    const stack = get(toasts);
    expect(stack.length).toBeGreaterThan(0);
    for (const toast of stack) {
      expect(TOAST_TYPES).toContain(toast.type); // handshake | contact only
    }
    expect(stack.map((t) => t.type).sort()).toEqual(['contact', 'handshake']);
  });

  it('the prefs gate applies to bridged events — gated types record nothing here, others still spawn (H6)', () => {
    markNotificationsSeen(ROOM, ME, NOW - 10 * 60_000);
    setToastType('handshake', false);
    evaluateToastEvents({
      room: ROOM,
      user: ME,
      handshakes: [handshake('0xalice', ME, 5)],
      contacts: [contact('0xa', 4)]
    });
    const stack = get(toasts);
    expect(stack).toHaveLength(1);
    expect(stack[0]?.type).toBe('contact');
  });
});
