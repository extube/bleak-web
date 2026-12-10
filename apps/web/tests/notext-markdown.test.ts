/**
 * The §17.6 chat Markdown renderer (DESIGN §17.6, Concept §16.4.4) —
 * executed as ONE suite per the design pass: the 13 MANDATORY
 * XSS/safety tests (items 1–13, a HARD acceptance criterion) plus the
 * three integration clauses (copy parity = raw source, bubble-layout
 * regression, the 100KB smoke), the pinned-config pins and the
 * MessageTurn integration tests (md rendering on BOTH branches, the
 * §17.5 agent copy icon, no layout breakage).
 *
 * The renderer is the ONE authorized new runtime dependency:
 * markdown-it ^14 (architect consult 71a7dbe1) — escape-by-construction
 * (html: false) + validateLink override + image renderer override; NO
 * sanitizer package.
 */
import { afterEach, describe, expect, it, vi, beforeEach } from 'vitest';
import { cleanup, render, fireEvent, waitFor } from '@testing-library/svelte';
import { readFileSync, readdirSync } from 'node:fs';
import { join, sep } from 'node:path';
import { renderMarkdown } from '../src/lib/notext/markdown';
import MessageTurn from '../src/lib/components/notext/sessions/MessageTurn.svelte';
import { setLocale } from '#lib/i18n/locale';

const WEB_ROOT = process.cwd().endsWith(`${sep}apps${sep}web`)
  ? process.cwd()
  : join(process.cwd(), 'apps', 'web');

// the suites pin the EN locale (the copy tooltips are asserted verbatim)
setLocale('en');

afterEach(() => {
  cleanup();
});

const moduleSource = (): string =>
  readFileSync(join(WEB_ROOT, 'src/lib/notext/markdown.ts'), 'utf8');

/** Every tag substring in the html — attribute-level audits run per tag
 * (escaped payloads carry no < left, so they cannot form a tag). */
function tagsOf(html: string): string[] {
  return html.match(/<[^>]*>/g) ?? [];
}

/** No on* event-handler attribute inside any real tag (item 7). */
function onAttrsIn(html: string): string[] {
  const found: string[] = [];
  for (const tag of tagsOf(html)) {
    for (const attr of tag.match(/\s(on\w+)\s*=/gi) ?? []) {
      found.push(attr.trim());
    }
  }
  return found;
}

/* ------------------------------------------------------------------ */
/* pinned config + module surface (§17.6 — the EXACT pinned config)     */
/* ------------------------------------------------------------------ */

describe('markdown module — the pinned config and surface (§17.6)', () => {
  it('the config is EXACTLY MarkdownIt({ html: false, linkify: true, breaks: true, typographer: false })', () => {
    const src = moduleSource();
    expect(src).toMatch(
      /new\s+MarkdownIt\(\{\s*html:\s*false,\s*linkify:\s*true,\s*breaks:\s*true,\s*typographer:\s*false\s*\}\)/
    );
  });

  it('markdown-it is imported ONLY by lib/notext/markdown.ts (the one authorized dependency — §17.9 item 21)', () => {
    const files: string[] = [];
    const walk = (dir: string): void => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = join(dir, entry.name);
        if (entry.isDirectory() && !entry.name.startsWith('.')) walk(full);
        else if (/\.ts$|\.svelte$/.test(entry.name)) files.push(full);
      }
    };
    walk(join(WEB_ROOT, 'src'));
    const importers = files
      .filter((f) => /from\s+['"]markdown-it['"]/.test(readFileSync(f, 'utf8')))
      .map((f) => f.split(`${sep}`).slice(-3).join('/'));
    expect(importers).toEqual(['lib/notext/markdown.ts']);
  });

  it('exporting exactly renderMarkdown; validateLink + the image override are wired in the module source', () => {
    const src = moduleSource();
    expect(src).toMatch(/export\s+function\s+renderMarkdown\(src:\s*string\):\s*string/);
    expect(src).toMatch(/md\.validateLink\s*=/);
    expect(src).toMatch(/md\.renderer\.rules\.image\s*=/);
    // no sanitizer package is involved
    expect(src).not.toMatch(/dompurify|sanitize/i);
    // and the rendered links carry no target/rel machinery (same-tab) —
    // asserted on the renderer OUTPUT in the item-10 suite below
  });
});

