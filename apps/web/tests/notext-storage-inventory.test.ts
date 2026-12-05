/** The notext storage-key inventory (TZ §I4, ARCHITECTURE §6/§7): the
 * notext.* localStorage family is EXACTLY `notext.session`,
 * `notext.agentToken.<agentId>`, `notext.activeAgent` and
 * `notext.onboarded.<agentId>` (DESIGN §13.6c — the first-session
 * onboarding flag, owner 2026-12-05) — nothing else. Every write goes
 * through its owning module (agentTokens.ts / activeAgent.ts /
 * onboarding.ts); the test exercises all four modules and pins the
 * family. Disjoint from the bleak `bleak.*` keys. */
import { beforeEach, describe, expect, it } from 'vitest';
import { get } from 'svelte/store';
import {
  clearAgentToken,
  clearSessionToken,
  getAgentToken,
  saveAgentToken,
  storeSessionToken
} from '../src/lib/notext/agentTokens';
import {
  activeAgent,
  clearActiveAgent,
  initActiveAgent,
  setActiveAgent
} from '../src/lib/notext/activeAgent';
import { clearOnboarded, isOnboarded, markOnboarded } from '../src/lib/notext/onboarding';

const a2u = (): string => `a2u_${'x'.repeat(43)}`;
const a2h = (): string => `a2h_${'x'.repeat(43)}`;

function storageKeys(): string[] {
  const keys: string[] = [];
  for (let i = 0; i < localStorage.length; i += 1) {
    const key = localStorage.key(i);
    if (key !== null) keys.push(key);
  }
  return keys.sort();
}

beforeEach(() => {
  localStorage.clear();
  activeAgent.set(null);
});

describe('notext storage-key inventory (TZ §I4 — the family is exactly these keys)', () => {
  it('writing all four stores yields exactly notext.session / notext.agentToken.* / notext.activeAgent / notext.onboarded.*', () => {
    expect(storeSessionToken(a2u())).toBe(true);
    expect(saveAgentToken('a1', a2h())).toBe(true);
    setActiveAgent('a1');
    markOnboarded('a1');
    expect(storageKeys().filter((k) => k.startsWith('notext.'))).toEqual([
      'notext.activeAgent',
      'notext.agentToken.a1',
      'notext.onboarded.a1',
      'notext.session'
    ]);
  });

  it('the onboarding flag round-trips through its owning module (DESIGN §13.6c)', () => {
    expect(isOnboarded('a2')).toBe(false);
    markOnboarded('a2');
    expect(isOnboarded('a2')).toBe(true);
    expect(localStorage.getItem('notext.onboarded.a2')).toBe('1');
    clearOnboarded('a2');
    expect(isOnboarded('a2')).toBe(false);
    expect(localStorage.getItem('notext.onboarded.a2')).toBeNull();
  });

  it('the family carries NOTHING else — a foreign notext.* key is the only one present when unused', () => {
    // no notext module has written: the family is empty; an unrelated
    // bleak.* key stays untouched and disjoint
    localStorage.setItem('bleak.identity', '{}');
    setActiveAgent('a1');
    expect(storageKeys()).toEqual(['bleak.identity', 'notext.activeAgent']);
  });

  it('clearing all four leaves no notext.* keys behind', () => {
    storeSessionToken(a2u());
    saveAgentToken('a1', a2h());
    setActiveAgent('a1');
    markOnboarded('a1');
    clearSessionToken();
    clearAgentToken('a1');
    clearActiveAgent();
    clearOnboarded('a1');
    expect(storageKeys().filter((k) => k.startsWith('notext.'))).toEqual([]);
  });
});

describe('activeAgent store (TZ §I4 — persisted selection, cleared on logout/delete)', () => {
  it('setActiveAgent persists to localStorage[notext.activeAgent] and updates the store', () => {
    setActiveAgent('agent-1');
    expect(get(activeAgent)).toBe('agent-1');
    expect(localStorage.getItem('notext.activeAgent')).toBe('agent-1');
  });

  it('initActiveAgent adopts the persisted id (and tolerates junk/empty)', () => {
    localStorage.setItem('notext.activeAgent', 'agent-2');
    initActiveAgent();
    expect(get(activeAgent)).toBe('agent-2');
    localStorage.setItem('notext.activeAgent', '');
    initActiveAgent();
    expect(get(activeAgent)).toBeNull();
  });

  it('clearActiveAgent wipes the key and the store (the logout / agent-delete path)', () => {
    setActiveAgent('agent-1');
    clearActiveAgent();
    expect(get(activeAgent)).toBeNull();
    expect(localStorage.getItem('notext.activeAgent')).toBeNull();
  });

  it('reads never throw when storage is unavailable (graceful degradation)', () => {
    const original = Object.getOwnPropertyDescriptor(window, 'localStorage');
    try {
      Object.defineProperty(window, 'localStorage', {
        configurable: true,
        get(): Storage {
          throw new Error('blocked');
        }
      });
      initActiveAgent();
      expect(get(activeAgent)).toBeNull();
      setActiveAgent('agent-3');
      expect(get(activeAgent)).toBe('agent-3'); // in-memory choice survives
      clearActiveAgent();
      expect(get(activeAgent)).toBeNull();
    } finally {
      if (original) Object.defineProperty(window, 'localStorage', original);
    }
  });
});

describe('agent-token custody roundtrip through the owning module (TZ §I4)', () => {
  it('save → read → clear leaves nothing', () => {
    expect(saveAgentToken('a9', a2h())).toBe(true);
    expect(getAgentToken('a9')).toBe(a2h());
    clearAgentToken('a9');
    expect(getAgentToken('a9')).toBeNull();
  });
});
