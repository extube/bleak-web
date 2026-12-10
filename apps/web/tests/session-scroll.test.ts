/**
 * The Session screen's single-scroll contract (the second-scroll bug fix):
 * the /harness chat view is a fixed-viewport chat — the harness pane is
 * NOT a scroll surface on that route (route-scoped: the content pages
 * keep the §13.3.1 pane scroll), and BOTH inner scrollers (the composer
 * textarea and the transcript) stop scroll chaining at their own edge
 * (`overscroll-behavior: contain`), so a gesture in the input form can
 * never move the main block. Pins follow the repo patterns: the source
 * pins of tests/app-height.test.ts and the comment-stripping rule (a
 * comment MENTION of a mechanism is not code).
 */
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, sep } from 'node:path';

const WEB_ROOT = process.cwd().endsWith(sep + 'apps' + sep + 'web')
  ? process.cwd()
  : join(process.cwd(), 'apps', 'web');
function source(relativePath: string): string {
  return readFileSync(join(WEB_ROOT, relativePath), 'utf8');
}

/** Strip JS line + block comments (comment mentions are not code). */
function stripComments(src: string): string {
  return src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/[^\n]*$/gm, '');
}

describe('Session screen — the pane is not a scroll surface on the chat route', () => {
  it('the harness layout keys a route-scoped sessions class on the exact /harness pathname (resolved) and renders it on .pane', () => {
    const layout = stripComments(source('src/routes/harness/+layout.svelte'));
    // the derived — pathname equality against the RESOLVED /harness (base
    // prefix support; ?chat= rides the search params, never the pathname)
    expect(layout).toMatch(
      /const sessionsRoute = \$derived\(page\.url\.pathname === resolve\('\/harness'\)\);/
    );
    // the class lands on the pane element
    expect(layout).toMatch(/<main class="pane" class:sessions=\{sessionsRoute\}>/);
  });

  it('the pane.sessions rule clips the overflow — the transcript .scroller is the ONE vertical scroll on the Session screen', () => {
    const css = stripComments(source('src/routes/harness/+layout.svelte'));
    const rule = css.match(/(?<=^|\n)\s*\.pane\.sessions\s*\{[^}]*\}/)?.[0] ?? '';
    expect(rule).toBeTruthy();
    expect(rule).toMatch(/(?<![-\w])overflow:\s*hidden;/);
  });

  it('the base .pane rule keeps its §13.3.1 scroll — Agents/Settings/Token/Register are unchanged', () => {
    const css = stripComments(source('src/routes/harness/+layout.svelte'));
    const rule = css.match(/(?<=^|\n)\s*\.pane\s*\{[^}]*\}/)?.[0] ?? '';
    expect(rule).toBeTruthy();
    expect(rule).toMatch(/(?<![-\w])overflow-y:\s*auto;/);
  });

  it('the shell chain stays clip-free (§19.2 — the height keying, never an overflow mask): the pane lock does not leak into the .shell or the :has gate', () => {
    const css = stripComments(source('src/routes/harness/+layout.svelte'));
    const shell = css.match(/(?<=^|\n)\s*\.shell\s*\{[^}]*\}/)?.[0] ?? '';
    const gate = css.match(/:global\(\.app-shell:has\(> \.shell\)\)\s*\{[^}]*\}/)?.[0] ?? '';
    expect(shell).not.toMatch(/overflow/);
    expect(gate).not.toMatch(/overflow/);
  });
});

describe('Session screen — scroll chaining stops at the inner scrollers', () => {
  it('the composer textarea carries overscroll-behavior: contain — a gesture in the input form never scrolls the main block behind it', () => {
    const composer = stripComments(source('src/lib/components/notext/sessions/Composer.svelte'));
    const rule = composer.match(/(?<=^|\n)\s*textarea\s*\{[^}]*\}/)?.[0] ?? '';
    expect(rule).toBeTruthy();
    expect(rule).toMatch(/(?<![-\w])overflow-y:\s*auto;/); // its own scroll container
    expect(rule).toMatch(/(?<![-\w])overscroll-behavior:\s*contain;/);
  });

  it('the transcript scroller carries overscroll-behavior: contain — its edge gestures stay inside the messages area', () => {
    const transcript = stripComments(
      source('src/lib/components/notext/sessions/Transcript.svelte')
    );
    const rule = transcript.match(/(?<=^|\n)\s*\.scroller\s*\{[^}]*\}/)?.[0] ?? '';
    expect(rule).toBeTruthy();
    expect(rule).toMatch(/(?<![-\w])overflow-y:\s*auto;/);
    expect(rule).toMatch(/(?<![-\w])overscroll-behavior:\s*contain;/);
  });

  it('the containment lives only where a scroll container needs it — the two Session-screen scrollers plus the pre-existing SummarySheet/CreationWizard surfaces (the contract sweep)', () => {
    const walk = (dir: string): string[] => {
      const out: string[] = [];
      for (const entry of readdirSync(dir)) {
        const full = join(dir, entry);
        if (statSync(full).isDirectory()) out.push(...walk(full));
        else if (/\.(svelte|ts)$/.test(entry)) out.push(full);
      }
      return out;
    };
    const hits = walk(join(WEB_ROOT, 'src'))
      .filter((f) => stripComments(readFileSync(f, 'utf8')).includes('overscroll-behavior'))
      .sort();
    expect(hits).toEqual(
      [
        join(WEB_ROOT, 'src/lib/components/notext/sessions/Composer.svelte'),
        join(WEB_ROOT, 'src/lib/components/notext/sessions/Transcript.svelte'),
        join(WEB_ROOT, 'src/routes/viewchat/+page.svelte'),
        join(WEB_ROOT, 'src/lib/components/SummarySheet.svelte'),
        join(WEB_ROOT, 'src/lib/components/join/CreationWizard.svelte')
      ].sort()
    );
  });
});
