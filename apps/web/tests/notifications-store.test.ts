/** lib/stores/notifications.ts tests (DESIGN §4.40.G, TZ16-03): the
 * client-derived notifications bookkeeping — event detection for all four
 * item types (incoming handshake, contact, new dialog, done flip),
 * morphing rules (one item per chat; handshake → chatting once mutual;
 * outgoing handshakes create no items), per-persona isolation, the 50-item
 * cap, corrupt-storage defaults and the seen-marker writes. Detection rides
 * the EXISTING poll ticks — the evaluate helpers are fed snapshots, nothing
 * here touches the network. */
import { beforeEach, describe, expect, it } from 'vitest';
import { get } from 'svelte/store';
import type { Chat, Contact, Handshake } from '@bleak/api-client';
import {
  deriveFeedItems,
  evaluateChatEvents,
  evaluateContactEvents,
  evaluateHandshakeEvents,
  FEED_CAP,
  getChatDone,
  getNotificationsSeen,
  hasNewerIncomingHandshake,
  markNotificationsSeen,
  notificationsUnseen,
  personaSeenKey
} from '../src/lib/stores/notifications';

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

function contact(from: string, ageMinutes: number): Contact {
  return { content: 'telegram: @x', created_at: minutesAgo(ageMinutes), from, to: ME };
}

function chat(address: string, counterpart: string, done: boolean, ageMinutes: number): Chat {
  return {
    address,
    room: ROOM,
    phase: 'networking',
    phase_started_at: '',
    scenario: 'ai-future',
    language: 'ru',
    done,
    created_at: minutesAgo(ageMinutes),
    participants: [
      { chat: address, user: ME },
      { chat: address, user: counterpart }
    ]
  };
}

beforeEach(() => {
  localStorage.clear();
  notificationsUnseen.set(false);
  // A clean slate per test: seen = 0 (never-seen) AND the module-level
  // per-source legs reset + persona pinned (markNotificationsSeen resets
  // the legs — the evaluate helpers OR their legs across ticks).
  markNotificationsSeen(ROOM, ME, 0);
});

describe('notifications store — seen marker (the chatsSeen pattern, §4.40.G-1)', () => {
  it('the per-persona key is room|user', () => {
    expect(personaSeenKey('0xr', '0xu')).toBe('0xr|0xu');
  });

  it('empty storage reads as never-seen (0)', () => {
    expect(getNotificationsSeen(ROOM, ME)).toBe(0);
  });

  it('markNotificationsSeen persists the per-persona timestamp and clears the dot immediately', () => {
    evaluateContactEvents(ROOM, ME, [contact('0xa', 1)]);
    expect(get(notificationsUnseen)).toBe(true);
    markNotificationsSeen(ROOM, ME, NOW);
    expect(getNotificationsSeen(ROOM, ME)).toBe(NOW);
    expect(get(notificationsUnseen)).toBe(false);
    // another persona's marker is untouched (G8)
    expect(getNotificationsSeen('0xother', '0xother')).toBe(0);
  });

  it('corrupt storage values are ignored (fall back to never-seen)', () => {
    localStorage.setItem('bleak.notificationsSeen', 'not-json');
    expect(getNotificationsSeen(ROOM, ME)).toBe(0);
    localStorage.setItem('bleak.notificationsSeen', JSON.stringify({ [`${ROOM}|${ME}`]: 'x' }));
    expect(getNotificationsSeen(ROOM, ME)).toBe(0);
  });
});

