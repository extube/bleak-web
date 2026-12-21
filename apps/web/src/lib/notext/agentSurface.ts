/**
 * The agent-surface helpers shared by the /profile agent pages (owner
 * directive 2026-12-21): the exact pure helpers the old agents page
 * carried inline — the §13.1.1 user-file filter, the structural API
 * error check, the human-message mapping and the token-failure
 * classifier. No state, no fetch (TZ §I3).
 */
import type { AgentFileMeta, NotextApiError } from '@bleak/api-client/notext';
import { get } from 'svelte/store';
import { locale, translate, type MessageKey } from '#lib/i18n/locale';

/**
 * §13.1.1 (pinned): a file is a system prompt iff kind === 'system'.
 * The list renders only identity | soul | skill | custom rows; the
 * defensive secondary check hides a `prompts/system-*.md` row even if
 * a future seed changed its kind.
 */
const SYSTEM_PATH_RE = /^prompts\/system-.*\.md$/;

export function userFileMetas(listing: AgentFileMeta[]): AgentFileMeta[] {
  return listing.filter((meta) => meta.kind !== 'system' && !SYSTEM_PATH_RE.test(meta.path));
}

/** The structural API error check (no instanceof coupling). */
export function isApiError(error: unknown): error is NotextApiError {
  return (
    error instanceof Error &&
    error.name === 'NotextApiError' &&
    typeof (error as NotextApiError).status === 'number' &&
    typeof (error as NotextApiError).code === 'string'
  );
}

export function apiCode(error: unknown): string | null {
  return isApiError(error) ? error.code : null;
}

/**
 * The server's human message verbatim: NotextApiError composes
 * `notext-node <status> (<code>) on <endpoint>: <message>` — strip the
 * transport prefix so only the server's own text is shown.
 */
export function humanMessage(error: unknown): string {
  if (!isApiError(error)) return translate(get(locale), 'nt.common.error.generic' as MessageKey);
  const prefix = `notext-node ${error.status} (${error.code}) on ${error.endpoint}: `;
  return error.message.startsWith(prefix) ? error.message.slice(prefix.length) : error.message;
}

/** The token-failure classifier: 401 → invalid, 403 → suspended,
 * anything else → null (not a token problem). */
export function tokenFailure(error: unknown): 'invalid' | 'suspended' | null {
  if (!isApiError(error)) return null;
  if (error.status === 401) return 'invalid';
  if (error.status === 403) return 'suspended';
  return null;
}
