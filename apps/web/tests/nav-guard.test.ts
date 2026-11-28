/**
 * Identity guard (TZ-03): requireIdentityOrRedirect reads the identity
 * store and redirects to `/` when it is null — the shared guard for every
 * attendee page (§1.3).
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, sep } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { identity } from '../src/lib/stores/identity';
import { requireIdentityOrRedirect } from '../src/lib/nav/guard';

const WEB_ROOT = process.cwd().endsWith(sep + 'apps' + sep + 'web')
  ? process.cwd()
  : join(process.cwd(), 'apps', 'web');

describe('requireIdentityOrRedirect', () => {
  it('returns true and does not redirect with an identity', () => {
    identity.set({ roomAddress: '0xroom123', userAddress: '0xme', token: 't' });
    const redirect = vi.fn();
    expect(requireIdentityOrRedirect(redirect)).toBe(true);
    expect(redirect).not.toHaveBeenCalled();
    identity.set(null);
  });

  it('returns false and redirects to / when identity is null', () => {
    identity.set(null);
    const redirect = vi.fn();
    expect(requireIdentityOrRedirect(redirect)).toBe(false);
    expect(redirect).toHaveBeenCalledTimes(1);
  });

  it('every guarded attendee route calls the shared guard', () => {
    const guardedRoutes = [
      'src/routes/room/+page.svelte',
      'src/routes/chats/+page.svelte',
      'src/routes/chats/[address]/+page.svelte',
      'src/routes/profile/+page.svelte',
      'src/routes/profile/settings/+page.svelte',
      // v3.23 (DESIGN §4.29.C): the new editing route is guarded too.
      'src/routes/profile/edit/+page.svelte',
      // §4.40.G (TZ16-03): the notifications feed is a guarded attendee page.
      'src/routes/notifications/+page.svelte'
    ];
    for (const route of guardedRoutes) {
      const source = readFileSync(join(WEB_ROOT, route), 'utf8');
      expect(source, `${route} must use requireIdentityOrRedirect`).toContain(
        'requireIdentityOrRedirect'
      );
    }
  });

  it('§4.40.E E1 grep-audit: zero route references to the removed /people under src + tests (TZ16-04)', () => {
    // The audit pattern is built from concatenated fragments so this source
    // file never matches itself.
    const routeSegment = '/' + 'people';
    const quotedRef = new RegExp(`['"\`]${routeSegment}['"\`]`); // the quoted route literal
    const pathRef = new RegExp('routes' + '\\' + routeSegment); // the route-path form
    const offenders: string[] = [];
    const walk = (dir: string): void => {
      for (const entry of readdirSync(dir)) {
        const full = join(dir, entry);
        if (statSync(full).isDirectory()) {
          walk(full);
        } else if (entry.endsWith('.svelte') || entry.endsWith('.ts')) {
          const text = readFileSync(full, 'utf8');
          if (quotedRef.test(text) || pathRef.test(text)) {
            offenders.push(full);
          }
        }
      }
    };
    walk(join(WEB_ROOT, 'src'));
    walk(join(WEB_ROOT, 'tests'));
    // the route DIRECTORY itself is gone too
    expect(existsSync(join(WEB_ROOT, 'src', 'routes', 'people'))).toBe(false);
    expect(offenders, `stale /people route references: ${offenders.join(', ')}`).toEqual([]);
  });

  it('§4.41.A-1 grep-audit: zero references to the removed /contacts route under src + tests (TZ17-01)', () => {
    // The audit pattern is built from concatenated fragments so this source
    // file never matches itself (the §4.40.E /people audit pattern).
    const routeSegment = '/' + 'cont' + 'acts';
    const quotedRef = new RegExp(`['"\`]${routeSegment}['"\`]`); // the quoted route literal
    const pathRef = new RegExp('routes' + '\\' + routeSegment); // the route-path form
    const offenders: string[] = [];
    const walk = (dir: string): void => {
      for (const entry of readdirSync(dir)) {
        const full = join(dir, entry);
        if (statSync(full).isDirectory()) {
          walk(full);
        } else if (entry.endsWith('.svelte') || entry.endsWith('.ts')) {
          const text = readFileSync(full, 'utf8');
          if (quotedRef.test(text) || pathRef.test(text)) {
            offenders.push(full);
          }
        }
      }
    };
    walk(join(WEB_ROOT, 'src'));
    walk(join(WEB_ROOT, 'tests'));
    // the route DIRECTORY itself is gone too
    expect(existsSync(join(WEB_ROOT, 'src', 'routes', 'cont' + 'acts'))).toBe(false);
    expect(offenders, `stale /contacts route references: ${offenders.join(', ')}`).toEqual([]);
  });
});
