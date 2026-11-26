/** lib/stores/notifications.ts tests (DESIGN §4.40.G as amended by
 * §4.42.A): the client-derived notifications bookkeeping — event detection
 * for the TWO surviving item kinds (incoming handshake, contact), morphing
 * rules (handshake → chatting once mutual; outgoing handshakes create no
 * items), per-persona isolation, the 50-item cap, corrupt-storage defaults
 * and the seen-marker writes. §4.42.A: the dialog types are REMOVED —
 * evaluateChatEvents / getChatDone / the bleak.chatDone map are gone and
 * the unseen dot's legs are handshakes OR contacts only. Detection rides
 * the EXISTING poll ticks — the evaluate helpers are fed snapshots, nothing
 * here touches the network. */
import { beforeEach, describe, expect, it } from 'vitest';
import { get } from 'svelte/store';
import type { Contact, Handshake } from '@bleak/api-client';
import * as notifications from '../src/lib/stores/notifications';
import {
  deriveFeedItems,
  evaluateContactEvents,
  evaluateHandshakeEvents,
  FEED_CAP,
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

describe('notifications store — event detection (it.each over the two surviving types)', () => {
  it.each([
    ['incoming handshake', 'handshake'],
    ['contact', 'contact']
  ])('a newer %s event sets the unseen dot (G1/G7)', (_label, kind) => {
    // No seen marker → anything exists counts as newer.
    if (kind === 'handshake') {
      expect(evaluateHandshakeEvents(ROOM, ME, [handshake('0xa', ME, 2)])).toBe(true);
    } else {
      expect(evaluateContactEvents(ROOM, ME, [contact('0xa', 2)])).toBe(true);
    }
    expect(get(notificationsUnseen)).toBe(true);
  });

  it('§4.42.A: the dialog event types are GONE — no evaluateChatEvents/getChatDone exports remain', () => {
    expect('evaluateChatEvents' in notifications).toBe(false);
    expect('getChatDone' in notifications).toBe(false);
    // the module surface carries only the two evaluate helpers
    expect(typeof notifications.evaluateHandshakeEvents).toBe('function');
    expect(typeof notifications.evaluateContactEvents).toBe('function');
  });

  it('nothing newer than the seen marker keeps the dot off', () => {
    markNotificationsSeen(ROOM, ME, NOW);
    expect(evaluateHandshakeEvents(ROOM, ME, [handshake('0xa', ME, 1)])).toBe(false);
    expect(evaluateContactEvents(ROOM, ME, [contact('0xa', 1)])).toBe(false);
    expect(get(notificationsUnseen)).toBe(false);
  });

  it('the two legs OR into one dot — a leg without events never stomps another leg', () => {
    evaluateHandshakeEvents(ROOM, ME, [handshake('0xa', ME, 2)]);
    expect(get(notificationsUnseen)).toBe(true);
    // a contacts tick without newer rows must not clear the handshake leg
    evaluateContactEvents(ROOM, ME, [contact('0xb', 90)]);
    expect(get(notificationsUnseen)).toBe(true);
    // and the reverse order holds too (the contacts leg survives a tick)
    markNotificationsSeen(ROOM, ME, 0);
    evaluateContactEvents(ROOM, ME, [contact('0xc', 1)]);
    expect(get(notificationsUnseen)).toBe(true);
    evaluateHandshakeEvents(ROOM, ME, [handshake('0xb', '0xc', 90)]);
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

  it.each([['handshake'], ['contact']])(
    'the %s leg stays persona-scoped (no leak across markers)',
    (kind) => {
      if (kind === 'handshake') {
        evaluateHandshakeEvents(ROOM, ME, [handshake('0xa', ME, 5)]);
        evaluateHandshakeEvents('0xother', '0xother', [handshake('0xa', '0xother', 90)]);
        expect(hasNewerIncomingHandshake(
          [handshake('0xa', ME, 5)],
          '0xother'
        )).toBe(false);
      } else {
        evaluateContactEvents(ROOM, ME, [contact('0xa', 5)]);
        evaluateContactEvents('0xother', '0xother', [contact('0xa', 90)]);
        expect(getNotificationsSeen(ROOM, ME)).toBe(0);
      }
    }
  );
});

describe('notifications store — feed projection (deriveFeedItems, §4.42.A two kinds, cap 50)', () => {
  it('merges handshake + contact newest-first (G1) — NO dialog items exist', () => {
    const items = deriveFeedItems({
      me: ME,
      handshakes: [handshake('0xa', ME, 30)],
      contacts: [contact('0xb', 20)]
    });
    expect(items.map((item) => item.kind)).toEqual(['contact', 'handshake']);
    expect(items[0]).toMatchObject({ kind: 'contact', from: '0xb' });
    expect(items[1]).toMatchObject({ kind: 'handshake', sender: '0xa' });
  });

  it.each([
    ['an incoming handshake yields one handshake item', 'handshake'],
    ['a shared contact yields one contact item', 'contact']
  ])('%s', (_label, kind) => {
    const items =
      kind === 'handshake'
        ? deriveFeedItems({ me: ME, handshakes: [handshake('0xa', ME, 30)], contacts: [] })
        : deriveFeedItems({ me: ME, handshakes: [], contacts: [contact('0xa', 30)] });
    expect(items).toHaveLength(1);
    expect(items[0]?.kind).toBe(kind);
  });

  it('a mutual pair yields NO item at all (the handshake is not pending; no dialog item replaces it, §4.42.A)', () => {
    const mutual: Handshake[] = [handshake('0xa', ME, 30), handshake(ME, '0xa', 20)];
    const items = deriveFeedItems({ me: ME, handshakes: mutual, contacts: [] });
    expect(items).toHaveLength(0);
  });

  it('outgoing handshakes create no items (§4.40.G)', () => {
    const items = deriveFeedItems({
      me: ME,
      handshakes: [handshake(ME, '0xa', 30)],
      contacts: []
    });
    expect(items).toHaveLength(0);
  });

  it('caps at the newest 50 items (G1)', () => {
    expect(FEED_CAP).toBe(50);
    const manyContacts = Array.from({ length: 60 }, (_, i) => contact(`0x${i}`, i + 1));
    const items = deriveFeedItems({ me: ME, handshakes: [], contacts: manyContacts });
    expect(items).toHaveLength(50);
    // the NEWEST 50 — the oldest (60 min) rows fall off
    expect(items.map((item) => (item.kind === 'contact' ? item.from : ''))).not.toContain('0x59');
    expect(items.map((item) => (item.kind === 'contact' ? item.from : ''))).toContain('0x0');
  });

  it('one incoming item per sender (the newest wins)', () => {
    const items = deriveFeedItems({
      me: ME,
      handshakes: [handshake('0xa', ME, 30), handshake('0xa', ME, 5)],
      contacts: []
    });
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ kind: 'handshake', sender: '0xa', createdAt: minutesAgo(5) });
  });
});