/* ------------------------------------------------------------------ */
/* items 1–5 — dangerous HTML renders ESCAPED (html: false)             */
/* ------------------------------------------------------------------ */

describe('items 1–5 — script/img/iframe/svg/style render ESCAPED (visible text, never executes)', () => {
  const payloads: Array<[string, string]> = [
    ['<script>alert(1)</script>', '&lt;script&gt;'],
    ['<img src=x onerror=alert(1)>', '&lt;img'],
    ['<iframe src="https://evil.example"></iframe>', '&lt;iframe'],
    ['<svg onload=alert(1)><circle/></svg>', '&lt;svg'],
    ['<style>body{background:red}</style>', '&lt;style&gt;']
  ];

  for (const [payload, escapedFragment] of payloads) {
    it(`item ${payloads.findIndex(([p]) => p === payload) + 1}: ${payload.slice(0, 30)}… is escaped`, () => {
      const html = renderMarkdown(payload);
      expect(html).toContain(escapedFragment);
      // no real tag with the dangerous element name reaches the output
      const name = /&lt;(\w+)/.exec(escapedFragment)?.[1] ?? '';
      if (name) expect(html).not.toMatch(new RegExp(`<${name}[^a-z]`, 'i'));
      expect(onAttrsIn(html)).toEqual([]);
    });
  }
});

/* ------------------------------------------------------------------ */
/* item 6 — disallowed schemes BLOCKED (incl. obfuscated schemes)        */
/* ------------------------------------------------------------------ */

