/**
 * Chat-list 4-state derivation (DESIGN §4.39.G, TZ15-04 / Concept §55.7):
 * every /chats card carries ONE of four right-side icons, derived
 * ENTIRELY in the frontend from `Chat.done` + the contacts stores — the
 * recipient-side `listContactsSharedWith` results (the incoming records,
 * the same read the layout's mount read use — §4.39.E-5; the data source
 * STAYS after the §4.41.A /contacts route removal, §4.41.A-3) and the
 * local outgoing pair marks (the TZ15-01
 * `contactPairMarks` store, consumed READ-ONLY). No new endpoints.
 *
 * Priority when several apply (§4.39.G-1): handshake > contact-received >
 * finished > in-progress. The four states:
 *   1. in-progress (`!Chat.done`)      → the §4.13.4 spinner;
 *   2. finished, no contacts           → a 16px solid disc in the
 *      counterpart's Deepa hue;
 *   3. contact received                → the phone/email/bubble PixelIcon
 *      per the received record's content (TZ15-03's contactParse.ts —
 *      THE single detector source, §10.4.4: `parseContacts` +
 *      `strongestKind` + `bubbleGlyph`; no list-local classifier);
 *   4. mutual handshake                → the new `handshake` glyph.
 *
 * Pure and deterministic — the /chats page view feeds the polled chat,
 * the counterpart address, the shared-contacts snapshot and the chat's
 * validated pair mark; the ChatCard renders the returned state.
 */
import type { Chat, Contact } from '@bleak/api-client';
import { isChatDone } from './view';
import { bubbleGlyph, parseContacts, strongestKind } from '#lib/transcript/contactParse';
import type { ContactPairMark } from '#lib/stores/contactPairMarks';

/** The §4.39.I accessible-name label key per state. */
export type ChatListStateLabelKey =
  | 'chat.list.state.loading'
  | 'chat.list.state.finished'
  | 'chat.list.state.contact'
  | 'chat.list.state.mutual';

/** State #3's glyph set (§4.39.G-2: phone/email/bubble per the content). */
export type ContactListGlyph = 'phone' | 'email' | 'bubble';

export type ChatListStateKind = 'loading' | 'finished' | 'contact' | 'mutual';

export interface ChatListState {
  kind: ChatListStateKind;
  /** State #3 only: the PixelIcon glyph per the received record's content. */
  glyph?: ContactListGlyph;
  /** The §4.39.I label key the card's accessible name carries. */
  labelKey: ChatListStateLabelKey;
}

/**
 * The chat's incoming record — the recipient-side shared-with-me row of
 * THIS pair (`from` = the counterpart; the endpoint answers to = me
 * rows only, re-checked defensively). The server allows one share per
 * pair; if several ever appear, the NEWEST (by created_at) classifies
 * the state. Null when the counterpart is unknown or never shared.
 */
function incomingRecord(
  counterpartAddress: string | null,
  sharedContacts: readonly Contact[]
): Contact | null {
  if (counterpartAddress === null) return null;
  let newest: Contact | null = null;
  for (const record of sharedContacts) {
    if (record.from !== counterpartAddress) continue;
    if (newest === null || Date.parse(record.created_at) > Date.parse(newest.created_at)) {
      newest = record;
    }
  }
  return newest;
}

/**
 * State #3's content classification (§4.39.G-2): `phone` if the record's
 * content matches the phone detector, else `email`, else `bubble`
 * (nickname-only — and the no-match fallback). Reuses TZ15-03's
 * contactParse detectors (§10.4.4) — no list-local classifier.
 */
function classifyContent(content: string): ContactListGlyph {
  const kind = strongestKind(parseContacts(content));
  return kind === null ? 'bubble' : bubbleGlyph(kind);
}

/**
 * THE four-state derivation (§4.39.G-1 priority chain). The pair mark
 * must belong to THIS pair: a mark recorded for a different counterpart
 * is ignored (the (chat address, counterpart) pair contract of the
 * TZ15-01 store — the caller normally pre-validates too, the helper
 * re-checks). Interpretation note (one-sided share): the handshake glyph
 * depicts a MUTUAL exchange — an outgoing mark WITHOUT an incoming
 * record is not mutual, so it falls through to the finished disc (row
 * 2's "no incoming record"); only a mark AND an incoming record light
 * the `handshake` state (row 4's exact derivation).
 */
export function chatListState(
  chat: Chat,
  counterpartAddress: string | null,
  sharedContacts: readonly Contact[],
  outgoingMark: ContactPairMark | null
): ChatListState {
  const incoming = incomingRecord(counterpartAddress, sharedContacts);
  const marked =
    outgoingMark !== null &&
    counterpartAddress !== null &&
    outgoingMark.counterpart === counterpartAddress;
  if (incoming !== null && marked) {
    return { kind: 'mutual', labelKey: 'chat.list.state.mutual' };
  }
  if (incoming !== null && isChatDone(chat)) {
    return {
      kind: 'contact',
      glyph: classifyContent(incoming.content),
      labelKey: 'chat.list.state.contact'
    };
  }
  if (isChatDone(chat)) {
    return { kind: 'finished', labelKey: 'chat.list.state.finished' };
  }
  return { kind: 'loading', labelKey: 'chat.list.state.loading' };
}

/**
 * The card's fallback derivation when no contacts context is known
 * (a direct ChatCard render without the page's derivation — presentation
 * level only): done → the finished disc, otherwise the spinner. The page
 * ALWAYS feeds the full four-state derivation in production.
 */
export function chatStateFromChat(chat: Chat): ChatListState {
  return isChatDone(chat)
    ? { kind: 'finished', labelKey: 'chat.list.state.finished' }
    : { kind: 'loading', labelKey: 'chat.list.state.loading' };
}
