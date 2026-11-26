/**
 * Notifications bookkeeping (DESIGN §4.40.G): the notifications feed is
 * CLIENT-DERIVED state — no backend endpoint exists. The same pattern as
 * lib/stores/chatsSeen.ts: a per-persona seen timestamp
 * map under `bleak.notificationsSeen` (key `room|user`, the personaSeenKey
 * pattern; one persona's visit must not clear another persona's dot) plus
 * the `notificationsUnseen` writable the header dots subscribe to.
 *
 * Event detection rides the EXISTING poll ticks (§2.2) — no new poller, no
 * new endpoint. Pages that already poll feed the newest snapshots into the
 * `evaluate*` helpers:
 *   - handshakes  ← the `listHandshakesOfUser` tick (/room, /notifications):
 *     INCOMING, not-yet-mutual entries only — outgoing handshakes create no
 *     items (§4.40.G);
 *   - contacts    ← the `listContactsSharedWith` tick (the layout's one
 *     mount-time read);
 *   - chats       ← the `listChatsOfUser` tick: a chat newer than the last
 *     visit is a new-dialog event; a done flip (false → true vs the stored
 *     value) is a finished-dialog event stamped at DETECTION time. The
 *     previous value lives in the per-persona `bleak.chatDone` map
 *     (chat address → last-seen done), written by the evaluate helper.
 *
 * Unread semantics (§4.40.G-3): unread = any derived event newer than the
 * stored seen timestamp; visiting /notifications calls markNotificationsSeen
 * (the dot clears immediately) — no per-item read flags exist.
 */
import { writable } from 'svelte/store';

const STORAGE_KEY = 'bleak.notificationsSeen';
const CHAT_DONE_KEY = 'bleak.chatDone';

/** Reactive flag rendered by the notifications unread dots (the §4.41.B
 * footer Notifications tab, TZ17-01; formerly the /chats + /room header
 * bells, §4.40.F/§4.40.G — both bells are removed per §4.41.C). */
export const notificationsUnseen = writable(false);

/**
 * §4.41.I-4 (TZ17-01): the /notifications page's dot-health signal — the
 * SHARED header's (RoomHeaderBar) `healthy` source on this page. The
 * page's EXISTING poller publishes it (a successful tick → healthy; an
 * onStall error/backoff → error) — no new poller, no new endpoint (§2.2).
 * No active error state in the feed/error derivation = healthy. The
 * visual contract is fixed in RoomHeaderBar (pulse ↔ solid muted).
 */
export const feedHealthy = writable(true);

/** Publish one health transition from the page's poller (see feedHealthy). */
export function setFeedHealth(healthy: boolean): void {
  feedHealthy.set(healthy);
}

/** Per-persona storage key inside the `bleak.notificationsSeen` map. */
export function personaSeenKey(room: string, user: string): string {
  return `${room}|${user}`;
}

function readSeenMap(): Record<string, number> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw !== null) {
      const parsed = JSON.parse(raw) as unknown;
      if (parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, number>;
      }
    }
  } catch {
    /* corrupt storage — treated as never-seen */
  }
  return {};
}

