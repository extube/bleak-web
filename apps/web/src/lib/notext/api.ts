/**
 * The notext-node client singleton for the harness (ARCHITECTURE §4-notext).
 *
 * Same-origin default (`API_BASE = ''`): the Vite dev server proxies `/api`
 * and `/a2a` to notext-node; production is same-origin behind the reverse
 * proxy. NO client-side mock transport — every endpoint is the real hub in
 * every mode; only the GitHub AUTH step is simulated in DEV via the hub's
 * env-gated `POST /api/auth/dev-login` (owner directive 2026-12-03).
 */
import { NotextClient } from '@bleak/api-client/notext';
import { API_BASE } from '#lib/config';

export const notext: NotextClient = new NotextClient({
  baseUrl: API_BASE
});