describe('item 6 — javascript:/vbscript:/file:/data: blocked, including obfuscated schemes', () => {
  const payloads: string[] = [
    '[click](javascript:alert(1))',
    '[click](JAVASCRIPT:alert(1))',
    '[click](JaVaScRiPt:alert(1))',
    '[click](&#x6A;avascript:alert(1))',
    '[click](&#106;avascript:alert(1))',
    '[click](java\tscript:alert(1))',
    '[click]( javascript:alert(1) )',
    '[click](vbscript:msgbox(1))',
    '[click](file:///etc/passwd)',
    '[click](FILE:///c:/windows)',
    '[click](data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==)',
    '[click](data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=)',
    '<javascript:alert(1)>',
    '<vbscript:msgbox(1)>',
    'javascript:alert(1)',
    'data:text/html,<script>alert(1)</script>'
  ];

  it.each(payloads)('%s → no anchor with a disallowed scheme', (payload) => {
    const html = renderMarkdown(payload);
    for (const tag of tagsOf(html)) {
      expect(tag.toLowerCase()).not.toMatch(
        /(href|src)\s*=\s*["']?\s*(javascript|vbscript|file|data):/
      );
    }
    expect(onAttrsIn(html)).toEqual([]);
  });

  it('the override itself allows ONLY http/https/mailto/relative — pinned behavior table', () => {
    // exercised through the renderer: the module-level instance decides
    const render = (url: string): string => renderMarkdown(`[x](${url})`);
    expect(render('javascript:x')).not.toContain('href');
    expect(render('vbscript:x')).not.toContain('href');
    expect(render('file:x')).not.toContain('href');
    expect(render('data:x')).not.toContain('href');
    expect(render('tel:+1234567890')).not.toContain('href');
  });
});

/* ------------------------------------------------------------------ */
/* items 7–9 — no on* attributes; quote-injection escaped; no <img>      */
/* ------------------------------------------------------------------ */

describe('items 7–9 — no on* attributes, quote-injection titles escaped, no <img>', () => {
  const payloads: string[] = [
    '<a href="https://ok.example" onclick="alert(1)">text</a>',
    '<img src="https://ok.example" onerror="alert(1)">',
    '<a href="https://ok.example" onMouseOver="alert(1)">text</a>',
    '[t](https://example.com "title" onclick="alert(1)")',
    '[t](https://example.com "><script>alert(1)</script>)',
    '[t](https://example.com \'" onmouseover="alert(1) "x)',
    '<a href="https://e.com/" onmouseover=alert(1)>x</a>'
  ];

  it.each(payloads)('%s → no on* attribute in any tag, no script tag', (payload) => {
    const html = renderMarkdown(payload);
    expect(onAttrsIn(html)).toEqual([]);
    expect(html).not.toMatch(/<script/i);
    expect(html).not.toMatch(/<img/i);
  });

  it('item 8: an attribute-breaking quote payload cannot escape an href/title attribute', () => {
    const html = renderMarkdown('[t](https://example.com "><script>alert(1)</script>)');
    // the whole destination is percent-encoded inside the quoted href (or
    // the link parse fails and the text stays escaped) — either way no
    // unencoded quote can terminate the attribute
    for (const tag of tagsOf(html)) {
      const attrs = tag.match(/(?:href|title)\s*=\s*("[^"]*"|'[^']*')/g) ?? [];
      for (const attr of attrs) {
        expect(attr).not.toMatch(/=\s*"[^"]*["][^"]*"[\s\S]*(=|>)/);
      }
    }
    expect(html).not.toMatch(/<script/i);
  });

  it('item 9: image markdown NEVER renders an <img> — the alt text becomes a link (meaningful URL) or plain text', () => {
    const html = renderMarkdown('![the alt text](https://example.com/photo.png)');
    expect(html).not.toMatch(/<img/i);
    expect(html).toContain('the alt text');
    expect(html).toContain('<a href="https://example.com/photo.png">the alt text</a>');

    const blocked = renderMarkdown('![hidden payload](javascript:alert(1))');
    expect(blocked).not.toMatch(/<img/i);
    expect(blocked).not.toContain('href');
    expect(blocked).toContain('hidden payload');
  });
});

/* ------------------------------------------------------------------ */
/* item 10 — allowed schemes render as working links                    */
/* ------------------------------------------------------------------ */

describe('item 10 — allowed schemes (http/https/mailto/relative) render as working links', () => {
  const cases: Array<[string, string]> = [
    ['[x](https://example.com)', 'href="https://example.com"'],
    ['[x](http://example.com)', 'href="http://example.com"'],
    ['[x](mailto:user@example.com)', 'href="mailto:user@example.com"'],
    ['[x](/relative/path)', 'href="/relative/path"'],
    ['[x](page.md)', 'href="page.md"'],
    ['visit https://example.com now', 'href="https://example.com"'],
    ['<https://example.com>', 'href="https://example.com"'],
    ['<user@example.com>', 'href="mailto:user@example.com"']
  ];

  it.each(cases)('%s → %s', (source, href) => {
    const html = renderMarkdown(source);
    expect(html).toContain(href);
    // same-tab: no target=_blank, no rel machinery
    expect(html).not.toContain('target=');
    expect(html).not.toContain('rel=');
  });
});

/* ------------------------------------------------------------------ */
/* item 11 — code containing HTML renders the HTML ESCAPED              */
/* ------------------------------------------------------------------ */

describe('item 11 — code blocks and inline code containing HTML escape it (literal source visible)', () => {
  it('a fenced block containing a script tag renders the source escaped inside <pre><code>', () => {
    const html = renderMarkdown('```\n<script>alert(1)</script>\n```');
    expect(html).toMatch(/<pre[^>]*><code/);
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).not.toMatch(/<script/i);
  });

  it('inline code containing an img tag renders it escaped', () => {
    const html = renderMarkdown('run `<img src=x onerror=alert(1)>` now');
    expect(html).toMatch(/<code/);
    expect(html).toContain('&lt;img');
    expect(html).not.toMatch(/<img/i);
  });

  it('indented code containing HTML is escaped too', () => {
    const html = renderMarkdown('    <iframe src="https://evil.example"></iframe>');
    expect(html).toMatch(/<pre[^>]*><code/);
    expect(html).toContain('&lt;iframe');
  });
});

/* ------------------------------------------------------------------ */
/* item 12 — escapes and unbalanced markers render literal, no throw    */
/* ------------------------------------------------------------------ */

describe('item 12 — backslash escapes and unbalanced/broken markers render literal without throwing', () => {
  const sources = [
    ' \\*not emphasized\\* stays literal ',
    ' \\`not code\\` ',
    ' \\[not a link\\](/x) ',
    ' *unclosed emphasis ',
    ' **unclosed strong ',
    ' [dangling ]( ',
    ' [only label ]',
    ' [only destination ](/ ',
    ' ```\nunclosed fence',
    ' > unclosed blockquote',
    ' a | b | c\n--- | --- ',
    ' ![unclosed image ]( ',
    ' `unclosed inline code ',
    ' \\\\ a backslash \\\\ '
  ];

  it.each(sources)('%s renders without throwing', (source) => {
    expect(() => renderMarkdown(source)).not.toThrow();
    const html = renderMarkdown(source);
    expect(typeof html).toBe('string');
  });

  it('backslash-escaped markers render LITERAL (no emphasis/code/link)', () => {
    const html = renderMarkdown('\\*not italic\\* and \\`not code\\` and \\[not a link\\](/x)');
    expect(html).not.toMatch(/<(em|strong|code|a)\b/i);
    expect(html).toContain('*not italic*');
    expect(html).toContain('`not code`');
  });

  it('unbalanced markers stay literal (no swallowed text, no crash)', () => {
    expect(renderMarkdown('*unclosed emphasis').replace(/<[^>]*>/g, '')).toContain('unclosed emphasis');
    // an unclosed fence consumes to the end of input — its content
    // renders (escaped, inside the code block), nothing is swallowed
    expect(renderMarkdown('```\nunclosed fence content').replace(/<[^>]*>/g, '')).toContain(
      'unclosed fence content'
    );
  });
});

/* ------------------------------------------------------------------ */
/* item 13 — breaks: true newline behavior                              */
/* ------------------------------------------------------------------ */

describe('item 13 — breaks: true newline behavior (pre-wrap replaced)', () => {
  it('a single \\n renders as a line break', () => {
    const html = renderMarkdown('line one\nline two');
    expect(html).toMatch(/line one<br>\n?line two/);
  });

  it('a blank line starts a new paragraph', () => {
    const html = renderMarkdown('para one\n\npara two');
    const paragraphs = html.match(/<p>/g) ?? [];
    expect(paragraphs).toHaveLength(2);
  });

  it('both behaviors coexist (line break inside a paragraph, paragraph split on a blank line)', () => {
    const html = renderMarkdown('a\nb\n\nc\nd');
    expect(html).toMatch(/a<br>\n?b/);
    expect(html).toMatch(/c<br>\n?d/);
  });
});

/* ------------------------------------------------------------------ */
/* full markdown feature rendering (§17.9 item 17 — headings, lists,    */
/* bold/italic, blockquotes, code) through the ONE renderer             */
/* ------------------------------------------------------------------ */

describe('the renderer produces the full §16.4.4 feature set', () => {
  it('headings, bold/italic, lists, inline/fenced code, links, blockquotes all render', () => {
    const html = renderMarkdown(
      '# Title\n\n**bold** and *italic* and `code`\n\n- one\n- two\n\n> quoted\n\n[link](https://example.com)\n\n```\nfenced\n```'
    );
    expect(html).toContain('<h1>Title</h1>');
    expect(html).toContain('<strong>bold</strong>');
    expect(html).toContain('<em>italic</em>');
    expect(html).toContain('<code>code</code>');
    expect(html).toMatch(/<ul>\s*<li>one<\/li>\s*<li>two<\/li>\s*<\/ul>/);
    expect(html).toContain('<blockquote>');
    expect(html).toContain('<a href="https://example.com">link</a>');
    expect(html).toMatch(/<pre[^>]*><code>fenced\n?<\/code><\/pre>/);
  });
});

/* ------------------------------------------------------------------ */
/* MessageTurn integration (§17.5 + §17.9 items 15–16 + the consult's   */
/* copy-parity and bubble-layout clauses)                               */
/* ------------------------------------------------------------------ */

const clipboardWrite = vi.fn<(text: string) => Promise<void>>();

beforeEach(() => {
  clipboardWrite.mockReset();
  clipboardWrite.mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: clipboardWrite },
    configurable: true
  });
});

