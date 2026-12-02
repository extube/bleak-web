/**
 * Error handling for the notext-node client.
 *
 * notext-node error bodies are `{error: {code, message}}` (e.g. 409
 * `agent_limit`, 409 `reserved_slug` / `slug_cooldown` / `conflict`, 400
 * `invalid_slug`, 401 `unauthorized`) — different from the bleak-node plain
 * text bodies, hence a dedicated error type in its own module (no name
 * collisions with the bleak errors, same shape philosophy).
 */
export class NotextApiError extends Error {
  readonly status: number;
  /** The server error code (e.g. "agent_limit", "slug_cooldown"). */
  readonly code: string;
  readonly endpoint: string;

  constructor(status: number, code: string, endpoint: string, message: string) {
    super(`notext-node ${status} (${code}) on ${endpoint}: ${message}`);
    this.name = 'NotextApiError';
    this.status = status;
    this.code = code;
    this.endpoint = endpoint;
  }
}

/** Network-level failure (hub unreachable). */
export class NotextNetworkError extends Error {
  readonly endpoint: string;

  constructor(endpoint: string, cause: unknown) {
    super(`notext-node unreachable on ${endpoint}`);
    this.name = 'NotextNetworkError';
    this.endpoint = endpoint;
    this.cause = cause;
  }
}