describe('notifications store — event detection (it.each over the four types)', () => {
  it.each([
    ['incoming handshake', 'handshake'],
    ['contact', 'contact'],
    ['new dialog', 'dialog-new'],
    ['dialog finished', 'dialog-finished']
  ])('a newer %s event sets the unseen dot (G1/G7)', (_label, kind) => {
    // No seen marker → anything exists counts as newer.
    if (kind === 'handshake') {
      expect(evaluateHandshakeEvents(ROOM, ME, [handshake('0xa', ME, 2)])).toBe(true);
    } else if (kind === 'contact') {
      expect(evaluateContactEvents(ROOM, ME, [contact('0xa', 2)])).toBe(true);
    } else if (kind === 'dialog-new') {
      expect(evaluateChatEvents(ROOM, ME, [chat('0xc', '0xa', false, 2)], NOW)).toBe(true);
    } else {
      // done flip: the previous value false is stored first…
      evaluateChatEvents(ROOM, ME, [chat('0xc', '0xa', false, 90)], NOW - 60_000);
      markNotificationsSeen(ROOM, ME, NOW - 30_000);
      // …then done flips true — a finished event stamped at DETECTION time.
      expect(evaluateChatEvents(ROOM, ME, [chat('0xc', '0xa', true, 90)], NOW)).toBe(true);
    }
    expect(get(notificationsUnseen)).toBe(true);
  });

  it('nothing newer than the seen marker keeps the dot off', () => {
    markNotificationsSeen(ROOM, ME, NOW);
    expect(evaluateHandshakeEvents(ROOM, ME, [handshake('0xa', ME, 1)])).toBe(false);
    expect(evaluateContactEvents(ROOM, ME, [contact('0xa', 1)])).toBe(false);
    expect(evaluateChatEvents(ROOM, ME, [chat('0xc', '0xa', false, 1)], NOW)).toBe(false);
    expect(get(notificationsUnseen)).toBe(false);
  });

  it('the three legs OR into one dot — a leg without events never stomps another leg', () => {
    evaluateHandshakeEvents(ROOM, ME, [handshake('0xa', ME, 2)]);
    expect(get(notificationsUnseen)).toBe(true);
    // a contacts tick without newer rows must not clear the handshake leg
    evaluateContactEvents(ROOM, ME, [contact('0xb', 90)]);
    expect(get(notificationsUnseen)).toBe(true);
    // and a chats tick without events neither
    evaluateChatEvents(ROOM, ME, [chat('0xc', '0xb', false, 90)], NOW);
    expect(get(notificationsUnseen)).toBe(true);
  });

  it('invalid timestamps never count as newer', () => {
    expect(evaluateContactEvents(ROOM, ME, [{ created_at: 'garbage' }])).toBe(false);
    expect(evaluateHandshakeEvents(ROOM, ME, [
      { from_address: '0xa', to_address: ME, created_at: 'garbage' }
    ])).toBe(false);
  });
});

describe('notifications store — handshake rules (§4.40.G)', () => {
  it('incoming handshakes are detected; OUTGOING handshakes create no events', () => {
    const list = [handshake(ME, '0xa', 2), handshake('0xb', '0xa', 1)];
    // my outgoing entry + an unrelated pair — neither is an incoming event
    expect(hasNewerIncomingHandshake(list, ME)).toBe(false);
    expect(evaluateHandshakeEvents(ROOM, ME, list)).toBe(false);
    // an incoming entry (0xc → me) IS one
    expect(hasNewerIncomingHandshake([...list, handshake('0xc', ME, 1)], ME)).toBe(true);
  });

  it('a not-yet-mutual incoming handshake is an event; mutual (reciprocal exists) is NOT', () => {
    const incoming = handshake('0xa', ME, 2);
    expect(hasNewerIncomingHandshake([incoming], ME)).toBe(true);
    // the reciprocal from me makes the pair mutual → no event
    const mutual = [incoming, handshake(ME, '0xa', 1)];
    expect(hasNewerIncomingHandshake(mutual, ME)).toBe(false);
    expect(evaluateHandshakeEvents(ROOM, ME, mutual)).toBe(false);
  });
});