export function getNotificationsSeen(room: string, user: string): number {
  const value = readSeenMap()[personaSeenKey(room, user)];
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

/**
 * Called when /notifications is visited: the dot clears immediately (G7).
 * The chatDone map is deliberately NOT cleared — the finished-dialog
 * detection needs the previous done value across visits.
 */
export function markNotificationsSeen(room: string, user: string, at: number = Date.now()): void {
  try {
    const map = readSeenMap();
    map[personaSeenKey(room, user)] = at;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    /* ignore */
  }
  resetLegs();
  legsPersona = personaSeenKey(room, user);
  notificationsUnseen.set(false);
}

/** Structural minimums — the @bleak/api-client types satisfy these. */
export interface HandshakeLike {
  from_address: string;
  to_address: string;
  created_at: string;
}
export interface ContactLike {
  created_at: string;
}
export interface ChatLike {
  address: string;
  created_at: string;
  /** Missing → not finished (consumers treat missing as false). */
  done?: boolean;
  participants: readonly { user: string }[];
}

// ---------------------------------------------------------------------------
// Per-source unseen legs. Three existing ticks feed ONE dot, so each
// evaluation stores its own leg and the writable publishes the OR — a tick
// without events never stomps a leg another tick just raised. The legs are
// stamped with the persona key: another persona's evaluation (G8) resets
// them instead of leaking across markers.
// ---------------------------------------------------------------------------
interface LegFlags {
  handshakes: boolean;
  contacts: boolean;
  chats: boolean;
}
let legs: LegFlags = { handshakes: false, contacts: false, chats: false };
let legsPersona: string | null = null;

function resetLegs(): void {
  legs = { handshakes: false, contacts: false, chats: false };
}

function beginLeg(room: string, user: string): void {
  const persona = personaSeenKey(room, user);
  if (legsPersona !== persona) {
    resetLegs();
    legsPersona = persona;
  }
}

function publish(): boolean {
  const unseen = legs.handshakes || legs.contacts || legs.chats;
  notificationsUnseen.set(unseen);
  return unseen;
}

/** True when I already shook hands with the other side (the mutual pair). */
function outgoingExists(
  handshakes: readonly HandshakeLike[],
  me: string,
  other: string
): boolean {
  return handshakes.some((hs) => hs.from_address === me && hs.to_address === other);
}

/**
 * Incoming, not-yet-mutual handshakes newer than the seen timestamp
 * (created_at comparison; outgoing handshakes create no items — §4.40.G).
 */
export function hasNewerIncomingHandshake(
  handshakes: readonly HandshakeLike[],
  me: string,
  seenAt?: number
): boolean {
  const seen = seenAt ?? 0;
  return handshakes.some((hs) => {
    if (hs.to_address !== me) return false;
    if (outgoingExists(handshakes, me, hs.from_address)) return false;
    const at = Date.parse(hs.created_at);
    return Number.isFinite(at) && at > seen;
  });
}

/** True when any contact was shared after the stored seen timestamp. */
export function hasNewerContactEvent(
  contacts: readonly ContactLike[],
  seenAt?: number
): boolean {
  const seen = seenAt ?? 0;
  return contacts.some((contact) => {
    const at = Date.parse(contact.created_at);
    return Number.isFinite(at) && at > seen;
  });
}

function readChatDoneMap(): Record<string, Record<string, boolean>> {
  try {
    const raw = localStorage.getItem(CHAT_DONE_KEY);
    if (raw !== null) {
      const parsed = JSON.parse(raw) as unknown;
      if (parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, Record<string, boolean>>;
      }
    }
  } catch {
    /* corrupt storage — treated as "no done values recorded yet" */
  }
  return {};
}

/** The last-seen `done` of one chat for one persona (null = never evaluated). */
export function getChatDone(room: string, user: string, chatAddress: string): boolean | null {
  const per = readChatDoneMap()[personaSeenKey(room, user)];
  const value = per?.[chatAddress];
  return typeof value === 'boolean' ? value : null;
}

/**
 * The `listChatsOfUser` tick's evaluation: a chat newer than the last visit
 * is a new-dialog event; a done flip vs `bleak.chatDone` is a finished event
 * stamped at detection time (§4.40.G-3). Writes the chatDone map
 * (chat address → last-seen done) for every chat in the snapshot. One chat
 * yields at most one event per tick — new-and-already-finished chats flag
 * once (the feed item itself morphs, G6).
 */
export function evaluateChatEvents(
  room: string,
  user: string,
  chats: readonly ChatLike[],
  now: number = Date.now()
): boolean {
  beginLeg(room, user);
  const seen = getNotificationsSeen(room, user);
  const map = readChatDoneMap();
  const persona = personaSeenKey(room, user);
  const per = map[persona] ?? {};
  let unseen = false;
  for (const chat of chats) {
    const prev = typeof per[chat.address] === 'boolean' ? (per[chat.address] as boolean) : null;
    const done = chat.done === true;
    if (prev === false && done) {
      // done flip → finished-dialog event, stamped at DETECTION time: it is
      // newer than any stored seen marker made before this tick.
      unseen = now > seen ? true : unseen;
    } else {
      const at = Date.parse(chat.created_at);
      if (Number.isFinite(at) && at > seen) unseen = true; // new-dialog event
    }
    per[chat.address] = done; // write-through — the evaluate helper owns the map
  }
  map[persona] = per;
  try {
    localStorage.setItem(CHAT_DONE_KEY, JSON.stringify(map));
  } catch {
    /* ignore */
  }
  legs.chats = unseen;
  return publish();
}

/**
 * The `listHandshakesOfUser` tick's evaluation (incoming, not-yet-mutual
 * only). Returns the new dot state (the OR of all three legs).
 */
export function evaluateHandshakeEvents(
  room: string,
  user: string,
  handshakes: readonly HandshakeLike[]
): boolean {
  beginLeg(room, user);
  legs.handshakes = hasNewerIncomingHandshake(handshakes, user, getNotificationsSeen(room, user));
  return publish();
}

/**
 * The `listContactsSharedWith` tick's evaluation — the layout's one
 * mount-time read feeds `notificationsUnseen`'s contacts leg.
 */
export function evaluateContactEvents(
  room: string,
  user: string,
  contacts: readonly ContactLike[]
): boolean {
  beginLeg(room, user);
  legs.contacts = hasNewerContactEvent(contacts, getNotificationsSeen(room, user));
  return publish();
}

// ---------------------------------------------------------------------------
// Feed projection (§4.40.G-4): the page projects the CURRENT snapshots into
// items — handshakes: incoming, not-yet-mutual (one per sender, the newest);
// contacts: all rows; chats: ONE morphing item each — merged by created_at
// descending, capped at the newest 50 (venue-scale ruling).
// ---------------------------------------------------------------------------

export type FeedItem =
  | { kind: 'handshake'; sender: string; createdAt: string }
  | { kind: 'contact'; from: string; content: string; createdAt: string }
  | {
      kind: 'dialog';
      chatAddress: string;
      counterpart: string | null;
      done: boolean;
      createdAt: string;
    };

/** The feed cap (§4.40.G-4 ruling). */
export const FEED_CAP = 50;

function atOf(iso: string): number {
  const at = Date.parse(iso);
  return Number.isFinite(at) ? at : 0;
}

/** The participant of a chat who is not me (chats are 1:1 in v1). */
export function feedCounterpart(
  chat: ChatLike,
  me: string
): string | null {
  const others = chat.participants.filter((p) => p.user !== me);
  return others[0]?.user ?? null;
}

export interface FeedInput {
  me: string;
  handshakes: readonly HandshakeLike[];
  contacts: readonly (ContactLike & { content?: string; from?: string })[];
  chats: readonly ChatLike[];
  cap?: number;
}

/**
 * Pure projection of the current snapshots into capped, newest-first feed
 * items. Copy/glyphs are the page's concern — this returns structure only.
 */
export function deriveFeedItems(input: FeedInput): FeedItem[] {
  const { me, handshakes, contacts, chats } = input;
  const cap = input.cap ?? FEED_CAP;
  const items: FeedItem[] = [];

  // Incoming, not-yet-mutual handshakes — one item per sender (the newest).
  const newestBySender = new Map<string, HandshakeLike>();
  for (const hs of handshakes) {
    if (hs.to_address !== me) continue; // outgoing handshakes create no items
    if (outgoingExists(handshakes, me, hs.from_address)) continue; // already mutual
    const known = newestBySender.get(hs.from_address);
    if (!known || atOf(hs.created_at) > atOf(known.created_at)) {
      newestBySender.set(hs.from_address, hs);
    }
  }
  for (const hs of newestBySender.values()) {
    items.push({ kind: 'handshake', sender: hs.from_address, createdAt: hs.created_at });
  }

  // Contacts — every shared-with-me row, newest first on merge.
  for (const contact of contacts) {
    items.push({
      kind: 'contact',
      from: contact.from ?? '',
      content: contact.content ?? '',
      createdAt: contact.created_at
    });
  }

  // Chats — ONE morphing item per chat (new → finished, never two).
  for (const chat of chats) {
    items.push({
      kind: 'dialog',
      chatAddress: chat.address,
      counterpart: feedCounterpart(chat, me),
      done: chat.done === true,
      createdAt: chat.created_at
    });
  }

  items.sort((a, b) => atOf(b.createdAt) - atOf(a.createdAt));
  return items.slice(0, cap);
}
