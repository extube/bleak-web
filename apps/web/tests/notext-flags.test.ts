/** notext flags (Concept §3 + owner directive 2026-12-03): MODE resolution
 * + the DEV_LOGIN derivation. (The PUBLIC_PRODUCT route gating retired with
 * the legacy bleak routes — 2026-12-10 route prune.) */
import { describe, expect, it } from 'vitest';
import { DEV_LOGIN, MODE, isDevLogin, resolveMode } from '../src/lib/notext/flags';

describe('notext flags', () => {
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
});
