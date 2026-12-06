import { redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';

/**
 * /harness/register → /record (DESIGN §18.6f — owner §17.6.4 housekeeping
 * default, disclosed): the register implementation MOVED to the top-level
 * /record route (outside the harness shell). This stub keeps old links and
 * bookmarks alive: a universal `load` throwing a 307 (temporary — the
 * method/semantics stay neutral) to the resolve()-ed /record. SPA- and
 * SSR-safe; the page renders nothing — the load always redirects.
 */
export function load(): never {
  redirect(307, resolve('/record'));
}
