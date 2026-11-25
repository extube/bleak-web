/**
 * Toast (pop-up) preferences + spawn-event surface (DESIGN §4.40.H, TZ16-05).
 *
 * The spawn gate reads `bleak.toastPrefs` — a DEVICE-LEVEL store (the
 * `bleak.locale` precedent: one copy per device, NOT per-persona; ruling):
 *   {"all":true,"types":{"handshake":true,"contact":true,"dialog":true,"finished":true}}
 * Default = everything on; corrupt storage → the all-on defaults (§4.40.H).
 * Toast spawning reads the prefs SYNCHRONOUSLY at spawn time, so a toggle
 * made in /profile/settings suppresses the very next event.
 *
 * A disabled type never spawns a pop-up, but its items are STILL recorded
 * and rendered in /notifications and still drive the unread dot — the dot
 * reflects the feed, not the pop-up prefs (§4.40.H ruling; TZ16-03's
 * detection/seen semantics are consumed READ-ONLY, never altered here).
 *
 * The spawn-event surface (`toasts` + spawnToast/dismiss*) is what
 * ToastStack (lib/components/toast/) subscribes to. NO auto-dismiss exists
 * (§4.40.Z-2): pop-ups persist until tapped/escaped/closed.
 *
 * The detection bridge is `evaluateToastEvents` — the pages feed it the
 * SAME poll-tick snapshots the notifications store's evaluate helpers get
 * (no new poller, no new fetch, §2.2). It must run BEFORE those helpers on
 * a tick: the finished-dialog detection compares the snapshot against the
 * PRE-tick `bleak.chatDone` map (getChatDone), which evaluateChatEvents
 * rewrites (§4.40.G-3).
 */
import { get, writable } from 'svelte/store';
import {
  deriveFeedItems,
  getChatDone,
  getNotificationsSeen,
  type ChatLike,
  type ContactLike,
  type FeedItem,
  type HandshakeLike
} from '#lib/stores/notifications';
import { t } from '#lib/i18n/locale';
import type { IconName } from '#lib/components/icons/registry';

/** localStorage key (§4.40.H — device-level, the locale precedent). */
export const TOAST_PREFS_KEY = 'bleak.toastPrefs';

/** The §4.40.G notification types that map to pop-up rows (§4.40.H). */
export type ToastType = 'handshake' | 'contact' | 'dialog' | 'finished';

export const TOAST_TYPES: readonly ToastType[] = ['handshake', 'contact', 'dialog', 'finished'];

export interface ToastPrefs {
  /** The disable-all gate (H7): off suppresses EVERY pop-up. */
  all: boolean;
  types: Record<ToastType, boolean>;
}

/** Default = everything on (§4.40.H). */
export const DEFAULT_TOAST_PREFS: ToastPrefs = {
  all: true,
  types: { handshake: true, contact: true, dialog: true, finished: true }
};

/**
 * Synchronous prefs read (§4.40.H): corrupt storage → the all-on defaults.
 * A partially-valid object keeps its booleans; missing entries fall back to
 * on (the default state).
 */
export function readToastPrefs(): ToastPrefs {
  try {
    const raw = localStorage.getItem(TOAST_PREFS_KEY);
    if (raw !== null) {
      const parsed = JSON.parse(raw) as unknown;
      if (parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)) {
        const obj = parsed as Record<string, unknown>;
        const types =
          obj.types !== null && typeof obj.types === 'object' && !Array.isArray(obj.types)
            ? (obj.types as Record<string, unknown>)
            : {};
        return {
          all: typeof obj.all === 'boolean' ? obj.all : true,
          types: {
            handshake: typeof types.handshake === 'boolean' ? types.handshake : true,
            contact: typeof types.contact === 'boolean' ? types.contact : true,
            dialog: typeof types.dialog === 'boolean' ? types.dialog : true,
            finished: typeof types.finished === 'boolean' ? types.finished : true
          }
        };
      }
    }
  } catch {
    /* corrupt storage — treated as the all-on defaults (§4.40.H) */
  }
  return { all: true, types: { ...DEFAULT_TOAST_PREFS.types } };
}

/** Reactive mirror for the /profile/settings Block 3 switches. */
export const toastPrefs = writable<ToastPrefs>(readToastPrefs());

