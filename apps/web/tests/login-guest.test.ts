/**
 * The guest user type on the web (owner directive 2026-12-21): the
 * /login white guest button (creation → in-memory passkey staging →
 * the show-once page), the passkey re-entry form, the /login/guest
 * show-once page (consume-once custody, the QR, the copy actions) and
 * the api-client's two new methods. The network double below is a test
 * fake of the real hub surface; the REAL client runs against it.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { join, sep } from 'node:path';
import { readFileSync } from 'node:fs';

const WEB_ROOT = process.cwd().endsWith(`${sep}apps${sep}web`)
  ? process.cwd()
  : join(process.cwd(), 'apps', 'web');

const { fakeHubFetch, hubState } = vi.hoisted(() => {
  const hubState = {
    token: null as string | null,
    guestCalls: 0,
    passkeyCalls: 0,
    lastGuestBody: null as unknown,
    lastPasskeyBody: null as unknown,
    passkeyInvalid: false
  };
  const json = (body: unknown, status = 200): Response =>
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  const guestUser = {
    id: 'u-guest',
    login: 'guest-9f8e7d6c',
    name: 'Guest',
    avatar_url: '',
    kind: 'guest'
  };
  const fakeHubFetch = (async (
    input: RequestInfo | URL,
    init?: RequestInit
  ): Promise<Response> => {
    const url = String(input);
    const method = (init?.method ?? 'GET').toUpperCase();
    if (url === '/api/auth/guest' && method === 'POST') {
      hubState.guestCalls += 1;
      hubState.lastGuestBody =
        init?.body === undefined ? undefined : JSON.parse(String(init.body));
      hubState.token = `a2u_guest${hubState.guestCalls}token`;
      return json({
        token: hubState.token,
        user: guestUser,
        passkeys: [
          'a1b2-c3d4-e5f6-0908',
          '1122-3344-5566-7788',
          '99aa-bbcc-ddee-ff00',
          'dead-beef-cafe-1234'
        ],
        agent_token: 'a2h_guestagenttoken1234',
        agent: {
          id: 'a-guest-agent',
          slug: 'guest-agent-1',
          name: 'Guest Agent',
          description: 'made through /record',
          status: 'active',
          public_url: 'http://hub.test/a2a/guest-agent-1',
          created_at: '2026-12-21T10:00:00Z'
        }
      });
    }
    if (url === '/api/auth/passkey' && method === 'POST') {
      hubState.passkeyCalls += 1;
      hubState.lastPasskeyBody =
        init?.body === undefined ? undefined : JSON.parse(String(init.body));
      if (hubState.passkeyInvalid) {
        return json(
          { error: { code: 'invalid_passkey', message: 'no account matches this passkey' } },
          401
        );
      }
      hubState.token = `a2u_pk${hubState.passkeyCalls}token`;
      return json({ token: hubState.token, user: guestUser });
    }
    if (url === '/api/me/passkeys' && method === 'POST') {
      // any stored a2u_ fallback token is accepted (the session store
      // custody, like the /api/me double)
      return json({ passkey: '9f8e-7d6c-5b4a-3210' }, 201);
    }
    if (url === '/api/me' && method === 'GET') {
      // any stored a2u_ fallback token is accepted (the custody test
      // adopts a token not minted by the fake)
      if (!hubState.token) return json({ user: guestUser, agents: [] });
      return json({ user: guestUser, agents: [] });
    }
    return json({ error: { code: 'not_found' } }, 404);
  }) as typeof fetch;
  return { fakeHubFetch, hubState };
});

vi.mock('$app/state', () => ({ page: { url: new URL('http://localhost/login') } }));
vi.mock('$app/paths', () => ({ resolve: (route: string) => route }));

vi.mock('#lib/notext/api', async () => {
  const { NotextClient } = await import('@bleak/api-client/notext');
  return { notext: new NotextClient({ fetch: fakeHubFetch }) };
});

import { NotextApiError } from '@bleak/api-client/notext';
import { notext } from '#lib/notext/api';
import { adoptSession, session } from '#lib/notext/session';
import { consumeGuestPasskeys, stageGuestPasskeys } from '#lib/notext/guestPasskeys';
import { firstPasskeyFromQr } from '#lib/notext/guestRestore';
import {
  streamBegin,
  streamDelta,
  streamFinished,
  streamReset,
  streamState
} from '#lib/notext/stream';
import { get } from 'svelte/store';

beforeEach(() => {
  localStorage.clear();
  session.set(null);
  hubState.token = null;
  hubState.guestCalls = 0;
  hubState.passkeyCalls = 0;
  hubState.passkeyInvalid = false;
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe('api-client: the guest endpoints', () => {
  it('guestCreate POSTs /api/auth/guest with the REQUIRED agent body + consent, and answers passkeys + agent token', async () => {
    const res = await notext.guestCreate({
      policy_version: '1',
      agent: { slug: 'guest-agent-1', name: 'Guest Agent' }
    });
    expect(hubState.lastGuestBody).toEqual({
      policy_version: '1',
      agent: { slug: 'guest-agent-1', name: 'Guest Agent' }
    });
    expect(res.user.kind).toBe('guest');
    expect(res.user.login).toBe('guest-9f8e7d6c');
    expect(res.passkeys).toHaveLength(4);
    for (const pk of res.passkeys) {
      expect(pk).toMatch(/^[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}$/);
    }
    // the agent came WITH the creation (the /record payload)
    expect(res.agent_token).toBe('a2h_guestagenttoken1234');
    expect(res.agent.slug).toBe('guest-agent-1');
  });

  it('passkeyLogin POSTs {passkey}; a wrong passkey raises the 401', async () => {
    const res = await notext.passkeyLogin('a1b2-c3d4-e5f6-0908');
    expect(hubState.lastPasskeyBody).toEqual({ passkey: 'a1b2-c3d4-e5f6-0908' });
    expect(res.token).toBe(hubState.token);
    expect(res.user.kind).toBe('guest');

    hubState.passkeyInvalid = true;
    await expect(notext.passkeyLogin('0000-0000-0000-0000')).rejects.toBeInstanceOf(NotextApiError);
  });
});

describe('the logout stream teardown (owner directive 2026-12-21 — the demo-placeholder bug)', () => {
  it('streamReset clears BOTH the pending bubble and the completion marker', async () => {
    streamBegin();
    streamDelta('partial reply');
    streamFinished.set({ contextId: 'cx-old', outcome: 'done' });
    streamReset();
    const s = get(streamState);
    expect(s.sending).toBe(false);
    expect(s.text).toBe('');
    expect(s.contextId).toBeNull();
    expect(get(streamFinished)).toBeNull();
  });

  it('logoutSession wires the abort + the view reset (source)', () => {
    const src = readFileSync(join(WEB_ROOT, 'src/lib/notext/session.ts'), 'utf8');
    expect(src).toContain('abortActiveStreams();');
    expect(src).toContain('streamReset();');
  });
});

describe('the guest passkey MINT (settings, owner directive 2026-12-21)', () => {
  it('createPasskey POSTs /api/me/passkeys (session) and answers the plaintext ONCE', async () => {
    const res = await notext.createPasskey();
    expect(res.passkey).toMatch(/^[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}$/);
    // the minted passkey is a real credential
    const login = await notext.passkeyLogin(res.passkey);
    expect(login.user.kind).toBe('guest');
  });

  it('the passkeys page: the passkey card is guest-only, shown-once with the copy action (NAV REFACTOR 2026-12-21 — /profile/account/passkeys)', () => {
    const src = readFileSync(join(WEB_ROOT, 'src/routes/profile/account/passkeys/+page.svelte'), 'utf8');
    // the page guard: non-guests are redirected back to /profile/account
    expect(src).toContain("$session.user.kind !== 'guest'");
    // the account menu row (the route/option) renders ONLY for the guest
    const account = readFileSync(join(WEB_ROOT, 'src/routes/profile/account/+page.svelte'), 'utf8');
    expect(account).toContain("$session?.user.kind === 'guest'");
    expect(src).toContain('notext.createPasskey()');
    // the shown-once discipline: the minted value is memory-only and
    // never persisted
    expect(src).toContain('minted = res.passkey; // shown ONCE — never persisted');
    expect(src).not.toContain('localStorage');
    expect(src).not.toContain('sessionStorage');
    // the copy action + the failure path
    expect(src).toContain('navigator.clipboard.writeText(minted)');
    expect(src).toContain('nt.guest.pk.mint.failed');
  });
});

describe('the QR restore helper (pure)', () => {
  it('firstPasskeyFromQr: the FIRST valid line wins — dashed, bare-hex and spaced variants normalize', () => {
    const four = 'a1b2-c3d4-e5f6-0908\n1122-3344-5566-7788\n99aa-bbcc-ddee-ff00\ndead-beef-cafe-1234';
    expect(firstPasskeyFromQr(four)).toBe('a1b2-c3d4-e5f6-0908');
    // bare 16-hex (a QR variant without dashes) → re-dashed
    expect(firstPasskeyFromQr('a1b2c3d4e5f60908')).toBe('a1b2-c3d4-e5f6-0908');
    // uppercase + spaces normalize
    expect(firstPasskeyFromQr(' A1B2-C3D4-E5F6-0908 ')).toBe('a1b2-c3d4-e5f6-0908');
    // no valid passkey anywhere → null
    expect(firstPasskeyFromQr('hello\nworld')).toBeNull();
    // noise lines are skipped
    expect(firstPasskeyFromQr('not-a-passkey\n1122-3344-5566-7788')).toBe('1122-3344-5566-7788');
  });
});

describe('the show-once custody', () => {
  it('stage → consume ONCE: the first read returns the payload, the second finds nothing', () => {
    stageGuestPasskeys({
      login: 'guest-9f8e7d6c',
      passkeys: ['a1b2-c3d4-e5f6-0908', '1122-3344-5566-7788', '99aa-bbcc-ddee-ff00', 'dead-beef-cafe-1234']
    });
    const first = consumeGuestPasskeys();
    expect(first).not.toBeNull();
    expect(first?.passkeys).toHaveLength(4);
    // the reload case: the custody is gone BY DESIGN
    expect(consumeGuestPasskeys()).toBeNull();
  });

  it('the passkeys ride localStorage-free (nothing is persisted)', () => {
    stageGuestPasskeys({ login: 'guest-1', passkeys: ['a1b2-c3d4-e5f6-0908', '1122-3344-5566-7788', '99aa-bbcc-ddee-ff00', 'dead-beef-cafe-1234'] });
    consumeGuestPasskeys();
    expect(localStorage.length).toBe(0);
  });
});

describe('the session adoption', () => {
  it('adoptSession stores the guest session (kind guest — a FULL user for the UI)', async () => {
    // adoptSession persists the fallback token first — the fake hub
    // accepts any stored token on /api/me.
    await adoptSession('a2u_guestadopttoken');
    expect(get(session)?.user.kind).toBe('guest');
    expect(get(session)?.demo).toBe(false);
  });
});

describe('wiring: source assertions', () => {
  it('/login: exactly TWO buttons (GitHub + white guest), the restore link — the guest creation happens on /record', () => {
    const src = readFileSync(join(WEB_ROOT, 'src/routes/login/+page.svelte'), 'utf8');
    expect(src).toContain('GuestSignInButton');
    expect(src).toContain('startGuest');
    // owner directive 2026-12-21: the guest account is created TOGETHER
    // WITH its agent — the white button opens /record (the guest path's
    // start; the fields are filled FIRST)
    expect(src).toContain("resolve('/record')");
    expect(src).not.toContain('guestCreate');
    expect(src).not.toContain('stageGuestPasskeys');
    // the passkey entry moved OFF the page (owner directive 2026-12-21:
    // only two buttons) — the LINK opens /login/restore
    expect(src).toContain("resolve('/login/restore')");
    expect(src).toContain('nt.guest.restore.link');
    expect(src).not.toContain('loginWithPasskey');
    expect(src).not.toContain('passkeyLogin');
    expect(src).not.toContain('<form');
    // the same width as the GitHub button: the guest zone stretches to
    // the card's full grid area (the card centers shrink-to-fit items)
    expect(src).toMatch(/\.guest-zone \{[^}]*justify-self: stretch/s);
  });

  it('/login/restore: the typed passkey only — no camera, no file picker (the QR is a LINK, not a scan)', () => {
    const src = readFileSync(join(WEB_ROOT, 'src/routes/login/restore/+page.svelte'), 'utf8');
    expect(src).toContain('notext.passkeyLogin(passkey)');
    expect(src).toContain('await adoptSession(res.token)');
    // owner directive 2026-12-21: the camera scan is REMOVED — the QR
    // is a login link opened on any device
    expect(src).not.toContain('getUserMedia');
    expect(src).not.toContain('jsQR');
    expect(src).not.toContain('<video');
    expect(src).not.toContain("type=\"file\"");
    // the agent-aware target (no agents → /record, else /harness)
    expect(src).toMatch(/function target\(\)/);
    expect(src).toContain("resolve('/record')");
    expect(src).toContain("resolve('/harness')");
    // the typed passkey is never persisted
    expect(src).not.toContain('localStorage');
    expect(src).not.toContain('sessionStorage');
  });

  it('/login/passkey: the QR LINK target — reads ?p, strips it from the URL at once, auto-logs in', () => {
    const src = readFileSync(join(WEB_ROOT, 'src/routes/login/passkey/+page.svelte'), 'utf8');
    expect(src).toContain("page.url.searchParams.get('p')");
    // the passkey leaves the address bar immediately (no history copy)
    expect(src).toContain('history.replaceState(history.state, \'\', page.url.pathname)');
    expect(src).toContain('notext.passkeyLogin(passkey)');
    expect(src).toContain('await adoptSession(res.token)');
    expect(src).toMatch(/function target\(\)/);
    expect(src).toContain("resolve('/record')");
    expect(src).toContain("resolve('/harness')");
    expect(src).toContain("resolve('/login/restore')"); // the failure pointer
    expect(src).not.toContain('localStorage');
  });

  it('/login/guest: the QR encodes the LOGIN LINK (/login/passkey?p=…), not the raw passkeys', () => {
    const src = readFileSync(join(WEB_ROOT, 'src/routes/login/guest/+page.svelte'), 'utf8');
    expect(src).toContain("resolve('/login/passkey')}?p=${encodeURIComponent(data.passkeys[0] ?? '')");
    expect(src).toContain('QRCode.toString(link');
    expect(src).not.toContain("passkeys.join('\\n')");
  });

  it('/record: the guest path creates the account WITH the agent from THIS form', () => {
    const src = readFileSync(join(WEB_ROOT, 'src/routes/record/+page.svelte'), 'utf8');
    expect(src).toContain('GuestSignInButton');
    expect(src).toContain('submitAsGuest');
    // the required agent payload rides the creation (the /record fields)
    expect(src).toContain('notext.guestCreate({');
    expect(src).toContain('agent: {');
    expect(src).toContain('policy_version: POLICY_VERSION');
    expect(src).toContain('await adoptSession(res.token)');
    expect(src).toContain('saveAgentToken(res.agent.id, res.agent_token)');
    // the persona files upload to the freshly created agent
    expect(src).toContain('notext.putFile(res.agent.id, file.path');
    // the flow ends at the show-once passkeys page (no token reveal)
    expect(src).toContain('stageGuestPasskeys({ login: res.user.login, passkeys: res.passkeys })');
    expect(src).toContain("resolve('/login/guest')");
    // the adoption is VERIFIED before the flow continues (the reported
    // redirect bug: a cleared store routed the user into the /record
    // dead-end and the harness auto-demo took over)
    expect(src).toContain('if (get(session) === null) {');
    expect(src).toContain("throw new Error('session adoption failed')");
    // no fire-and-forget refresh race INSIDE the guest path
    // (adoptSession's fetch is the freshest — it already includes the
    // new agent); the GitHub path's refresh is untouched
    const guestFn = src.slice(src.indexOf('async function submitAsGuest'), src.indexOf('</script>'));
    expect(guestFn).not.toContain('refreshSession');
    // the shared validation + failure tail
    expect(src).toContain('preSubmitFiles()');
    expect(src).toContain('applyRegistrationFailure(registrationFailure(error))');
    // the unauthenticated slot: the consent gate precedes BOTH buttons
    expect(src).toContain('canRegister && !consentGiven');
    // the DEMO session sees the SAME slot (it cannot submit — the
    // demo 403 used to loop /record → /login → /record → … forever)
    expect(src).toContain('const isDemo = $derived($session?.demo === true)');
    expect(src).toContain('const canRegister = $derived(!authenticated || isDemo)');
    expect(src).toContain('canRegister && !consentGiven');
    expect(src).toContain('{:else if canRegister}');
  });

  it('/login/guest: consume-once custody, the four copyable passkeys, ONE QR of all four, the agent-aware continue', () => {
    const src = readFileSync(join(WEB_ROOT, 'src/routes/login/guest/+page.svelte'), 'utf8');
    expect(src).toContain('consumeGuestPasskeys()');
    expect(src).toContain("resolve('/login/passkey')}?p=${encodeURIComponent(data.passkeys[0] ?? '')");
    expect(src).toContain('QRCode.toString(link');
    expect(src).not.toContain("passkeys.join('\\n')");
    expect(src).toContain('data.passkeys as passkey, i (i)');
    expect(src).toContain('navigator.clipboard.writeText(passkey)');
    expect(src).toContain('{@html qrSvg}');
    // the agent-aware target (no agents → /record, else /harness)
    expect(src).toMatch(/function target\(\)/);
    expect(src).toContain("resolve('/record')");
    expect(src).toContain("resolve('/harness')");
    // the custody is consumed once (the reload case renders the guard)
    expect(src).toContain('data === null');
    expect(src).toContain('nt.guest.pk.missing');
  });

  it('the guest button is a kit component in the SAME construction as the GitHub one (white fill)', () => {
    const guest = readFileSync(
      join(WEB_ROOT, 'src/lib/components/notext/login/GuestSignInButton.svelte'),
      'utf8'
    );
    expect(guest).toContain('background: var(--guest-btn-bg)');
    expect(guest).toContain('color: var(--guest-btn-ink)');
    expect(guest).toContain('var(--nt-radius-input)');
    expect(guest).toContain("translate($locale, 'nt.guest.button'");
  });
});
