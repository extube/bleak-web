/** notext flags (Concept §3 + owner directive 2026-12-03): product default,
 * legacy-route gating table, MODE resolution + the DEV_LOGIN derivation. */
import { describe, expect, it } from 'vitest';
import { DEV_LOGIN, MODE, PRODUCT, isDevLogin, isLegacyRoute, resolveMode } from '../src/lib/notext/flags';

describe('notext flags', () => {
  it('default product is notext', () => {
    expect(PRODUCT).toBe('notext');
  });

  it('resolveMode: PUBLIC_NODE_ENV wins, case-insensitive; VITE_NODE_ENV next', () => {
    expect(resolveMode('stage', 'prod', true)).toBe('STAGE');
    expect(resolveMode(undefined, 'prod', true)).toBe('PROD');
    expect(resolveMode('dev', undefined, false)).toBe('DEV');
    expect(resolveMode('DEV', undefined, false)).toBe('DEV');
  });

  it('resolveMode fallback: unset → DEV on the dev server, PROD on a build', () => {
    expect(resolveMode(undefined, undefined, true)).toBe('DEV');
    expect(resolveMode(undefined, undefined, false)).toBe('PROD');
    // garbage values fall through to the same fallback
    expect(resolveMode('nonsense', undefined, true)).toBe('DEV');
  });

  it('MODE defaults in this (dev-server) test runtime; DEV_LOGIN derived', () => {
    expect(MODE).toBe('DEV');
    expect(DEV_LOGIN).toBe(true);
  });

  it('isDevLogin: true only in DEV', () => {
    expect(isDevLogin('DEV')).toBe(true);
    expect(isDevLogin('STAGE')).toBe(false);
    expect(isDevLogin('PROD')).toBe(false);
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
