/**
 * Agent-token custody in the browser (Concept §2.3 / §5 token discipline;
 * §26.3 — the ONE {token, id} pair per agent).
 *
 * One localStorage key per agent: `notext.agentToken.<agentId>` — the
 * `a2h_` token that unlocks the agent's OWN API surface (chats, files,
 * profiles) and nothing else, stored as ONE JSON pair `{token, id}` (the
 * id is the server row's revoke handle; a legacy raw-plaintext value —
 * written before the pair shape — reads back as `{token, id: null}`).
 * Every save/import/mint REPLACES the old pair: exactly one saved pair
 * per agent, ever.
 *
 * Discipline: tokens never logged, never in URLs, validated for the
 * `a2h_<43 base64url chars>` shape before save; the only place this key
 * family is written is this module (storage-inventory rule).
 */

/** The custody pair: the a2h_ token + the server row's revoke handle
 * (null when unknown — legacy plaintext values, imported files). */
export interface AgentTokenPair {
  token: string;
  id: string | null;
}
import type { SessionResponse } from '@bleak/api-client/notext';

const AGENT_TOKEN_PREFIX = 'notext.agentToken.';

/** The server's token shape: `a2h_` + base64url chars (43 in production —
 * the same generator as the session `a2u_` tokens; the length floor is
 * relaxed so the mock transport's fake tokens validate too). */
export const AGENT_TOKEN_RE = /^a2h_[A-Za-z0-9_-]{8,}$/;

/** The session-token shape (`a2u_`), validated before the localStorage
 * fallback is written (the httpOnly cookie is preferred, Concept §9.1). */
export const SESSION_TOKEN_RE = /^a2u_[A-Za-z0-9_-]{8,}$/;

/**
 * The masked display line (DESIGN §4.6): `a2h_` + fixed dots ONLY — never
 * a token character, never the real length (custody: masked by default,
 * TZ §I4). Pure and token-independent so the masked row cannot leak
 * anything about the stored value.
 */
export function maskAgentLine(): string {
  return `a2h_${'•'.repeat(16)}`;
}

export function agentTokenKey(agentId: string): string {
  return `${AGENT_TOKEN_PREFIX}${agentId}`;
}

/** Parses a stored raw value into the pair shape: JSON `{token, id}` —
 * or a legacy raw plaintext token (`{token, id: null}`). Anything that
 * does not carry a valid a2h_ token reads as absent. */
function parseStoredPair(value: string): AgentTokenPair | null {
  if (value.startsWith('{')) {
    try {
      const parsed = JSON.parse(value) as { token?: unknown; id?: unknown };
      if (typeof parsed.token !== 'string' || !AGENT_TOKEN_RE.test(parsed.token)) return null;
      if (parsed.id !== null && (typeof parsed.id !== 'string' || parsed.id.length === 0)) {
        return null;
      }
      return { token: parsed.token, id: parsed.id ?? null };
    } catch {
      return null;
    }
  }
  return AGENT_TOKEN_RE.test(value) ? { token: value, id: null } : null;
}

/** The custody pair (§26.3): the a2h_ token + the stored revoke handle
 * (null for legacy/imported values). */
export function getAgentTokenPair(agentId: string): AgentTokenPair | null {
  try {
    const value = localStorage.getItem(agentTokenKey(agentId));
    return value !== null ? parseStoredPair(value) : null;
  } catch {
    return null;
  }
}

/** The agent token only (the pair's token — every existing consumer). */
export function getAgentToken(agentId: string): string | null {
  return getAgentTokenPair(agentId)?.token ?? null;
}

/** Validates the shape first — a malformed paste is refused silently
 * (the Settings UI surfaces its own validation message). Saves the
 * legacy two-argument form: the token with an UNKNOWN id (`id: null`). */
export function saveAgentToken(agentId: string, token: string): boolean {
  return saveAgentTokenPair(agentId, { token, id: null });
}

/** Saves the FULL pair — every save/import/mint REPLACES the old pair
 * (exactly one saved pair per agent). The token must match the a2h_
 * shape; the id is the server row's revoke handle (or null). */
export function saveAgentTokenPair(agentId: string, pair: AgentTokenPair): boolean {
  if (!AGENT_TOKEN_RE.test(pair.token)) return false;
  if (pair.id !== null && (typeof pair.id !== 'string' || pair.id.length === 0)) return false;
  try {
    localStorage.setItem(
      agentTokenKey(agentId),
      JSON.stringify({ token: pair.token, id: pair.id })
    );
    return true;
  } catch {
    return false;
  }
}

export function clearAgentToken(agentId: string): void {
  try {
    localStorage.removeItem(agentTokenKey(agentId));
  } catch {
    /* storage unavailable — nothing to forget */
  }
}

/** Clears EVERY agent-token key (task 249 — the account-deletion local
 * cleanup: the browser forgets all stored pairs when the account is
 * gone). The owning module touches storage, per TZ §I4. */
export function clearAllAgentTokens(): void {
  try {
    const doomed: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key !== null && key.startsWith(AGENT_TOKEN_PREFIX)) doomed.push(key);
    }
    for (const key of doomed) localStorage.removeItem(key);
  } catch {
    /* storage unavailable — nothing to clear */
  }
}

/** The session fallback token lives under its own namespaced key
 * (`notext.session`) — written ONLY here, ONLY for `a2u_` tokens. */
const SESSION_KEY = 'notext.session';

export function readStoredSessionToken(): string | null {
  try {
    const value = localStorage.getItem(SESSION_KEY);
    return value !== null && SESSION_TOKEN_RE.test(value) ? value : null;
  } catch {
    return null;
  }
}

export function storeSessionToken(token: string): boolean {
  if (!SESSION_TOKEN_RE.test(token)) return false;
  try {
    localStorage.setItem(SESSION_KEY, token);
    return true;
  } catch {
    return false;
  }
}

export function clearSessionToken(): void {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    /* nothing to forget */
  }
}

/** True when the object carries the callback body shape (`{token, user}`). */
export function isSessionResponse(value: unknown): value is SessionResponse {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as { token?: unknown; user?: unknown };
  return (
    typeof candidate.token === 'string' &&
    SESSION_TOKEN_RE.test(candidate.token) &&
    typeof candidate.user === 'object' &&
    candidate.user !== null
  );
}
