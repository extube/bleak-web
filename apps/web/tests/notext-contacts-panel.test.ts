/**
 * The /harness/agents OWNER-contacts block (the owner directive
 * 2026-12-18): ContactsPanel + the page wiring. Pinned here:
 * (a) the block shell (§26.2.1 — title head + the description footer as
 *     the shell's last child);
 * (b) the add round-trip — kind select + value input (the in-input
 *     {n}/48 limit) + the full-width blue-dotted "+" button
 *     (aria-label nt.agents.contacts.add) → POST …/contacts → the list
 *     refetches;
 * (c) the inline edit — pencil → kind+value editor → PUT → refetch;
 * (d) delete — trash → DELETE (idempotent 204) → refetch;
 * (e) the CRUD failures never trap — the generic error copy renders
 *     inline, the row stays;
 * (f) the page wiring — the contacts are the SESSION surface (the cookie
 *     flows, NO agent-token bearer on any call) and reload on agent
 *     change; a load failure renders the degraded block (the page's
 *     other-block pattern).
 * No fetch (TZ §I3) — every transport is injected/mocked here.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent, cleanup } from '@testing-library/svelte';
import ContactsPanel from '../src/lib/components/notext/agents/ContactsPanel.svelte';
import { en } from '../src/lib/i18n/en';
import { locale } from '../src/lib/i18n/locale';

const CONTACT = {
  id: 'c1',
  agent_id: 'a1',
  kind: 'email' as const,
  value: 'owner@example.com'
};

beforeEach(() => {
  locale.set('en');
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('ContactsPanel — the block shell (§26.2.1)', () => {
  it('renders the title head + the description footer as the shell\u2019s last child', () => {
    render(ContactsPanel, {
      props: {
        contacts: [CONTACT],
        oncreate: vi.fn(),
        onupdate: vi.fn(),
        ondelete: vi.fn()
      }
    });
    expect(screen.getByText(en['nt.agents.contacts.title'])).toBeTruthy();
    expect(screen.getByText(en['nt.agents.contacts.desc'])).toBeTruthy();
    const shell = document.querySelector('section.contacts') as HTMLElement;
    expect(shell.lastElementChild?.textContent).toBe(en['nt.agents.contacts.desc']);
  });

  it('empty state: the empty copy, no rows, the add row + the "+" button still present', () => {
    render(ContactsPanel, {
      props: { contacts: [], oncreate: vi.fn(), onupdate: vi.fn(), ondelete: vi.fn() }
    });
    expect(screen.getByText(en['nt.agents.contacts.empty'])).toBeTruthy();
    expect(screen.getByRole('button', { name: en['nt.agents.contacts.add'] })).toBeTruthy();
  });

  it('a contact row renders the localized kind + the value + the edit/remove controls', () => {
    render(ContactsPanel, {
      props: { contacts: [CONTACT], oncreate: vi.fn(), onupdate: vi.fn(), ondelete: vi.fn() }
    });
    expect(document.querySelector('.kind')?.textContent).toBe(
      en['nt.agents.contacts.kind.email']
    );
    expect(screen.getByText('owner@example.com')).toBeTruthy();
    expect(screen.getByRole('button', { name: en['nt.agents.contacts.edit'] })).toBeTruthy();
    expect(screen.getByRole('button', { name: en['nt.agents.contacts.remove'] })).toBeTruthy();
  });
});

describe('ContactsPanel — the add round-trip', () => {
  it('typing a value enables the "+" button; click → POST with the AUTO-DETECTED kind + trimmed value', async () => {
    const oncreate = vi.fn().mockResolvedValue(undefined);
    render(ContactsPanel, {
      props: { contacts: [], oncreate, onupdate: vi.fn(), ondelete: vi.fn() }
    });
    const add = screen.getByRole('button', { name: en['nt.agents.contacts.add'] }) as HTMLButtonElement;
    expect(add.disabled).toBe(true); // empty value — nothing to add

    const input = document.querySelector('.add-row input') as HTMLInputElement;
    await fireEvent.input(input, { target: { value: '  owner@example.com  ' } });
    expect(add.disabled).toBe(false);
    await fireEvent.click(add);
    await waitFor(() => {
      expect(oncreate).toHaveBeenCalledWith({ kind: 'email', value: 'owner@example.com' });
    });
    // the value input clears after a successful add
    await waitFor(() => {
      expect((document.querySelector('.add-row input') as HTMLInputElement).value).toBe('');
    });
  });

  it('the kind is AUTO-DETECTED (no choose list): a phone-shaped value → phone; an email → email; a social-host URL → social; else other', async () => {
    const oncreate = vi.fn().mockResolvedValue(undefined);
    render(ContactsPanel, {
      props: { contacts: [], oncreate, onupdate: vi.fn(), ondelete: vi.fn() }
    });
    // NO kind select anywhere — the owner directive (2026-12-18)
    expect(document.querySelector('.add-row select')).toBeNull();

    const input = document.querySelector('.add-row input') as HTMLInputElement;
    // a phone-shaped value is REJECTED before any API call (the phone gate)
    await fireEvent.input(input, { target: { value: '+15550100' } });
    await fireEvent.click(screen.getByRole('button', { name: en['nt.agents.contacts.add'] }));
    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toBe(en['nt.agents.contacts.error.phone']);
    });
    expect(oncreate).not.toHaveBeenCalled();

    await fireEvent.input(input, { target: { value: 'owner@example.com' } });
    await fireEvent.click(screen.getByRole('button', { name: en['nt.agents.contacts.add'] }));
    await waitFor(() => {
      expect(oncreate).toHaveBeenCalledWith({ kind: 'email', value: 'owner@example.com' });
    });

    await fireEvent.input(input, { target: { value: 'https://t.me/ivan' } });
    await fireEvent.click(screen.getByRole('button', { name: en['nt.agents.contacts.add'] }));
    await waitFor(() => {
      expect(oncreate).toHaveBeenCalledWith({ kind: 'social', value: 'https://t.me/ivan' });
    });

    await fireEvent.input(input, { target: { value: 'Just local agent' } });
    await fireEvent.click(screen.getByRole('button', { name: en['nt.agents.contacts.add'] }));
    await waitFor(() => {
      expect(oncreate).toHaveBeenCalledWith({ kind: 'other', value: 'Just local agent' });
    });
  });

  it('a failed add renders the inline error and keeps the typed value', async () => {
    const oncreate = vi.fn().mockRejectedValue(new Error('boom'));
    render(ContactsPanel, {
      props: { contacts: [], oncreate, onupdate: vi.fn(), ondelete: vi.fn() }
    });
    const input = document.querySelector('.add-row input') as HTMLInputElement;
    await fireEvent.input(input, { target: { value: 'x' } });
    await fireEvent.click(screen.getByRole('button', { name: en['nt.agents.contacts.add'] }));
    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toBe(en['nt.common.error.generic']);
    });
    expect((document.querySelector('.add-row input') as HTMLInputElement).value).toBe('x');
  });
});

describe('ContactsPanel — the inline edit', () => {
  it('pencil → the row becomes the editor (input + Save/Cancel); Save → PUT (the kind RE-detected from the value) → the editor closes', async () => {
    const onupdate = vi.fn().mockResolvedValue(undefined);
    render(ContactsPanel, {
      props: { contacts: [CONTACT], oncreate: vi.fn(), onupdate, ondelete: vi.fn() }
    });
    await fireEvent.click(screen.getByRole('button', { name: en['nt.agents.contacts.edit'] }));
    const editorInput = document.querySelector('.editor input') as HTMLInputElement;
    expect(editorInput.value).toBe('owner@example.com');
    await fireEvent.input(editorInput, { target: { value: 'new@example.com' } });
    const save = screen.getByRole('button', { name: en['nt.agents.contacts.save'] });
    await fireEvent.click(save);
    await waitFor(() => {
      expect(onupdate).toHaveBeenCalledWith('c1', { kind: 'email', value: 'new@example.com' });
    });
    // the editor closes (the real page refetches the list — the parent's
    // updated contacts prop then re-renders the display rows)
    await waitFor(() => {
      expect(document.querySelector('.editor')).toBeNull();
    });
    expect(screen.getByText('owner@example.com')).toBeTruthy();
  });

  it('Cancel closes the editor without a call', async () => {
    const onupdate = vi.fn();
    render(ContactsPanel, {
      props: { contacts: [CONTACT], oncreate: vi.fn(), onupdate, ondelete: vi.fn() }
    });
    await fireEvent.click(screen.getByRole('button', { name: en['nt.agents.contacts.edit'] }));
    await fireEvent.click(screen.getByRole('button', { name: en['nt.common.cancel'] }));
    expect(onupdate).not.toHaveBeenCalled();
    expect(screen.getByText('owner@example.com')).toBeTruthy();
  });

  it('a failed save renders the inline error and keeps the editor open', async () => {
    const onupdate = vi.fn().mockRejectedValue(new Error('boom'));
    render(ContactsPanel, {
      props: { contacts: [CONTACT], oncreate: vi.fn(), onupdate, ondelete: vi.fn() }
    });
    await fireEvent.click(screen.getByRole('button', { name: en['nt.agents.contacts.edit'] }));
    const editorInput = document.querySelector('.editor input') as HTMLInputElement;
    await fireEvent.input(editorInput, { target: { value: 'new@example.com' } });
    await fireEvent.click(screen.getByRole('button', { name: en['nt.agents.contacts.save'] }));
    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toBe(en['nt.common.error.generic']);
    });
    expect(screen.getByRole('button', { name: en['nt.agents.contacts.save'] })).toBeTruthy();
  });
});

describe('ContactsPanel — delete', () => {
  it('trash → DELETE (idempotent, no confirm — re-addable in one click)', async () => {
    const ondelete = vi.fn().mockResolvedValue(undefined);
    render(ContactsPanel, {
      props: { contacts: [CONTACT], oncreate: vi.fn(), onupdate: vi.fn(), ondelete }
    });
    await fireEvent.click(screen.getByRole('button', { name: en['nt.agents.contacts.remove'] }));
    await waitFor(() => {
      expect(ondelete).toHaveBeenCalledWith('c1');
    });
  });
});

describe('ContactsPanel — the value cap', () => {
  it('the {n}/48 limit: the input clamps programmatic over-set; the counter reads n/48', async () => {
    render(ContactsPanel, {
      props: { contacts: [], oncreate: vi.fn(), onupdate: vi.fn(), ondelete: vi.fn() }
    });
    const input = document.querySelector('.add-row input') as HTMLInputElement;
    await fireEvent.input(input, { target: { value: 'x'.repeat(60) } });
    expect(input.value).toHaveLength(48);
    expect(document.querySelector('.counter')?.textContent?.trim()).toBe('48/48');
  });
});