describe('notifications store — chatDone bookkeeping (done flips)', () => {
  it('the evaluate helper writes the per-persona bleak.chatDone map', () => {
    evaluateChatEvents(ROOM, ME, [chat('0xc', '0xa', false, 5)], NOW);
    expect(getChatDone(ROOM, ME, '0xc')).toBe(false);
    expect(getChatDone('0xother', '0xother', '0xc')).toBeNull(); // other persona untouched
    evaluateChatEvents(ROOM, ME, [chat('0xc', '0xa', true, 5)], NOW);
    expect(getChatDone(ROOM, ME, '0xc')).toBe(true);
  });

  it('a done flip is detected exactly once (the stored value moves with it)', () => {
    evaluateChatEvents(ROOM, ME, [chat('0xc', '0xa', false, 90)], NOW - 60_000);
    markNotificationsSeen(ROOM, ME, NOW - 30_000);
    expect(evaluateChatEvents(ROOM, ME, [chat('0xc', '0xa', true, 90)], NOW)).toBe(true);
    // the next tick sees the same snapshot — no second event
    markNotificationsSeen(ROOM, ME, NOW);
    expect(evaluateChatEvents(ROOM, ME, [chat('0xc', '0xa', true, 90)], NOW)).toBe(false);
  });

  it('a restart (done true → false) is not an event; a later flip is', () => {
    evaluateChatEvents(ROOM, ME, [chat('0xc', '0xa', true, 90)], NOW - 120_000);
    markNotificationsSeen(ROOM, ME, NOW - 60_000);
    expect(evaluateChatEvents(ROOM, ME, [chat('0xc', '0xa', false, 90)], NOW)).toBe(false);
    expect(evaluateChatEvents(ROOM, ME, [chat('0xc', '0xa', true, 90)], NOW)).toBe(true);
  });

  it('corrupt chatDone storage falls back to "never evaluated" (no phantom flips)', () => {
    localStorage.setItem('bleak.chatDone', 'not-json');
    expect(getChatDone(ROOM, ME, '0xc')).toBeNull();
    // a finished chat never evaluated before: new-dialog event (newer than
    // seen) — the item morphs, never two events for one chat (G6)
    expect(evaluateChatEvents(ROOM, ME, [chat('0xc', '0xa', true, 2)], NOW)).toBe(true);
  });

  it('a brand-new already-finished chat yields ONE event (new dialog, morphed)', () => {
    const unseen = evaluateChatEvents(ROOM, ME, [chat('0xc', '0xa', true, 1)], NOW);
    expect(unseen).toBe(true);
    const items = deriveFeedItems({ me: ME, handshakes: [], contacts: [], chats: [chat('0xc', '0xa', true, 1)] });
    const dialogs = items.filter((item) => item.kind === 'dialog');
    expect(dialogs).toHaveLength(1);
    expect(dialogs[0]).toMatchObject({ kind: 'dialog', done: true, chatAddress: '0xc' });
  });
});

describe('notifications store — per-persona isolation (G8)', () => {
  it('another persona evaluating never touches this persona\u2019s marker or dot', () => {
    markNotificationsSeen(ROOM, ME, NOW);
    // the other persona has fresh events — its leg flags…
    expect(evaluateContactEvents('0xother', '0xother', [contact('0xa', 1)])).toBe(true);
    expect(get(notificationsUnseen)).toBe(true); // …for the ACTIVE persona context
    // …but my persona's seen timestamp is untouched
    expect(getNotificationsSeen(ROOM, ME)).toBe(NOW);
    expect(getNotificationsSeen('0xother', '0xother')).toBe(0);
    // returning to my persona resets the foreign legs (the dot recomputes)
    expect(evaluateContactEvents(ROOM, ME, [contact('0xa', 90)])).toBe(false);
    expect(get(notificationsUnseen)).toBe(false);
  });

  it('chatDone maps stay per persona', () => {
    evaluateChatEvents(ROOM, ME, [chat('0xc', '0xa', false, 5)], NOW);
    evaluateChatEvents('0xother', '0xother', [chat('0xc', '0xa', true, 5)], NOW);
    expect(getChatDone(ROOM, ME, '0xc')).toBe(false);
    expect(getChatDone('0xother', '0xother', '0xc')).toBe(true);
  });
});

