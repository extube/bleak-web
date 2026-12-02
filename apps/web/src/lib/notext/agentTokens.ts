/**
 * Agent-token custody in the browser (Concept §2.3 / §5 token discipline).
 *
 * One localStorage key per agent: `notext.agentToken.<agentId>` — the
 * `a2h_` token that unlocks the agent's OWN API surface (chats, files,
 * profiles) and nothing else. Saved automatically at registration/renew,
 * restorable by paste in Settings, clearable ("forget from this browser").
 *
 * Discipline: tokens never logged, never in URLs, validated for the
 * `a2h_<43 base64url chars>` shape before save; the only place this key
 * family is written is this module (storage-inventory rule).
 */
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

export function getAgentToken(agentId: string): string | null {
  try {
    const value = localStorage.getItem(agentTokenKey(agentId));
    return value !== null && AGENT_TOKEN_RE.test(value) ? value : null;
  } catch {
    return null;
  }
}

/** Validates the shape first — a malformed paste is refused silently
 * (the Settings UI surfaces its own validation message). */
export function saveAgentToken(agentId: string, token: string): boolean {
  if (!AGENT_TOKEN_RE.test(token)) return false;
  try {
    localStorage.setItem(agentTokenKey(agentId), token);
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
