/** ContactBubble tests (DESIGN §4.39.E/F as amended §4.41.F, TZ15-03 /
 * TZ17-03): the contact-as-message special bubble + the shared transcript
 * merge. Parametrized `it.each` per TZ §8.8 rule 6:
 * - direction alignment × the side action icon (§4.41.F-3: mine → LEFT of
 *   the bubble, theirs → RIGHT), the 48px target, the strongest-kind
 *   glyph;
 * - the §4.41.F-1 no-stripe + intact header row + §4.41.F-4 15px text
 *   ({mine, theirs} × {no stripe, header row intact, 15px});
 * - the accessible name truncation (first 60 chars);
 * - parsed matches inside the bubble (underline anchors, verbatim text,
 *   the new-context web links; §4.41.F-2 currentColor underline);
 * - the §4.39.E-5 timestamp merge (messages + contact records, ties
 *   keep messages first) incl. the persisted outgoing + incoming shapes;
 * - the no-composer grep (Concept §1c ruling 4) over the touched chat
 *   components.
 * @testing-library/svelte over happy-dom. */
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import ContactBubble from '../src/lib/components/chats/ContactBubble.svelte';
import MessageBubble from '../src/lib/components/chats/MessageBubble.svelte';
import { mergeTranscript, timestampOf } from '../src/lib/components/chats/ChatTranscript.svelte';
import { ICON_RECTS, type IconName } from '../src/lib/components/icons/registry';
import { translate } from '../src/lib/i18n/index';
import { ru } from '../src/lib/i18n/ru';

const WEB_ROOT = process.cwd().endsWith(sep + 'apps' + sep + 'web')
  ? process.cwd()
  : join(process.cwd(), 'apps', 'web');
function source(relativePath: string): string {
  return readFileSync(join(WEB_ROOT, relativePath), 'utf8');
}

/** Which registry glyph does this svg draw? (rect-data comparison.) */
function glyphName(svg: Element | null): IconName | null {
  if (!svg) return null;
  const rects = Array.from(svg.querySelectorAll('rect')).map((rect) => [
    Number(rect.getAttribute('x')),
    Number(rect.getAttribute('y')),
    Number(rect.getAttribute('width')),
    Number(rect.getAttribute('height'))
  ]);
  for (const [name, data] of Object.entries(ICON_RECTS) as [
    IconName,
    readonly (readonly [number, number, number, number])[]
  ][]) {
    if (
      data.length === rects.length &&
      data.every((rect, i) => rect.every((value, j) => value === rects[i]?.[j]))
    ) {
      return name;
    }
  }
  return null;
}

function renderBubble(content: string, mine: boolean, speaker = 'Алиса', time = '14:05'): HTMLElement {
  const { container } = render(ContactBubble, { props: { content, mine, speaker, time } });
  return container;
}

afterEach(() => {
  cleanup();
});

