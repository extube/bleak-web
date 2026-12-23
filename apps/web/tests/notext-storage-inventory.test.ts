/** The notext storage-key inventory (TZ §I4, ARCHITECTURE §6/§7): the
 * notext.* localStorage family is EXACTLY `notext.session`,
 * `notext.agentToken.<agentId>`, `notext.activeAgent`,
 * `notext.sidebar` and `notext.registerDraft` (DESIGN §18.6b — the /record
 * draft custody) plus the per-user `notext.introSeen.<userId>` flag
 * (DESIGN §22.6 — the /harness/intro first-run flag, introSeen.ts). The pass-1 `notext.onboarded.<agentId>`
 * onboarding flag is RETIRED (DESIGN §14.4.1/§14.6 — the module and its
 * key are gone). Every write goes through its owning module
 * (agentTokens.ts / activeAgent.ts / sidebar.ts); the test exercises all
 * modules and pins the family. Disjoint from the bleak `bleak.*` keys. */
import { beforeEach, describe, expect, it } from 'vitest';
import { get } from 'svelte/store';
import {
  clearAgentToken,
  clearSessionToken,
  getAgentToken,
  getAgentTokenPair,
  saveAgentToken,
  saveAgentTokenPair,
  storeSessionToken
} from '../src/lib/notext/agentTokens';
import {
  activeAgent,
  clearActiveAgent,
  initActiveAgent,
  setActiveAgent
} from '../src/lib/notext/activeAgent';
import { readSidebarPref, writeSidebarPref } from '../src/lib/notext/sidebar';
import { saveRegisterDraft } from '../src/lib/notext/registerDraft';
import { markIntroSeen } from '../src/lib/notext/introSeen';
import { seedRegistry, seedTranscript, clearDialogStore } from '../src/lib/notext/dialogStore';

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
  clearDialogStore(); // the dialogStore mirror must not leak between tests
  activeAgent.set(null);
});

describe('notext storage-key inventory (TZ §I4 — the family is exactly these keys)', () => {
  it('writing all the stores yields exactly notext.session / notext.agentToken.* / notext.activeAgent / notext.sidebar / notext.registerDraft / notext.introSeen.* / the client-owned dialog custody (§18.6b added the draft custody; §22.6 added the per-user intro flag; owner directive 2026-12-20 added the per-agent notext.ask.dialogs.v1.* + notext.ask.transcripts.v1.* pair)', () => {
    expect(storeSessionToken(a2u())).toBe(true);
    expect(saveAgentToken('a1', a2h())).toBe(true);
    setActiveAgent('a1');
    writeSidebarPref('open');
    saveRegisterDraft({ slug: 'ada', name: '', files: { 'SOUL.md': null, 'SKILL.md': null, 'IDENTITY.md': null, 'ABOUT.md': null } });
    markIntroSeen('u1');
    // the client-owned dialog custody (dialogStore, versioned v1 keys)
    seedRegistry({ id: 'a1', slug: 'ada' }, [{ contextId: 'c1', createdAt: 1, lastActivity: 2 }]);
    seedTranscript({ id: 'a1', slug: 'ada' }, 'c1', [{ role: 'user', text: 'q', at: 1 }]);
    expect(storageKeys().filter((k) => k.startsWith('notext.'))).toEqual([
      'notext.activeAgent',
      'notext.agentToken.a1',
      'notext.ask.dialogs.v1.a1',
      'notext.ask.transcripts.v1.a1',
      'notext.introSeen.u1',
      'notext.registerDraft',
      'notext.session',
      'notext.sidebar'
    ]);
  });

  it('the retired onboarding flag is GONE: the notext.onboarded.* key is never written by any module (DESIGN §14.4.1)', () => {
    storeSessionToken(a2u());
    saveAgentToken('a1', a2h());
    setActiveAgent('a1');
    writeSidebarPref('closed');
    expect(readSidebarPref()).toBe('closed');
    expect(storageKeys().filter((k) => k.startsWith('notext.onboarded'))).toEqual([]);
  });

  it('the family carries NOTHING else — a foreign notext.* key is the only one present when unused', () => {
    // no notext module has written: the family is empty; an unrelated
    // bleak.* key stays untouched and disjoint
    localStorage.setItem('bleak.identity', '{}');
    setActiveAgent('a1');
    expect(storageKeys()).toEqual(['bleak.identity', 'notext.activeAgent']);
  });

  it('clearing all leaves no notext.* keys behind (the sidebar key is desktop-session-local and out of scope here)', () => {
    storeSessionToken(a2u());
    saveAgentToken('a1', a2h());
    setActiveAgent('a1');
    clearSessionToken();
    clearAgentToken('a1');
    clearActiveAgent();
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

describe('agent-token custody roundtrip through the owning module (TZ §I4; §26.3 pair)', () => {
  it('save → read → clear leaves nothing', () => {
    expect(saveAgentToken('a9', a2h())).toBe(true);
    expect(getAgentToken('a9')).toBe(a2h());
    clearAgentToken('a9');
    expect(getAgentToken('a9')).toBeNull();
  });

  it('the FULL pair roundtrips (§26.3): the minted pair saves + reads + clears; the family key set is unchanged', () => {
    expect(saveAgentTokenPair('a9', { token: a2h(), id: 'tok_9' })).toBe(true);
    expect(getAgentTokenPair('a9')).toEqual({ token: a2h(), id: 'tok_9' });
    expect(getAgentToken('a9')).toBe(a2h());
    // the inventory: still EXACTLY the one agentToken key (the pair is
    // the value — no extra keys ever appear)
    expect(storageKeys().filter((k) => k.startsWith('notext.agentToken'))).toEqual([
      'notext.agentToken.a9'
    ]);
    clearAgentToken('a9');
    expect(getAgentTokenPair('a9')).toBeNull();
  });
});