function persist(prefs: ToastPrefs): ToastPrefs {
  try {
    localStorage.setItem(TOAST_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    /* best-effort — the in-memory prefs keep serving this session */
  }
  return prefs;
}

/** Block 3's disable-all row (H7). Writes through to bleak.toastPrefs. */
export function setToastAll(on: boolean): void {
  toastPrefs.update((prefs) => persist({ ...prefs, all: on }));
}

/** Block 3's per-type rows (H6). Writes through to bleak.toastPrefs. */
export function setToastType(type: ToastType, on: boolean): void {
  toastPrefs.update((prefs) => persist({ ...prefs, types: { ...prefs.types, [type]: on } }));
}

/**
 * The spawn gate (§4.40.H): a SYNCHRONOUS read at spawn time — never a
 * stale subscription. `all` gates every type regardless of the toggles.
 */
export function toastAllowed(type: ToastType): boolean {
  const prefs = readToastPrefs();
  return prefs.all && prefs.types[type];
}

// ---------------------------------------------------------------------------
// The spawn-event surface: the active pop-up stack, newest first. A pop-up
// slides in on spawn; dismissal (close button / scrim / Escape) marks it
// `leaving` — the slide-up-out plays for TOAST_EXIT_MS before the item
// leaves the array (the ToastStack's CSS carries both animations).
// ---------------------------------------------------------------------------

export interface ToastItem {
  id: number;
  type: ToastType;
  /** The §4.40.G type glyph on the pixel-corners card. */
  glyph: IconName;
  title: string;
  description: string;
  /** True while the slide-up-out plays (H2/H3/H4) — hidden from AT. */
  leaving: boolean;
}

/** At most 3 visible — a 4th collapses the oldest out (§4.40.H-2). */
export const TOAST_VISIBLE_CAP = 3;

/** The slide-up-out duration (§4.40.H-2/-6). */
export const TOAST_EXIT_MS = 150;

/** The §4.40.G glyph pairs, shared with the /notifications feed rows. */
export const TOAST_GLYPHS: Record<ToastType, IconName> = {
  handshake: 'contact-share',
  contact: 'contact-card',
  dialog: 'dialog-lines',
  finished: 'status-finished'
};

export const toasts = writable<ToastItem[]>([]);

let seq = 0;
const exitTimers = new Map<number, ReturnType<typeof setTimeout>>();

/**
 * Spawns one pop-up (newest inserted ON TOP, §4.40.H-2) unless the prefs
 * gate the type off (H6/H7). Returns whether it spawned. NO auto-dismiss —
 * the pop-up persists until dismissed (§4.40.Z-2).
 */
export function spawnToast(type: ToastType, title: string, description: string): boolean {
  if (!toastAllowed(type)) return false; // sync prefs read at spawn time
  seq += 1;
  const item: ToastItem = {
    id: seq,
    type,
    glyph: TOAST_GLYPHS[type],
    title,
    description,
    leaving: false
  };
  toasts.update((list) => {
    const next = [item, ...list];
    // Stack cap (H2): walking newest → oldest, the first TOAST_VISIBLE_CAP
    // live pop-ups stay; anything beyond collapses the oldest out.
    let visible = 0;
    return next.map((t) => {
      if (t.leaving) return t;
      visible += 1;
      return visible > TOAST_VISIBLE_CAP ? { ...t, leaving: true } : t;
    });
  });
  scheduleExit();
  return true;
}

/** The close button removes only its own pop-up (H3). */
export function dismissToast(id: number): void {
  toasts.update((list) =>
    list.map((t) => (t.id === id && !t.leaving ? { ...t, leaving: true } : t))
  );
  scheduleExit();
}

/** A pointer press outside the cards / Escape dismisses ALL (H4). */
export function dismissAllToasts(): void {
  toasts.update((list) => list.map((t) => (t.leaving ? t : { ...t, leaving: true })));
  scheduleExit();
}

/**
 * Clears the stack instantly (no exit play). Identity changes (leave room /
 * persona switch) and test isolation — pending toasts never leak across.
 * The per-event dedupe keys reset with it: the keys are persona-scoped, so
 * a returning persona's unseen events re-toast correctly.
 */
export function resetToasts(): void {
  for (const timer of exitTimers.values()) clearTimeout(timer);
  exitTimers.clear();
  spawned.clear();
  toasts.set([]);
}

function scheduleExit(): void {
  for (const toast of get(toasts)) {
    if (!toast.leaving || exitTimers.has(toast.id)) continue;
    const id = toast.id;
    exitTimers.set(
      id,
      setTimeout(() => {
        exitTimers.delete(id);
        toasts.update((list) => list.filter((t) => t.id !== id));
      }, TOAST_EXIT_MS)
    );
  }
}

// ---------------------------------------------------------------------------
// The detection bridge (§4.40.H-1): spawns pop-ups for NEW notifications —
// the §4.40.G item pairs detected by the notifications evaluate helpers'
// ticks while the user is anywhere in the app. Consumes TZ16-03's store
// READ-ONLY (getNotificationsSeen / getChatDone / deriveFeedItems — the
// detection/seen semantics are never altered here, §11.4.5).
// ---------------------------------------------------------------------------

export interface ToastEvaluateInput {
  room: string;
  user: string;
  handshakes?: readonly HandshakeLike[];
  contacts?: readonly (ContactLike & { content?: string; from?: string })[];
  chats?: readonly ChatLike[];
  /** Address → display name (the caller's users snapshot); defaults to the address. */
  nameOf?: (address: string) => string;
}

function atOf(iso: string): number {
  const at = Date.parse(iso);
  return Number.isFinite(at) ? at : 0;
}

/** The §4.40.G contact-description truncation (the feed page's rule). */
function truncate(text: string): string {
  return text.length > 60 ? `${text.slice(0, 60)}…` : text;
}

/** One pop-up per event per persona — ticks re-feed the same snapshots. */
const spawned = new Set<string>();

function keyOf(room: string, user: string, key: string): string {
  return `${room}|${user}|${key}`;
}

function spawnFor(
  item: FeedItem,
  room: string,
  user: string,
  seen: number,
  nameOf: (a: string) => string
): void {
  if (item.kind === 'handshake') {
    const key = keyOf(room, user, `hs:${item.sender}:${item.createdAt}`);
    if (spawned.has(key)) return;
    spawned.add(key);
    spawnToast('handshake', nameOf(item.sender), t('hs.added_you'));
    return;
  }
  if (item.kind === 'contact') {
    const key = keyOf(room, user, `ct:${item.from}:${item.createdAt}`);
    if (spawned.has(key)) return;
    spawned.add(key);
    spawnToast(
      'contact',
      t('notif.contact.title', { name: nameOf(item.from) }),
      truncate(item.content)
    );
    return;
  }
  // The dialog item morphs (ONE per chat, G6): a done flip vs the PRE-tick
  // chatDone value is a finished event stamped at DETECTION time — it fires
  // even when created_at predates the seen marker (§4.40.G-3). A
  // new-and-already-finished chat yields ONE morphed pop-up.
  const prev = getChatDone(room, user, item.chatAddress);
  const flip = prev === false && item.done;
  const fresh = atOf(item.createdAt) > seen;
  if (!flip && !fresh) return;
  const key = keyOf(room, user, `dl:${item.chatAddress}:${item.done ? 'finished' : 'new'}`);
  if (spawned.has(key)) return;
  spawned.add(key);
  spawnToast(
    item.done ? 'finished' : 'dialog',
    t(item.done ? 'notif.dialog.finished' : 'notif.dialog.new'),
    nameOf(item.counterpart ?? '')
  );
}

/**
 * Feeds a poll tick's snapshots into the spawner. Call it BEFORE the
 * notifications store's evaluate helpers on the same tick (the finished-
 * dialog flip compares against the pre-tick chatDone map). The prefs gate
 * inside spawnToast decides per type (H6/H7) — gated items still record in
 * the feed and drive the dot via the evaluate helpers (§4.40.H ruling).
 */
export function evaluateToastEvents(input: ToastEvaluateInput): void {
  const { room, user } = input;
  const seen = getNotificationsSeen(room, user);
  const nameOf = input.nameOf ?? ((address: string) => address);
  const items = deriveFeedItems({
    me: user,
    handshakes: input.handshakes ?? [],
    contacts: input.contacts ?? [],
    chats: input.chats ?? []
  });
  for (const item of items) {
    // deriveFeedItems sorts newest-first. Handshake/contact items are events
    // only when newer than the seen marker; the dialog branch ALSO detects
    // done flips (detection-stamped), so it never sweeps out early.
    if (item.kind === 'dialog') {
      spawnFor(item, room, user, seen, nameOf);
    } else if (atOf(item.createdAt) > seen) {
      spawnFor(item, room, user, seen, nameOf);
    }
  }
}
