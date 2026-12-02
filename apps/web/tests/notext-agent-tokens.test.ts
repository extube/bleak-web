/** Agent/session token custody (Concept §2.3/§5): one namespaced localStorage
 * key per agent token, shape validation, clear-on-demand; the session
 * fallback key under `notext.session`. Tokens are never logged — the
 * storage inventory is the enforceable custody rule. */
import { beforeEach, describe, expect, it } from 'vitest';
import {
  AGENT_TOKEN_RE,
  clearAgentToken,
  clearSessionToken,
  getAgentToken,
  maskAgentLine,
  readStoredSessionToken,
  saveAgentToken,
  storeSessionToken
} from '../src/lib/notext/agentTokens';

const a2h = (suffix = 'abcdefghij'): string => `a2h_${suffix}${'x'.repeat(40)}`;
const a2u = (suffix = 'abcdefghij'): string => `a2u_${suffix}${'x'.repeat(40)}`;

beforeEach(() => {
  localStorage.clear();
});

describe('agent token storage', () => {
  it('saves + reads under notext.agentToken.<agentId>', () => {
    expect(saveAgentToken('a1', a2h())).toBe(true);
    expect(getAgentToken('a1')).toBe(a2h());
    expect(localStorage.getItem('notext.agentToken.a1')).toBe(a2h());
  });

  it('refuses malformed tokens (wrong prefix / too short / junk)', () => {
    expect(saveAgentToken('a1', 'sk-1234567890')).toBe(false);
    expect(saveAgentToken('a1', 'a2h_short')).toBe(false);
    expect(saveAgentToken('a1', 'a2h_!!!not-bas64url!!!')).toBe(false);
    expect(getAgentToken('a1')).toBeNull();
  });

  it('the key is per-agent — two agents never share a token', () => {
    saveAgentToken('a1', a2h('one'));
    saveAgentToken('a2', a2h('two'));
    expect(getAgentToken('a1')).not.toBe(getAgentToken('a2'));
    expect(localStorage.getItem('notext.agentToken.a1')).toMatch(/^a2h_one/);
    expect(localStorage.getItem('notext.agentToken.a2')).toMatch(/^a2h_two/);
  });

  it('clear ("forget from this browser") removes the key only', () => {
    saveAgentToken('a1', a2h());
    saveAgentToken('a2', a2h());
    clearAgentToken('a1');
    expect(getAgentToken('a1')).toBeNull();
    expect(getAgentToken('a2')).not.toBeNull();
  });

  it('the token regex matches the server shape a2h_ + base64url', () => {
    expect(AGENT_TOKEN_RE.test('a2h_abcdefghijklmnopqrstuvwxyzABCDEFGH0123456789-_')).toBe(true);
    expect(AGENT_TOKEN_RE.test('a2u_abcdefghijklmnopqrstuvwxyzABCDEF')).toBe(false);
  });
});

describe('the masked display line (DESIGN §4.6, TZ §8.5)', () => {
  it('is a2h_ + fixed dots ONLY — no token characters, no real length', () => {
    const masked = maskAgentLine();
    expect(masked).toBe(`a2h_${'•'.repeat(16)}`);
    expect(masked).toMatch(/^a2h_•+$/);
    // token-independent: a stored value (even a different length) cannot
    // influence the display
    saveAgentToken('m1', 'a2h_oneLENGTHtoken');
    saveAgentToken('m2', 'a2h_aVeryVeryVeryLongTokenValue1234567890');
    expect(maskAgentLine()).toBe(masked);
    expect(getAgentToken('m1')).not.toBeNull();
  });
});

describe('session fallback token storage', () => {
  it('stores only a2u_-shaped tokens under notext.session', () => {
    expect(storeSessionToken(a2u())).toBe(true);
    expect(readStoredSessionToken()).toBe(a2u());
    // invalid shapes are refused and never clobber the stored token
    expect(storeSessionToken(a2h())).toBe(false);
    expect(storeSessionToken('garbage')).toBe(false);
    expect(localStorage.getItem('notext.session')).toBe(a2u());
  });

  it('clearSessionToken removes the key', () => {
    storeSessionToken(a2u());
    clearSessionToken();
    expect(readStoredSessionToken()).toBeNull();
  });

  it('the custody inventory: only notext.* keys exist after both stores write', () => {
    storeSessionToken(a2u());
    saveAgentToken('a1', a2h());
    const keys = Object.keys(localStorage).sort();
    expect(keys).toEqual(['notext.agentToken.a1', 'notext.session']);
  });
});
