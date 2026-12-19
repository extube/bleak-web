import { redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';

/**
 * /harness/intro → /harness (DESIGN §22.11 — owner §12.z / Concept §23):
 * the intro flow is DISABLED — the route is unreachable. Any direct visit
 * (old bookmark, deep link) gets a 307 (temporary — the intro may be
 * rebuilt later, its own method/semantics stay neutral) to the harness.
 * The +page.svelte component stays in the repo untouched/inert for the
 * future rebuild — the load always redirects, the page renders nothing.
 * SPA- and SSR-safe; the /record stub pattern (§18.6f) repeated.
 */
export function load(): never {
  redirect(307, resolve('/harness'));
}
