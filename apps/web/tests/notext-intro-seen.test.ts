/**
 * introSeen custody-module unit tests (DESIGN §22.6, Concept §21.6): the
 * per-user `notext.introSeen.<userId>` = '1' flag — the ONLY writer is
 * this module (the storage-inventory sweep rule, pinned in
 * notext-storage-inventory.test.ts + sweep.test.ts); the intro page's
 * skip button and the finale's "Start chatting" WRITE it. §22.11 (owner
 * §12.z / Concept §23) DISABLED the intro funnel: the pass-8 layout-boot
 * reader is GONE (no navigation consumer — the module is kept inert
 * custody for the future rebuild), but the write custody rules are
 * unchanged. Best-effort try/catch — storage failures never block the
 * app.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import {
  INTRO_SEEN_KEY_PREFIX,
  hasSeenIntro,
  introSeenKey,
  markIntroSeen
} from '../src/lib/notext/introSeen';

beforeEach(() => {
  localStorage.clear();
});

describe('introSeen (DESIGN §22.6 — the per-user first-run flag)', () => {
  it('the key is notext.introSeen.<userId> (per-user: a shared browser does not re-trap the same user)', () => {
    expect(INTRO_SEEN_KEY_PREFIX).toBe('notext.introSeen.');
    expect(introSeenKey('u1')).toBe('notext.introSeen.u1');
    expect(introSeenKey('a2u_octo')).toBe('notext.introSeen.a2u_octo');
  });

  it('an absent flag reads NOT seen (the intro re-shows)', () => {
    expect(hasSeenIntro('u1')).toBe(false);
  });

  it('markIntroSeen writes exactly "1" and the flag reads seen', () => {
    markIntroSeen('u1');
    expect(localStorage.getItem('notext.introSeen.u1')).toBe('1');
    expect(hasSeenIntro('u1')).toBe(true);
  });

  it('the flag is PER-USER: marking u1 leaves u2 unseen (the logout/login cycle)', () => {
    markIntroSeen('u1');
    expect(hasSeenIntro('u1')).toBe(true);
    expect(hasSeenIntro('u2')).toBe(false);
  });

  it('a foreign value is NOT "seen" (only the exact "1" counts)', () => {
    localStorage.setItem('notext.introSeen.u1', 'true');
    expect(hasSeenIntro('u1')).toBe(false);
    localStorage.setItem('notext.introSeen.u1', '');
    expect(hasSeenIntro('u1')).toBe(false);
  });

  it('storage failures never throw: a failed read = NOT seen (the intro re-shows — the safe direction)', () => {
    const original = Object.getOwnPropertyDescriptor(window, 'localStorage');
    try {
      Object.defineProperty(window, 'localStorage', {
        configurable: true,
        get(): Storage {
          throw new Error('blocked');
        }
      });
      expect(() => markIntroSeen('u1')).not.toThrow();
      expect(hasSeenIntro('u1')).toBe(false);
    } finally {
      if (original) Object.defineProperty(window, 'localStorage', original);
    }
  });

  it('a failed write is swallowed (the flag stays absent — the intro re-shows next entry)', () => {
    const descriptor = Object.getOwnPropertyDescriptor(window, 'localStorage');
    const real = window.localStorage;
    const blockedWrite = {
      getItem: (key: string): string | null => real.getItem(key),
      setItem: (): void => {
        throw new Error('quota');
      },
      removeItem: (key: string): void => real.removeItem(key),
      clear: (): void => real.clear(),
      key: (index: number): string | null => real.key(index),
      get length(): number {
        return real.length;
      }
    };
    try {
      Object.defineProperty(window, 'localStorage', {
        configurable: true,
        get: () => blockedWrite
      });
      expect(() => markIntroSeen('u1')).not.toThrow();
      expect(hasSeenIntro('u1')).toBe(false);
    } finally {
      if (descriptor) Object.defineProperty(window, 'localStorage', descriptor);
    }
  });
});
