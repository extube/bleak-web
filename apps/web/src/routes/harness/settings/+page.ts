import { redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';

/**
 * /harness/settings — LEGACY (owner directive 2026-12-21): the settings
 * live in the /profile hub now. Every link into this route lands on
 * /profile (the sidebar's Settings button is gone).
 */
export function load(): never {
  redirect(308, resolve('/profile'));
}
