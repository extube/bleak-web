/** notext flags (Concept §3/§7): product default, legacy-route gating table,
 * mocks flag default. */
import { describe, expect, it } from 'vitest';
import { PRODUCT, API_MOCKS, isLegacyRoute } from '../src/lib/notext/flags';

describe('notext flags', () => {
  it('defaults: PRODUCT=notext, API_MOCKS=false (Concept §7 — real API default)', () => {
    expect(PRODUCT).toBe('notext');
    expect(API_MOCKS).toBe(false);
  });

  it('gates exactly the legacy bleak routes (exact or /-prefixed)', () => {
    for (const path of [
      '/chats',
      '/chats/0xabc',
      '/host',
      '/host/0xroom',
      '/room',
      '/invite',
      '/invite/123456',
      '/invite/123456/create',
      '/profile',
      '/profile/settings',
      '/notifications'
    ]) {
      expect(isLegacyRoute(path), path).toBe(true);
    }
  });

  it('does NOT gate the new product routes (or near-miss prefixes)', () => {
    for (const path of [
      '/',
      '/login',
      '/harness',
      '/harness/register',
      '/harness/agents',
      '/harness/settings',
      '/harness/token',
      '/rooms', // /room must not swallow it
      '/hostile', // /host must not swallow it
      '/chatsy'
    ]) {
      expect(isLegacyRoute(path), path).toBe(false);
    }
  });
});
