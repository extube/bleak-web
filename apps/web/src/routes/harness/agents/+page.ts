import { redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';

/**
 * /harness/agents — LEGACY (owner directive 2026-12-21): the agent
 * management lives in the /profile hub now. Every link into this route
 * lands on /profile/agent (the sidebar's Agents button is gone).
 */
export function load(): never {
  redirect(308, resolve('/profile/agent'));
}