describe('notifications store — feed projection (deriveFeedItems, G1/G6 cap 50)', () => {
  it('merges all four types newest-first (G1)', () => {
    const items = deriveFeedItems({
      me: ME,
      handshakes: [handshake('0xa', ME, 30)],
      contacts: [contact('0xb', 20)],
      chats: [chat('0xc1', '0xb', false, 10), chat('0xc2', '0xa', true, 5)]
    });
    expect(items.map((item) => item.kind)).toEqual([
      'dialog', // 5 min — finished (morphed)
      'dialog', // 10 min — new
      'contact', // 20 min
      'handshake' // 30 min
    ]);
    expect(items[0]).toMatchObject({ kind: 'dialog', done: true, counterpart: '0xa' });
    expect(items[3]).toMatchObject({ kind: 'handshake', sender: '0xa' });
  });

  it('one item per chat — new morphs to finished, never two (G6)', () => {
    const active = [chat('0xc', '0xa', false, 10)];
    const finished = [chat('0xc', '0xa', true, 10)];
    const before = deriveFeedItems({ me: ME, handshakes: [], contacts: [], chats: active });
    const after = deriveFeedItems({ me: ME, handshakes: [], contacts: [], chats: finished });
    expect(before.filter((item) => item.kind === 'dialog')).toHaveLength(1);
    expect(after.filter((item) => item.kind === 'dialog')).toHaveLength(1);
    expect(before[0]).toMatchObject({ done: false, chatAddress: '0xc' });
    expect(after[0]).toMatchObject({ done: true, chatAddress: '0xc' });
  });

  it('an incoming handshake item morphs to the chatting state once mutual (the item yields to the dialog item)', () => {
    const incomingHandshake = handshake('0xa', ME, 30);
    expect(deriveFeedItems({ me: ME, handshakes: [incomingHandshake], contacts: [], chats: [] })[0])
      .toMatchObject({ kind: 'handshake', sender: '0xa' });
    // mutual: the reciprocal exists + the chat exists → the handshake source
    // yields NO item; the chat's own dialog item represents the pair
    const mutual: Handshake[] = [incomingHandshake, handshake(ME, '0xa', 20)];
    const items = deriveFeedItems({
      me: ME,
      handshakes: mutual,
      contacts: [],
      chats: [chat('0xc', '0xa', false, 10)]
    });
    expect(items.filter((item) => item.kind === 'handshake')).toHaveLength(0);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ kind: 'dialog', chatAddress: '0xc' });
  });

  it('outgoing handshakes create no items (§4.40.G)', () => {
    const items = deriveFeedItems({
      me: ME,
      handshakes: [handshake(ME, '0xa', 30)],
      contacts: [],
      chats: []
    });
    expect(items).toHaveLength(0);
  });

  it('caps at the newest 50 items (G1)', () => {
    expect(FEED_CAP).toBe(50);
    const manyContacts = Array.from({ length: 60 }, (_, i) => contact(`0x${i}`, i + 1));
    const items = deriveFeedItems({ me: ME, handshakes: [], contacts: manyContacts, chats: [] });
    expect(items).toHaveLength(50);
    // the NEWEST 50 — the oldest (60 min) rows fall off
    expect(items.map((item) => (item.kind === 'contact' ? item.from : ''))).not.toContain('0x59');
    expect(items.map((item) => (item.kind === 'contact' ? item.from : ''))).toContain('0x0');
  });

  it('one incoming item per sender (the newest wins)', () => {
    const items = deriveFeedItems({
      me: ME,
      handshakes: [handshake('0xa', ME, 30), handshake('0xa', ME, 5)],
      contacts: [],
      chats: []
    });
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ kind: 'handshake', sender: '0xa', createdAt: minutesAgo(5) });
  });
});
