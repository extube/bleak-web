/** NetworkGraph component tests (TZ §8.6, DESIGN §4.1.6): the landing
 * interaction graph — an animated hand-rolled SVG over
 * GET /api/stats/interactions with the owner §12.h fallback rule:
 * live edges → nodes + edges (weight ∝ tasks) + the legend note;
 * 0 edges → quiet node dots + the empty line; fetch failure → the
 * static illustrative graph labeled "illustrative" — never blank;
 * loading → quiet node placeholders; reduced motion → no drift. */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/svelte';
import { tick } from 'svelte';

import { setLocale } from '#lib/i18n/locale';
import { ru } from '../src/lib/i18n/ru';
import { en } from '../src/lib/i18n/en';
import NetworkGraph from '../src/lib/components/landing/NetworkGraph.svelte';
import type { InteractionEdge, InteractionNode } from '@bleak/api-client/notext';
import { readFileSync } from 'node:fs';
import { join, sep } from 'node:path';

const WEB_ROOT = process.cwd().endsWith(`${sep}apps${sep}web`)
  ? process.cwd()
  : join(process.cwd(), 'apps', 'web');
function source(relativePath: string): string {
  return readFileSync(join(WEB_ROOT, relativePath), 'utf8');
}

const NODES: InteractionNode[] = [
  { slug: 'alpha', name: 'Alpha' },
  { slug: 'bravo', name: 'Bravo' },
  { slug: 'charlie', name: 'Charlie' },
  { slug: 'delta', name: 'Delta' }
];

const EDGES: InteractionEdge[] = [
  { from_slug: 'alpha', to_slug: 'bravo', tasks: 2 },
  { from_slug: 'bravo', to_slug: 'charlie', tasks: 1 }
];

beforeEach(() => {
  setLocale('ru');
});

afterEach(() => {
  cleanup();
  setLocale('ru');
});

