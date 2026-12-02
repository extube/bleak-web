/**
 * notext mocks (PUBLIC_API_MOCKS=1 dev/offline fallback) — in-memory §9
 * surface: login shortcut, me, register (once-token + agent_limit),
 * slug-available, renew/invalidate/delete, stats.
 */
import { describe, expect, it } from 'vitest';
import { NotextClient } from '../src/notext/client.js';
import { createMockNotextFetch } from '../src/notext/mocks.js';

function mock(): { client: NotextClient; mockLogin: () => Promise<Response> } {
  const mockFetch = createMockNotextFetch();
  const client = new NotextClient({ fetch: mockFetch });
  // The mock login shortcut (the real flow is the OAuth redirect, which a
  // fetch-mock cannot serve; this fabricates the session it would create).
  const mockLogin = (): Promise<Response> =>
    mockFetch('/api/me/agents/fake-github-login', { method: 'POST' }) as Promise<Response>;
  return { client, mockLogin };
}

describe('notext mocks — §9 management surface', () => {
  it('login → me returns the fabricated session user', async () => {
    const { client, mockLogin } = mock();
    await mockLogin();
    const me = await client.me();
    expect(me.user.login).toBe('mockuser');
    expect(me.agents).toEqual([]);
  });

  it('register → token once → second register is 409 agent_limit', async () => {
    const { client, mockLogin } = mock();
    await mockLogin();
    const reg = await client.registerMyAgent({ slug: 'my-agent' });
    expect(reg.token).toMatch(/^a2h_mock/);
    await expect(client.registerMyAgent({ slug: 'another' })).rejects.toMatchObject({
      code: 'agent_limit',
      status: 409
    });
  });

  it('slug-available flips after registration', async () => {
    const { client, mockLogin } = mock();
    await mockLogin();
    expect(await client.slugAvailable('ada')).toBe(true);
    await client.registerMyAgent({ slug: 'ada' });
    expect(await client.slugAvailable('ada')).toBe(false);
  });

  it('renew rotates the token; invalidate + delete are 204; delete frees the slot', async () => {
    const { client, mockLogin } = mock();
    await mockLogin();
    const reg = await client.registerMyAgent({ slug: 'ada' });
    const renewed = await client.renewAgentToken(reg.id);
    expect(renewed).toMatch(/^a2h_mock/);
    expect(renewed).not.toBe(reg.token);
    await expect(client.invalidateAgentToken(reg.id)).resolves.toBeUndefined();
    await expect(client.deleteMyAgent(reg.id)).resolves.toBeUndefined();
    expect(await client.slugAvailable('ada')).toBe(true);
  });

  it('unauthenticated calls are 401 unauthorized', async () => {
    const { client } = mock();
    await expect(client.me()).rejects.toMatchObject({ code: 'unauthorized', status: 401 });
  });

  it('non-§9 surfaces are honestly not mocked (501 not_mocked)', async () => {
    const { client } = mock();
    await expect(client.health()).rejects.toMatchObject({ code: 'not_mocked' });
  });
});