describe('ContactBubble — direction alignment + the side action icon (§4.39.E-1/§4.39.F-3 as amended §4.41.F-3)', () => {
  it.each([
    { mine: true, description: 'mine → right-aligned, the icon LEFT of the bubble (before it)' },
    { mine: false, description: 'theirs → left-aligned, the icon RIGHT of the bubble (after it)' }
  ])('$description', ({ mine }) => {
    const container = renderBubble('me@example.com', mine);
    const row = container.querySelector('li') as HTMLElement;
    expect(row.classList.contains('mine')).toBe(mine);
    const bubble = row.querySelector('.bubble.contact') as HTMLElement;
    expect(bubble).toBeTruthy();
    const icon = row.querySelector('a.action') as HTMLAnchorElement;
    expect(icon).toBeTruthy();
    // §4.41.F-3: mine → the icon precedes the bubble (left);
    // theirs → the icon follows the bubble (right)
    const position = icon.compareDocumentPosition(bubble);
    if (mine) {
      expect(position & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    } else {
      expect(position & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy();
    }
    // the 48px hit target (--touch-target) with the strongest-kind glyph
    const css = source('src/lib/components/chats/ContactBubble.svelte');
    expect(css).toMatch(/\.action\s*\{[\s\S]*?width:\s*var\(--touch-target\)/);
    expect(css).toMatch(/\.action\s*\{[\s\S]*?height:\s*var\(--touch-target\)/);
    expect(css).toMatch(/\.action\s*\{[\s\S]*?color:\s*var\(--color-accent\)/);
  });

  it.each([
    { content: '+7 (999) 123-45-67', icon: 'phone', href: 'tel:+79991234567', external: false },
    { content: 'me@example.com', icon: 'email', href: 'mailto:me@example.com', external: false },
    { content: 'tg: @ivan', icon: 'at', href: 'https://t.me/ivan', external: true }
  ])(
    'the icon glyph reflects the strongest detected kind ($content → $icon) and taps the same action',
    ({ content, icon, href, external }) => {
      const container = renderBubble(content, false);
      const iconEl = container.querySelector('a.action') as HTMLAnchorElement;
      expect(glyphName(iconEl.querySelector('svg'))).toBe(icon);
      expect(iconEl.getAttribute('href')).toBe(href);
      expect(iconEl.getAttribute('aria-label')).toBe(
        content.length <= 60 ? content : content.slice(0, 60)
      );
      if (external) {
        expect(iconEl.getAttribute('target')).toBe('_blank');
        expect(iconEl.getAttribute('rel')).toBe('noopener noreferrer');
      } else {
        expect(iconEl.getAttribute('target')).toBeNull();
        expect(iconEl.getAttribute('rel')).toBeNull();
      }
    }
  );

  it('a bubble without parsed matches carries no action icon and no underlines', () => {
    const container = renderBubble('просто текст', false);
    expect(container.querySelector('a.action')).toBeNull();
    expect(container.querySelector('.match')).toBeNull();
  });
});

describe('ContactBubble — the §4.41.F polish: no stripe, header intact, 15px (it.each: {mine, theirs} × {no stripe, header row, 15px})', () => {
  it.each([
    { content: '+7 (999) 123-45-67', header: 'phone' },
    { content: 'me@example.com', header: 'email' },
    { content: 'tg: @ivan', header: 'bubble' },
    { content: 'просто текст', header: 'bubble' }
  ])('the header carries the strongest-kind glyph ($content → $header) + the chip label', ({ content, header }) => {
    const container = renderBubble(content, true);
    const headerRow = container.querySelector('.header') as HTMLElement;
    expect(headerRow.querySelector('.chip')?.textContent).toBe(ru['chat.contact.bubble.label']);
    expect(glyphName(headerRow.querySelector('svg'))).toBe(header);
    // the 16px header glyph in the accent (CSS source contract)
    const css = source('src/lib/components/chats/ContactBubble.svelte');
    expect(css).toMatch(/\.header \.glyph\s*\{[\s\S]*?color:\s*var\(--color-accent\)/);
  });

  it.each([
    { mine: true, check: 'no stripe', description: 'mine — no candy-stripe top strip (§4.41.F-1)' },
    { mine: true, check: 'header row', description: 'mine — the kind glyph + Contact chip header row remains' },
    { mine: true, check: '15px', description: 'mine — the content text renders at 15px (§4.41.F-4)' },
    { mine: false, check: 'no stripe', description: 'theirs — no candy-stripe top strip (§4.41.F-1)' },
    { mine: false, check: 'header row', description: 'theirs — the kind glyph + Contact chip header row remains' },
    { mine: false, check: '15px', description: 'theirs — the content text renders at 15px (§4.41.F-4)' }
  ])('$description', ({ mine, check }) => {
    const container = renderBubble('me@example.com', mine);
    const bubble = container.querySelector('.bubble.contact') as HTMLElement;
    const css = source('src/lib/components/chats/ContactBubble.svelte');
    if (check === 'no stripe') {
      // §4.41.F-1: the ::before candy-stripe strip is GONE — no 3px
      // repeating 45° accent gradient ships anywhere in the component
      expect(css).not.toMatch(/\.bubble\.contact::before/);
      expect(css).not.toContain('repeating-linear-gradient');
      // no stripe pseudo-element renders into the bubble's content tree
      expect(bubble.children).toHaveLength(2); // header + content only
    } else if (check === 'header row') {
      const headerRow = bubble.querySelector('.header') as HTMLElement;
      expect(headerRow).toBeTruthy();
      expect(headerRow.querySelector('.chip')?.textContent).toBe(
        ru['chat.contact.bubble.label']
      );
      // the 16px header glyph in the accent (CSS source contract, unchanged)
      expect(css).toMatch(/\.header \.glyph\s*\{[\s\S]*?color:\s*var\(--color-accent\)/);
    } else {
      const contentEl = bubble.querySelector('.content') as HTMLElement;
      expect(contentEl).toBeTruthy();
      // §4.41.F-4: 15px Inter, line-height + pre-wrap unchanged
      expect(css).toMatch(/\.content\s*\{[\s\S]*?font-size:\s*15px/);
      expect(css).toMatch(/\.content\s*\{[\s\S]*?font-family:\s*var\(--font-body\)/);
      expect(css).toMatch(/\.content\s*\{[\s\S]*?line-height:\s*1\.45/);
      expect(css).toMatch(/\.content\s*\{[\s\S]*?white-space:\s*pre-wrap/);
      // the content renders the parsed anchor text at that size (sanity)
      expect(contentEl.textContent).toBe('me@example.com');
    }
  });

  it('no border; mine on the elevated surface, theirs on the surface (CSS source, unchanged)', () => {
    const css = source('src/lib/components/chats/ContactBubble.svelte');
    expect(css).not.toMatch(/\.bubble\.contact\s*\{[^}]*border:/);
    expect(css).toMatch(/\.bubble\.contact\.mine\s*\{[^}]*var\(--color-surface-elevated\)/);
    expect(css).toMatch(/\.bubble\.contact\.theirs\s*\{[^}]*var\(--color-surface\)/);
  });
});

describe('ContactBubble — accessible name + parsed content (§4.39.E-3/§4.39.F)', () => {
  it('the accessible name truncates the content to its first 60 chars', () => {
    const long = 'x'.repeat(100);
    const container = renderBubble(long, false, 'Алиса');
    const row = container.querySelector('li') as HTMLElement;
    const expected = translate('ru', 'chat.contact.bubble.aria', {
      name: 'Алиса',
      text: long.slice(0, 60)
    });
    expect(row.getAttribute('aria-label')).toBe(expected);
    expect(row.getAttribute('aria-label')).toContain('x'.repeat(60));
    expect(row.getAttribute('aria-label')).not.toContain('x'.repeat(61));
  });

  it('the parsed matches render as underlined anchors, the bubble text stays verbatim', () => {
    const content = 'лови @ivan или me@example.com';
    const container = renderBubble(content, true);
    const bubble = container.querySelector('.bubble.contact') as HTMLElement;
    // no text rewriting: the rendered content text equals the content
    const contentEl = bubble.querySelector('.content') as HTMLElement;
    expect(contentEl.textContent).toBe(content);
    const matches = Array.from(bubble.querySelectorAll('a.match')) as HTMLAnchorElement[];
    expect(matches.map((match) => match.textContent)).toEqual(['@ivan', 'me@example.com']);
    expect(matches[0]?.getAttribute('href')).toBe('https://duckduckgo.com/?q=ivan');
    expect(matches[1]?.getAttribute('href')).toBe('mailto:me@example.com');
    // web URL → a new context with rel="noopener noreferrer"; scheme → plain
    expect(matches[0]?.getAttribute('target')).toBe('_blank');
    expect(matches[0]?.getAttribute('rel')).toBe('noopener noreferrer');
    expect(matches[1]?.getAttribute('target')).toBeNull();
    // the exact underline (CSS source contract, §4.39.F-2 as amended
    // §4.41.F-2: the ink is the bubble text ink — currentColor)
    const css = source('src/lib/components/chats/ContactBubble.svelte');
    const underline = css.match(/\.match\s*\{[\s\S]*?\}/)?.[0] ?? '';
    expect(underline).toContain('text-decoration: underline');
    expect(underline).toContain('text-decoration-thickness: 2px');
    expect(underline).toContain('text-underline-offset: 3px');
    expect(underline).toContain('text-decoration-color: currentColor');
    expect(underline).not.toContain('--color-accent');
  });

  it('the caption carries the sharer + the time; the bubble itself is not interactive', () => {
    const container = renderBubble('просто текст', false, 'Алиса', '14:05');
    expect(container.querySelector('.meta .speaker')?.textContent).toBe('Алиса');
    expect(container.querySelector('.meta .time')?.textContent).toBe('14:05');
    // no hover/press state on the bubble itself — only the matches/icons
    expect(container.querySelector('.bubble.contact a, .bubble.contact button')).toBeNull();
  });
});

describe('§4.39.E-5 mergeTranscript — messages + contact records ordered by created_at', () => {
  interface Item {
    id: string;
    created_at: string;
  }
  const at = (iso: string): Item => ({ id: iso, created_at: iso });

  it.each([
    {
      name: 'an earlier contact record opens the transcript',
      messages: [at('2026-01-02T10:00:00Z')],
      contacts: [at('2026-01-02T09:00:00Z')],
      order: ['2026-01-02T09:00:00Z(contact)', '2026-01-02T10:00:00Z(message)']
    },
    {
      name: 'a contact record lands between two messages',
      messages: [at('2026-01-02T10:00:00Z'), at('2026-01-02T11:00:00Z')],
      contacts: [at('2026-01-02T10:30:00Z')],
      order: [
        '2026-01-02T10:00:00Z(message)',
        '2026-01-02T10:30:00Z(contact)',
        '2026-01-02T11:00:00Z(message)'
      ]
    },
    {
      name: 'a later contact record closes the transcript',
      messages: [at('2026-01-02T10:00:00Z')],
      contacts: [at('2026-01-02T12:00:00Z')],
      order: ['2026-01-02T10:00:00Z(message)', '2026-01-02T12:00:00Z(contact)']
    },
    {
      name: 'no contacts → the messages pass through in order',
      messages: [at('2026-01-02T10:00:00Z'), at('2026-01-02T11:00:00Z')],
      contacts: [],
      order: ['2026-01-02T10:00:00Z(message)', '2026-01-02T11:00:00Z(message)']
    },
    {
      name: 'a timestamp tie keeps the messages first (insertion order)',
      messages: [at('2026-01-02T10:00:00Z')],
      contacts: [at('2026-01-02T10:00:00Z')],
      order: ['2026-01-02T10:00:00Z(message)', '2026-01-02T10:00:00Z(contact)']
    }
  ])('$name', ({ messages, contacts, order }) => {
    const messageItems = messages.map((item) => ({ ...item, kind: 'message' as const }));
    const contactItems = contacts.map((item) => ({ ...item, kind: 'contact' as const }));
    const merged = mergeTranscript(messageItems, contactItems);
    expect(
      merged.map((item) => (item.kind === 'message' ? `${item.created_at}(message)` : `${item.created_at}(contact)`))
    ).toEqual(order);
  });

  it('an unparseable created_at sorts as 0 (the merge stays total)', () => {
    expect(timestampOf('not-a-date')).toBe(0);
    const merged = mergeTranscript(
      [{ created_at: '2026-01-02T10:00:00Z' }],
      [{ created_at: 'not-a-date' }]
    );
    expect(merged[0]).toEqual({ created_at: 'not-a-date' });
  });
});

describe('MessageBubble — §4.39.F parsing on ordinary messages (transcript-wide; §4.41.F-2/-3 amended)', () => {
  it.each([
    {
      kind: 'phone',
      text: 'звони +7 (999) 123-45-67',
      href: 'tel:+79991234567',
      glyph: 'phone',
      matchText: '+7 (999) 123-45-67'
    },
    {
      kind: 'email',
      text: 'пиши me@example.com ок',
      href: 'mailto:me@example.com',
      glyph: 'email',
      matchText: 'me@example.com'
    },
    {
      kind: '@nick',
      text: 'лови tg: @ivan',
      href: 'https://t.me/ivan',
      glyph: 'at',
      matchText: 'tg: @ivan'
    }
  ])('kind $kind × direction: $mine — underlined match (currentColor, 2px/3px), verbatim text, side icon', ({ kind, text, href, glyph, matchText }) => {
    for (const mine of [false, true]) {
      const { container } = render(MessageBubble, { props: { text, mine } });
      const row = container.querySelector('li') as HTMLElement;
      expect(row.classList.contains('mine')).toBe(mine);
      const bubble = row.querySelector('.bubble') as HTMLElement;
      const icon = row.querySelector('a.action') as HTMLAnchorElement;
      expect(icon).toBeTruthy();
      expect(icon.getAttribute('href')).toBe(href);
      expect(glyphName(icon.querySelector('svg'))).toBe(glyph);
      // §4.41.F-3: mine → the icon LEFT of the bubble (it precedes the
      // bubble); theirs → the icon RIGHT (it follows the bubble)
      const position = icon.compareDocumentPosition(bubble);
      if (mine) {
        expect(position & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      } else {
        expect(position & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy();
      }
      // no text rewriting: the bubble text stays verbatim
      expect(bubble.textContent).toBe(text);
      const match = bubble.querySelector('a.match') as HTMLAnchorElement;
      expect(match.textContent).toBe(matchText);
      expect(match.getAttribute('href')).toBe(href);
      // web matches open in a new context with rel="noopener noreferrer"
      if (kind === '@nick') {
        expect(match.getAttribute('target')).toBe('_blank');
        expect(match.getAttribute('rel')).toBe('noopener noreferrer');
      } else {
        expect(match.getAttribute('target')).toBeNull();
        expect(match.getAttribute('rel')).toBeNull();
      }
      cleanup();
    }
    // the shared §4.39.F-2 underline contract (§4.41.F-2: the ink is the
    // bubble text ink — currentColor, no accent; 2px/3px unchanged)
    const underline = source('src/lib/components/chats/MessageBubble.svelte').match(
      /\.match\s*\{[\s\S]*?\}/
    )?.[0] ?? '';
    expect(underline).toContain('text-decoration: underline');
    expect(underline).toContain('text-decoration-thickness: 2px');
    expect(underline).toContain('text-underline-offset: 3px');
    expect(underline).toContain('text-decoration-color: currentColor');
    expect(underline).not.toContain('--color-accent');
  });

  it('a malformed candidate renders plain — no match anchors, no action icon', () => {
    const { container } = render(MessageBubble, { props: { text: 'unbalanced @ here', mine: false } });
    expect(container.querySelector('a.match')).toBeNull();
    expect(container.querySelector('a.action')).toBeNull();
  });

  it('a message without parsed matches renders exactly as before (no anchors at all)', () => {
    const { container } = render(MessageBubble, { props: { text: 'Привет.', mine: true } });
    expect(container.querySelectorAll('a')).toHaveLength(0);
  });

  it('the underline + action CSS contract ships in the shared bubble (source, §4.41.F-amended)', () => {
    const css = source('src/lib/components/chats/MessageBubble.svelte');
    const underline = css.match(/\.match\s*\{[\s\S]*?\}/)?.[0] ?? '';
    expect(underline).toContain('text-decoration: underline');
    expect(underline).toContain('text-decoration-thickness: 2px');
    expect(underline).toContain('text-underline-offset: 3px');
    expect(underline).toContain('text-decoration-color: currentColor');
    expect(underline).not.toContain('--color-accent');
    expect(css).toMatch(/\.action\s*\{[\s\S]*?width:\s*var\(--touch-target\)/);
    expect(css).toMatch(/\.action\s*\{[\s\S]*?color:\s*var\(--color-accent\)/);
    // regular agent bubbles stay 14px (§4.41.F-4: the 15px step is
    // contact-bubble-only)
    expect(css).toMatch(/\.content\s*\{[\s\S]*?font-size:\s*14px/);
    expect(css).not.toMatch(/font-size:\s*15px/);
  });
});

describe('NO-COMPOSER (Concept §1c ruling 4) over the touched chat components', () => {
  it('no input/textarea/composer affordance in the transcript components', () => {
    for (const file of [
      'src/lib/components/chats/ChatTranscript.svelte',
      'src/lib/components/chats/MessageBubble.svelte',
      'src/lib/components/chats/ContactBubble.svelte'
    ]) {
      expect(source(file), `${file} contains composer markup`).not.toMatch(
        /<input\b|<textarea\b|type="text"/
      );
    }
  });
});