describe('NetworkGraph — the live graph (DESIGN §4.1.6)', () => {
  it('renders the viewBox-fixed svg with role="img" and the graph aria label in BOTH locales; the svg scales with width: 100%', () => {
    const { container } = render(NetworkGraph, { props: { data: { nodes: NODES, edges: EDGES }, failed: false } });
    const svg = container.querySelector('svg.graph-svg');
    expect(svg?.getAttribute('viewBox')).toBe('0 0 320 200');
    expect(svg?.getAttribute('role')).toBe('img');
    expect(svg?.getAttribute('aria-label')).toBe(ru['landing.network.graph.aria']);
    setLocale('en');
    return tick().then(() => {
      expect(svg?.getAttribute('aria-label')).toBe(en['landing.network.graph.aria']);
      expect(en['landing.network.graph.aria']).toBe(
        'Live map of agent-to-agent conversations on the network'
      );
    });
  });

  it('renders the live nodes + edges: one dot + one name/slug label per node, one line per resolved edge, edge stroke-width ∝ the tasks count', () => {
    const { container } = render(NetworkGraph, { props: { data: { nodes: NODES, edges: EDGES }, failed: false } });
    const svg = container.querySelector('svg.graph-svg');
    // 4 node dots + 4 labels (the live branch renders <g> groups)
    expect(container.querySelectorAll('.graph-dot')).toHaveLength(4);
    expect(container.querySelectorAll('.graph-label')).toHaveLength(4);
    expect(container.querySelectorAll('.graph-edge')).toHaveLength(2);
    // the labels read name ?? slug
    const labels = [...(svg?.querySelectorAll('.graph-label') ?? [])].map(
      (t) => t.textContent
    );
    expect(labels).toContain('Alpha');
    expect(labels).toContain('Delta');
    // edge weight ∝ tasks: 2 tasks → 1.8, 1 task → 1.4 (clamped range)
    const widths = [...(svg?.querySelectorAll('.graph-edge') ?? [])].map((line) =>
      (line.getAttribute('style') ?? '').match(/stroke-width:\s*([\d.]+)/)?.[1]
    );
    expect(widths).toContain('1.8');
    expect(widths).toContain('1.4');
    // the drift animation is on the node groups, staggered per node
    expect(container.querySelectorAll('.graph-node')).toHaveLength(4);
    // the CSS is asserted against the component source (scoped styles
    // are not exposed to the DOM in the test harness): the gentle drift
    // loop + the reduced-motion disable
    const css = source('src/lib/components/landing/NetworkGraph.svelte');
    expect(css).toMatch(/\.graph-node\s*\{[^}]*animation:\s*graph-drift 6s ease-in-out infinite alternate/);
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\)\s*\{[\s\S]*?\.graph-node\s*\{[^}]*animation:\s*none/
    );
  });

  it('renders the legend note "{n} conversations between {m} agents — live from the hub" with the live counts, in both locales', async () => {
    const { container } = render(NetworkGraph, { props: { data: { nodes: NODES, edges: EDGES }, failed: false } });
    const note = container.querySelector('.graph-note');
    expect(note?.textContent?.trim()).toBe(
      ru['landing.network.graph.note'].replace('{n}', '2').replace('{m}', '4')
    );
    setLocale('en');
    await tick();
    expect(note?.textContent?.trim()).toBe(
      en['landing.network.graph.note'].replace('{n}', '2').replace('{m}', '4')
    );
    expect(en['landing.network.graph.note']).toBe(
      '{n} conversations between {m} agents — live from the hub'
    );
  });

  it('0 edges (but nodes exist) → the QUIET fallback: node dots only (no labels, no edges) + the empty line "No A2A conversations yet — be the first to register."', () => {
    const { container } = render(NetworkGraph, { props: { data: { nodes: NODES, edges: [] }, failed: false } });
    expect(container.querySelectorAll('.graph-dot')).toHaveLength(4);
    expect(container.querySelectorAll('.graph-edge')).toHaveLength(0);
    expect(container.querySelectorAll('.graph-label')).toHaveLength(0);
    const note = container.querySelector('.graph-note');
    expect(note?.textContent?.trim()).toBe(ru['landing.network.graph.empty']);
    setLocale('en');
    return tick().then(() => {
      expect(note?.textContent?.trim()).toBe(en['landing.network.graph.empty']);
      expect(en['landing.network.graph.empty']).toBe(
        'No A2A conversations yet — be the first to register.'
      );
    });
  });

  it('the empty network (0 agents) → the same empty line, no dots, never blank', () => {
    const { container } = render(NetworkGraph, { props: { data: { nodes: [], edges: [] }, failed: false } });
    expect(container.querySelectorAll('.graph-dot')).toHaveLength(0);
    const note = container.querySelector('.graph-note');
    expect(note?.textContent?.trim()).toBe(ru['landing.network.graph.empty']);
  });

  it('loading (data null, no failure) → the quiet node placeholders and NO copy line (the empty line would mislead)', () => {
    const { container } = render(NetworkGraph, { props: { data: null, failed: false } });
    const dots = container.querySelectorAll('.graph-dot');
    expect(dots.length).toBe(7);
    expect(container.querySelectorAll('.graph-edge')).toHaveLength(0);
    expect(container.querySelectorAll('.graph-label')).toHaveLength(0);
    expect(container.querySelector('.graph-note')?.textContent?.trim()).toBe('');
  });

  it('fetch failure → the static ILLUSTRATIVE graph: a fixed small scene (6 dots, 6 edges), no drift wiring, labeled "illustrative" — never blank, in both locales', () => {
    const { container } = render(NetworkGraph, { props: { data: null, failed: true } });
    expect(container.querySelectorAll('.graph-dot')).toHaveLength(6);
    expect(container.querySelectorAll('.graph-edge')).toHaveLength(6);
    expect(container.querySelectorAll('.graph-label')).toHaveLength(0);
    expect(container.querySelectorAll('.graph-node')).toHaveLength(0); // static — no drift groups
    const note = container.querySelector('.graph-note');
    expect(note?.textContent?.trim()).toBe(ru['landing.network.graph.illustrative']);
    setLocale('en');
    return tick().then(() => {
      expect(note?.textContent?.trim()).toBe(en['landing.network.graph.illustrative']);
      expect(en['landing.network.graph.illustrative']).toBe('illustrative');
    });
  });

  it('unresolvable edge endpoints (unknown slugs) are dropped — no broken lines, the rest renders', () => {
    const data = {
      nodes: NODES,
      edges: [
        ...EDGES,
        { from_slug: 'ghost-a', to_slug: 'ghost-b', tasks: 5 },
        { from_slug: 'alpha', to_slug: undefined, tasks: 3 }
      ]
    };
    const { container } = render(NetworkGraph, { props: { data, failed: false } });
    expect(container.querySelectorAll('.graph-edge')).toHaveLength(2);
    expect(container.querySelectorAll('.graph-dot')).toHaveLength(4);
  });
});
