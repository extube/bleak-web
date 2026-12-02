/**
 * The notext-node client singleton for the harness (ARCHITECTURE §4-notext).
 *
 * Same-origin default (`API_BASE = ''`): the Vite dev server proxies `/api`
 * and `/a2a` to notext-node; production is same-origin behind the reverse
 * proxy. `PUBLIC_API_MOCKS=1` swaps the transport for the in-repo mock
 * (§9 methods only — a dev/offline fallback, Concept §7).
 */
import { NotextClient, createMockNotextFetch } from '@bleak/api-client/notext';
import { API_BASE } from '#lib/config';
import { API_MOCKS } from './flags';

export const notext: NotextClient = new NotextClient({
  baseUrl: API_BASE,
  ...(API_MOCKS ? { fetch: createMockNotextFetch() } : {})
});
