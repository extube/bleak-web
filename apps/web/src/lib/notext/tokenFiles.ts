/**
 * Token file portability (Concept §17.3 / DESIGN §18.3): pure helpers for
 * the browser-local Export/Import of the agent token — the file-based
 * successor of the removed paste field. Export downloads the RAW token as
 * `a2h_<agent-slug>-<Date.now() ms>.txt` (an explicit owner decision, the
 * §12.u override — the download is browser-local, no network call; the
 * token is never logged, never in URLs); Import reads a picked .txt file,
 * TRIMS the text and validates it with the SAME client-side shape rule the
 * paste field used (agentTokens.AGENT_TOKEN_RE).
 *
 * Custody rule: this module touches NO storage and NO network — the token
 * is read/written only through agentTokens.ts (the sole `notext.*` writer
 * for the agent-token family; the storage-inventory sweep pins that).
 */
import { AGENT_TOKEN_RE } from './agentTokens';

/**
 * The export filename: EXACTLY `a2h_<agent-slug>-<ms>.txt` (DESIGN §18.3a —
 * `<agent-name>` = the agent's SLUG, the address label the subdomain and
 * the bundle filename use; the date = Date.now() in milliseconds at click
 * time, e.g. `a2h_ada-1765000000000.txt`).
 */
export function tokenFileName(slug: string, nowMs: number = Date.now()): string {
  return `a2h_${slug}-${nowMs}.txt`;
}

/**
 * The custody-pair export filename (§26.3.2, the §17.3 format): EXACTLY
 * `a2u_<slug>.txt` — the file carries the stored pair's a2h_ token
 * plaintext ONLY (the same shape readImportedToken accepts back).
 */
export function exportTokenFileName(slug: string): string {
  return `a2u_${slug}.txt`;
}

/**
 * Import validation: trim the picked file's text, then apply the SAME
 * client-side shape rule the former paste field used (AGENT_TOKEN_RE —
 * saveAgentToken's own check). Returns the clean token, or null when the
 * file does not carry a valid agent token (nothing is ever written then).
 */
export function readImportedToken(text: string): string | null {
  const token = text.trim();
  return AGENT_TOKEN_RE.test(token) ? token : null;
}
