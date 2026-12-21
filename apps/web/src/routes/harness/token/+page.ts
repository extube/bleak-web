import { redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';

/**
 * /harness/token — LEGACY (owner directive 2026-12-21): token
 * management lives in the /profile hub now (the /harness/settings twin
 * is gone with it). The deep link lands on /profile/account/tokens.
 */
export function load(): never {
  redirect(308, resolve('/profile/account/tokens'));
}