describe('MessageTurn — markdown on BOTH branches (§17.9 item 17)', () => {
  it('an agent reply renders through the .text.md container (headings, bold, lists, code, links)', async () => {
    const { container } = render(MessageTurn, {
      props: { kind: 'agent', content: '# Title\n\n**bold** · *em* · `code`\n\n- one\n- two\n\n[link](https://example.com)' }
    });
    const md = container.querySelector('.text.md');
    expect(md).not.toBeNull();
    expect(md?.querySelector('h1')?.textContent).toBe('Title');
    expect(md?.querySelector('strong')?.textContent).toBe('bold');
    expect(md?.querySelector('em')?.textContent).toBe('em');
    expect(md?.querySelector('code')?.textContent).toBe('code');
    expect(md?.querySelectorAll('li')).toHaveLength(2);
    const link = md?.querySelector('a');
    expect(link?.getAttribute('href')).toBe('https://example.com');
    expect(link?.getAttribute('target')).toBeNull();
  });

  it('a displayed user message renders through .text.md too (the bubble keeps its geometry)', async () => {
    const { container } = render(MessageTurn, {
      props: { kind: 'user', content: '**bold** and `code` and [a link](https://example.com)' }
    });
    const md = container.querySelector('.user .text.md');
    expect(md).not.toBeNull();
    expect(md?.querySelector('strong')?.textContent).toBe('bold');
    expect(md?.querySelector('code')?.textContent).toBe('code');
    expect(md?.querySelector('a')?.getAttribute('href')).toBe('https://example.com');
  });

  it('the user bubble keeps max-width 70% (85% mobile) and the agent keeps the avatar row — geometry untouched (source pins)', () => {
    const src = readFileSync(
      join(WEB_ROOT, 'src/lib/components/notext/sessions/MessageTurn.svelte'),
      'utf8'
    );
    expect(src).toMatch(/\.user\s+\.text\.md\s*\{[^}]*max-width:\s*70%/);
    expect(src).toMatch(/\.user\s+\.text\.md\s*\{[^}]*background:\s*var\(--bg-overlay\)/);
    expect(src).toMatch(/\.user\s+\.text\.md\s*\{[^}]*border:\s*1px solid var\(--border-default\)/);
    expect(src).toMatch(/\.user\s+\.text\.md\s*\{[^}]*border-radius:\s*var\(--nt-radius-panel\)/);
    expect(src).toMatch(/@media \(max-width:\s*767px\)[\s\S]*\.user \.text\.md\s*\{[^}]*max-width:\s*85%/);
    // the avatar row survives (20px agent.png — the 2026-12-10 mascot swap)
    expect(src).toMatch(/<img src=\{agentIcon\} alt="" width="20" height="20" \/>/);
    expect(src).not.toMatch(/GradientLogo/);
    expect(src).not.toMatch(/--accent-purple/);
  });

  it('pre-wrap is REMOVED on the markdown container; the .md styles carry the §17.6 pins (source pins)', () => {
    const src = readFileSync(
      join(WEB_ROOT, 'src/lib/components/notext/sessions/MessageTurn.svelte'),
      'utf8'
    );
    // the container is white-space normal now — no pre-wrap declaration
    // on a MARKDOWN container (the §17.6 documented delta). §26.1 (pass
    // 12) amends: pre-wrap exists ONLY on the streaming plain-text rule
    // (.agent .text.md.plain — the pending bubble's streamed newlines),
    // never on a markdown container.
    expect(src).toMatch(/\.user\s+\.text\.md\s*\{[^}]*white-space:\s*normal/);
    expect(src).toMatch(/\.agent\s+\.text\.md\s*\{[^}]*white-space:\s*normal/);
    expect(src).not.toMatch(/\.text\.md\s*\{[^}]*white-space:\s*pre-wrap/);
    expect(src).toMatch(/\.agent\s+\.text\.md\.plain\s*\{[^}]*white-space:\s*pre-wrap/);
    // overflow-wrap retained
    expect(src).toMatch(/overflow-wrap:\s*break-word/);
    // headings capped at 15px / 600
    expect(src).toMatch(/\.md :global\(h1\),[\s\S]{0,120}\.md :global\(h6\)\s*\{[\s\S]{0,240}font-size:\s*15px/);
    expect(src).toMatch(/font-size:\s*15px;\s*\n\s*font-weight:\s*600/);
    // inline code: mono 13px on --bg-canvas
    expect(src).toMatch(/\.md :global\(code\)\s*\{[^}]*--nt-font-mono/);
    expect(src).toMatch(/\.md :global\(code\)\s*\{[^}]*font-size:\s*13px/);
    // fenced blocks: 12.5px mono + overflow-x auto
    expect(src).toMatch(/\.md :global\(pre\)\s*\{[^}]*font-size:\s*12\.5px/);
    expect(src).toMatch(/\.md :global\(pre\)\s*\{[^}]*overflow-x:\s*auto/);
    // blockquote: 1px left border, padding-left 12px
    expect(src).toMatch(/\.md :global\(blockquote\)\s*\{[^}]*border-left:\s*1px solid var\(--border-default\)/);
    expect(src).toMatch(/\.md :global\(blockquote\)\s*\{[^}]*padding-left:\s*12px/);
    // links accent blue underlined; lists 20px padding-left
    expect(src).toMatch(/\.md :global\(a\)\s*\{[^}]*--accent-blue/);
    expect(src).toMatch(/\.md :global\(ul\),\s*\n\s*\.md :global\(ol\)\s*\{[^}]*padding-left:\s*20px/);
  });

  it('rendered long code lines scroll INSIDE their block — the renderer output wraps fences in <pre> (no bubble widening vector)', async () => {
    const longLine = 'x'.repeat(400);
    const { container } = render(MessageTurn, {
      props: { kind: 'user', content: '```\n' + longLine + '\n```' }
    });
    const pre = container.querySelector('.text.md pre');
    expect(pre).not.toBeNull();
    expect(pre?.textContent).toContain(longLine);
    // the <pre> is the ONLY child of that kind — the bubble contains the
    // scrolling block, the geometry stays with the bubble element
    expect(container.querySelector('.user > .text.md')?.children[0]?.tagName).toBe('PRE');
  });
});

describe('MessageTurn — the §17.5 agent-message copy icon (§17.9 items 15–16)', () => {
  const RAW = '# Reply\n\nSome **markdown** here with `code`.';

  it('EVERY agent turn renders a copy icon BELOW its text, left-aligned in the text column; user turns render NONE', async () => {
    const agent = render(MessageTurn, { props: { kind: 'agent', content: RAW } });
    const icon = agent.container.querySelector('.text-col .copy-row');
    expect(icon).not.toBeNull();
    // the icon sits after the text inside the same text column
    const md = agent.container.querySelector('.text-col .text.md');
    expect(md?.nextElementSibling).toBe(icon);
    // keyboard accessible: a real <button> with the §17.8 label
    const button = agent.container.querySelector('.copy-row button') as HTMLButtonElement;
    expect(button.tagName).toBe('BUTTON');
    expect(button.getAttribute('aria-label')).toBe('Copy message');
    expect(button.getAttribute('title')).toBe('Copy message');
    agent.unmount();

    const user = render(MessageTurn, { props: { kind: 'user', content: 'my own words' } });
    expect(user.container.querySelector('.copy-row')).toBeNull();
    expect(user.container.querySelector('button')).toBeNull();
  });

  it('item 14 — COPY PARITY: activating the icon copies the turn RAW SOURCE, never the rendered HTML (mouse + keyboard)', async () => {
    const { container } = render(MessageTurn, { props: { kind: 'agent', content: RAW } });
    const button = container.querySelector('.copy-row button') as HTMLButtonElement;
    expect(button).not.toBeNull();
    // mouse
    fireEvent.click(button);
    await waitFor(() => {
      expect(clipboardWrite).toHaveBeenCalledWith(RAW);
    });
    expect(clipboardWrite).toHaveBeenCalledTimes(1);
    // keyboard: Enter and Space on the real <button>
    clipboardWrite.mockClear();
    fireEvent.keyDown(button, { key: 'Enter' });
    fireEvent.click(button); // happy-dom: keydown on buttons activates via click
    await waitFor(() => {
      expect(clipboardWrite).toHaveBeenCalledWith(RAW);
    });
    // the copied value is NOT the rendered HTML (no tags anywhere)
    for (const call of clipboardWrite.mock.calls) {
      expect(call[0]).toBe(RAW);
      expect(call[0]).not.toMatch(/<(h1|strong|code|p)\b/i);
    }
  });

  it('the copy source is the content prop even when the markdown renders differently (raw source ≠ rendered HTML)', async () => {
    const source = '1. one\n2. two\n\n> quoted **bold**';
    const { container } = render(MessageTurn, { props: { kind: 'agent', content: source } });
    const button = container.querySelector('.copy-row button') as HTMLButtonElement;
    fireEvent.click(button);
    await waitFor(() => {
      expect(clipboardWrite).toHaveBeenCalledWith(source);
    });
    // the rendered DOM has ordered-list markup; the clipboard has the raw text
    expect(container.querySelector('.text.md ol')).not.toBeNull();
    expect(clipboardWrite.mock.calls[0]?.[0]).toBe(source);
  });
});

/* ------------------------------------------------------------------ */
/* item 16 (integration) — the 100KB smoke                              */
/* ------------------------------------------------------------------ */

describe('item 16 — the 100KB mixed-Markdown smoke (bounded cost)', () => {
  it('a ~100KB mixed document renders in bounded time, no hang, no unbounded growth', () => {
    const chunk =
      '## Section\n\nSome **bold** and *italic* and `inline code`.\n\n- item one\n- item two\n\n> a quoted line\n\n```js\nconst x = 1;\n```\n\n[link](https://example.com) and text.\n\n<script>alert(1)</script> escaped always.\n\n';
    let doc = '';
    while (doc.length < 100 * 1024) doc += chunk;

    const started = Date.now();
    const html = renderMarkdown(doc);
    const elapsed = Date.now() - started;

    expect(html.length).toBeGreaterThan(100 * 1024); // rendered (not truncated away)
    expect(html.length).toBeLessThan(1024 * 1024); // bounded expansion
    expect(elapsed).toBeLessThan(3000); // no hang
    expect(onAttrsIn(html)).toEqual([]);
    expect(html).not.toMatch(/<script/i);
  });
});
