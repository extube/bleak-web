/**
 * The shared contact-share PAIR-MARK store (DESIGN §4.39.A-2, TZ §10.4.3 —
 * TZ15-01 owns the store and its write paths): the ONE (me → counterpart)
 * shared pair state that feeds the summary-sheet slide AND the
 * dialog-footer slide (the two §4.39.A instances), and the read-only
 * surface TZ15-03 (outgoing contact bubbles, §4.39.E-4) and TZ15-04
 * (chat-list state icons, §4.39.G) consume later.
 *
 * Shape: keyed BY CHAT ADDRESS (the §4.39.E-4 contract) — one mark per
 * dialog: the counterpart it was shared with, the card content at the
 * gesture time (the outgoing bubble's text after a reload) and the
 * gesture-completion ISO time. Persisted under `bleak.contactPairMarks`
 * so a reload keeps the state.
 *
 * The legacy scope-shaped marks (stores/contactCard.ts →
 * `bleak.contactShared`, the §4.13.3 store) are untouched — their standing
 * tests keep passing; this store is the chat-keyed canonical pair state
 * the dialog revamp round owns.
 *
 * Reactivity: a Svelte writable — completing the gesture in EITHER slide
 * instance flips BOTH in the same page view, no reload (§4.39.A-5).
 * TZ15-03/TZ15-04 consume it READ-ONLY: the write paths below and the
 * persistence shape must not change under them.
 */
import { get, writable } from 'svelte/store';

export interface ContactPairMark {
  /** The counterpart the card was shared with. */
  counterpart: string;
  /** The card content at the gesture time (the outgoing bubble's text). */
  content: string;
  /** The gesture-completion ISO time (a 201 or the once-per-pair 409). */
  createdAt: string;
}

/** chat address → the outgoing (me → counterpart) mark of that dialog. */
export type ContactPairMarkMap = Record<string, ContactPairMark>;

const MARKS_KEY = 'bleak.contactPairMarks';

/** Reactive pair marks — the ONE pair state behind both slide instances. */
export const contactPairMarks = writable<ContactPairMarkMap>({});

function readPersisted(): ContactPairMarkMap {
  try {
    const raw = localStorage.getItem(MARKS_KEY);
    if (raw === null) return {};
    const parsed: unknown = JSON.parse(raw);
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return parsed as ContactPairMarkMap;
  } catch {
    /* corrupted or unavailable storage — treat as empty */
    return {};
  }
}

function persist(map: ContactPairMarkMap): void {
  try {
    localStorage.setItem(MARKS_KEY, JSON.stringify(map));
  } catch {
    /* ignore */
  }
}

/** Hydrate the reactive store from localStorage (page mount / identity change). */
export function hydrateContactPairMarks(): void {
  contactPairMarks.set(readPersisted());
}

/** The mark of one chat (null when the pair was never shared here). */
export function getChatPairMark(chatAddress: string): ContactPairMark | null {
  return get(contactPairMarks)[chatAddress] ?? null;
}

/** Has this chat's (me → counterpart) pair been shared (sync read)? */
export function isChatPairShared(chatAddress: string): boolean {
  return getChatPairMark(chatAddress) !== null;
}

/**
 * Mark one chat's (me → counterpart) pair as shared — after a 201 OR the
 * once-per-pair 409 (server truth over the local mark). First write wins:
 * a later gesture never overwrites the original completion time.
 */
export function markChatPairShared(
  chatAddress: string,
  counterpart: string,
  content: string
): void {
  const map = get(contactPairMarks);
  if (map[chatAddress] !== undefined) return; // first write wins
  const next: ContactPairMarkMap = {
    ...map,
    [chatAddress]: { counterpart, content, createdAt: new Date().toISOString() }
  };
  contactPairMarks.set(next);
  persist(next);
}

/** Remove one chat's mark (used by tests). */
export function clearChatPairMark(chatAddress: string): void {
  const map = get(contactPairMarks);
  if (map[chatAddress] === undefined) return;
  const next = { ...map };
  delete next[chatAddress];
  contactPairMarks.set(next);
  persist(next);
}

/** Remove every mark (used by tests). */
export function clearAllContactPairMarks(): void {
  contactPairMarks.set({});
  try {
    localStorage.removeItem(MARKS_KEY);
  } catch {
    /* ignore */
  }
}
