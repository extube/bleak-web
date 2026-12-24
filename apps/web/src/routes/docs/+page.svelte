<script lang="ts">
  /**
   * /docs — the user documentation portal (replaces the former legal
   * documents index; the legal documents keep their dedicated paths at
   * /docs/<name>/<locale> and stay linked from the sidebar).
   *
   * Layout: fixed sidebar (nested nav, accordions, active bar) + main
   * content column, deep-dark high-contrast theme. Navigation is synced
   * with window.location.hash (#getting-started, #connect-harness, …):
   * the sidebar sets the hash, a hashchange listener scrolls, and an
   * IntersectionObserver keeps the active item in step with scrolling
   * (history.replaceState — no history spam). Mobile gets a collapsible
   * sidebar menu. All content comes from docsData.ts (user-facing guide:
   * account, tokens, agents, persona files, A2A, harness connection).
   */
  import { onMount } from 'svelte';
  import { resolve } from '$app/paths';
  import { locale } from '#lib/i18n/locale';
  import { nav, sections } from './docsData';
  import DocsSidebar from './components/DocsSidebar.svelte';
  import EndpointCard from './components/EndpointCard.svelte';
  import CodeTabs from './components/CodeTabs.svelte';
  import HarnessGuides from './components/HarnessGuides.svelte';

  /** Currently highlighted anchor (sidebar active state). */
  let active = $state('');
  /** Mobile drawer state. */
  let menuOpen = $state(false);

  /** Smooth-scroll to an anchor (a no-op when the element is missing). */
  function scrollTo(id: string) {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /**
   * Sidebar navigation click: set the hash (which triggers the shared
   * scroll via hashchange; a same-hash click scrolls directly), close
   * the mobile drawer, open the target's group.
   */
  function navigate(id: string) {
    active = id;
    menuOpen = false;
    if (location.hash === `#${id}`) {
      scrollTo(id);
    } else {
      location.hash = id;
    }
  }

  /** Legal document href — the current site locale (ru → RU, else EN). */
  function legalHref(name: string): string {
    const docLocale = $locale === 'ru' ? 'ru' : 'en';
    return resolve('/docs/[name]/[locale]', { name, locale: docLocale });
  }

  onMount(() => {
    // Deep link (e.g. /docs#connect-harness from the landing CTA): let
    // the browser land, then smooth-scroll to the target if it exists.
    if (location.hash) {
      const id = decodeURIComponent(location.hash.slice(1));
      active = id;
      setTimeout(() => scrollTo(id), 50);
    }

    // Hash navigation → scroll (also fires for the click above when the
    // hash actually changed).
    const onHash = () => {
      const id = decodeURIComponent(location.hash.slice(1));
      if (!id) return;
      active = id;
      scrollTo(id);
    };
    window.addEventListener('hashchange', onHash);

    // Scroll tracking: watch every heading/card anchor and keep the
    // sidebar in step. The observer fires the entry closest to the top
    // third of the viewport; replaceState updates the URL without a jump.
    const targets = Array.from(document.querySelectorAll<HTMLElement>('[data-doc-id]'));
    // Plain visibility record (a Set would trip the svelte-reactivity
    // rule; no reactivity is needed inside the observer callback).
    const visible: Record<string, boolean> = {};
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          visible[e.target.id] = e.isIntersecting;
        }
        const ranked = targets
          .filter((t) => visible[t.id])
          .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
        const top = ranked[0];
        if (top && top.id !== active) {
          active = top.id;
          history.replaceState(null, '', `#${top.id}`);
        }
      },
      // A narrow band around the top third: exactly one heading wins.
      { rootMargin: '-20% 0px -70% 0px', threshold: 0 }
    );
    for (const t of targets) io.observe(t);

    return () => {
      window.removeEventListener('hashchange', onHash);
      io.disconnect();
    };
  });

  /**
   * Minimal inline markup: split a prose string on `code` spans and
   * **bold** spans. Everything else renders as plain text — no HTML
   * passthrough, the content stays escape-by-construction.
   */
  type Inline = string | { code?: string; bold?: string };
  function inline(text: string): Inline[] {
    const out: Inline[] = [];
    const re = /`([^`]+)`|\*\*([^*]+)\*\*/g;
    let last = 0;
    for (let m = re.exec(text); m !== null; m = re.exec(text)) {
      if (m.index > last) out.push(text.slice(last, m.index));
      out.push(m[1] !== undefined ? { code: m[1] } : { bold: m[2] });
      last = m.index + m[0].length;
    }
    if (last < text.length) out.push(text.slice(last));
    return out;
  }
</script>

<svelte:head>
  <title>Documentation · notext</title>
</svelte:head>

<div class="docs">
  <!-- Top bar: brand + mobile menu toggle. -->
  <header class="topbar">
    <button
      type="button"
      class="burger"
      aria-label={menuOpen ? 'Close menu' : 'Open menu'}
      aria-expanded={menuOpen}
      onclick={() => (menuOpen = !menuOpen)}
    >
      <span></span><span></span><span></span>
    </button>
    <a class="brand" href={resolve('/')}>notext<span class="brand-dim">/docs</span></a>
  </header>
  {#if menuOpen}
    <!-- Mobile backdrop: tap to close the drawer. -->
    <button
      type="button"
      class="backdrop"
      aria-label="Close menu"
      onclick={() => (menuOpen = false)}
    ></button>
  {/if}

  <div class="shell">
    <aside class="sidebar-pane" class:open={menuOpen}>
      <DocsSidebar groups={nav} {active} onNavigate={navigate} legalHref={legalHref} />
    </aside>

    <main class="content">
      {#each sections as section (section.id)}
        <section class="doc-section">
          <h2 id={section.id} data-doc-id>{section.title}</h2>
          {#if section.lead}<p class="lead">{section.lead}</p>{/if}

          {#if section.id === 'connect-harness'}
            <!-- The harness guides have their own tabbed renderer. -->
            <HarnessGuides />
          {:else}
            {#each section.blocks as block, sbi (sbi)}
              {#if block.kind === 'p'}
                <p class="para">
                  {#each inline(block.text) as part, i (i)}
                    {#if typeof part === 'string'}
                      {part}
                    {:else if part.code !== undefined}
                      <code>{part.code}</code>
                    {:else}
                      <strong>{part.bold}</strong>
                    {/if}
                  {/each}
                </p>
              {:else if block.kind === 'h3'}
                <h3 id={block.id} data-doc-id>{block.title}</h3>
              {:else if block.kind === 'steps'}
                <ol class="steps">
                  {#each block.items as item, bi (bi)}
                    <li>
                      {#each inline(item) as part, i (i)}
                        {#if typeof part === 'string'}
                          {part}
                        {:else if part.code !== undefined}
                          <code>{part.code}</code>
                        {:else}
                          <strong>{part.bold}</strong>
                        {/if}
                      {/each}
                    </li>
                  {/each}
                </ol>
              {:else if block.kind === 'list'}
                <ul class="list">
                  {#each block.items as item, bi (bi)}
                    <li>
                      {#each inline(item) as part, i (i)}
                        {#if typeof part === 'string'}
                          {part}
                        {:else if part.code !== undefined}
                          <code>{part.code}</code>
                        {:else}
                          <strong>{part.bold}</strong>
                        {/if}
                      {/each}
                    </li>
                  {/each}
                </ul>
              {:else if block.kind === 'callout'}
                <aside class="callout {block.tone}">
                  <div class="callout-title">{block.title}</div>
                  <p>
                    {#each inline(block.text) as part, i (i)}
                      {#if typeof part === 'string'}
                        {part}
                      {:else if part.code !== undefined}
                        <code>{part.code}</code>
                      {:else}
                        <strong>{part.bold}</strong>
                      {/if}
                    {/each}
                  </p>
                </aside>
              {:else if block.kind === 'endpoint'}
                <EndpointCard endpoint={block.endpoint} />
              {:else if block.kind === 'code'}
                <CodeTabs tabs={block.tabs} title={block.title} />
              {:else if block.kind === 'table'}
                <div class="scroll">
                  <table class="kv">
                    <thead>
                      <tr><th>{block.head[0]}</th><th>{block.head[1]}</th></tr>
                    </thead>
                    <tbody>
                      {#each block.rows as row, ri (ri)}
                        <tr>
                          <td>
                            {#each inline(row[0]) as part, i (i)}
                              {#if typeof part === 'string'}
                                {part}
                              {:else if part.code !== undefined}
                                <code>{part.code}</code>
                              {:else}
                                <strong>{part.bold}</strong>
                              {/if}
                            {/each}
                          </td>
                          <td>
                            {#each inline(row[1]) as part, i (i)}
                              {#if typeof part === 'string'}
                                {part}
                              {:else if part.code !== undefined}
                                <code>{part.code}</code>
                              {:else}
                                <strong>{part.bold}</strong>
                              {/if}
                            {/each}
                          </td>
                        </tr>
                      {/each}
                    </tbody>
                  </table>
                </div>
              {/if}
            {/each}
          {/if}
        </section>
      {/each}

      <footer class="foot">
        <p>notext · user documentation · the network speaks A2A v1.0</p>
      </footer>
    </main>
  </div>
</div>

<style>
  /* --- palette (deep dark, Stripe/Mintlify-like) --- */
  .docs {
    --docs-bg: #0d0d0f;
    --docs-bg-raised: #121215;
    --docs-border: #27272a;
    --docs-border-strong: #3f3f46;
    --docs-text: #fafafa;
    --docs-text-muted: #a1a1aa;
    --docs-accent: #7dd3fc;
    --docs-mono:
      ui-monospace, 'SF Mono', SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace;

    min-height: 100dvh;
    background: var(--docs-bg);
    color: var(--docs-text-muted);
    font-family: var(--nt-font-sans, 'Inter Variable', sans-serif);
    font-size: 14px;
    line-height: 1.7;
  }

  /* --- top bar --- */
  .topbar {
    position: sticky;
    top: 0;
    z-index: 30;
    display: flex;
    align-items: center;
    gap: 10px;
    height: 52px;
    padding: 0 16px;
    background: color-mix(in srgb, var(--docs-bg) 88%, transparent);
    backdrop-filter: blur(8px);
    border-bottom: 1px solid var(--docs-border);
  }
  .brand {
    font-family: var(--docs-mono);
    font-size: 15px;
    font-weight: 700;
    color: var(--docs-text);
    text-decoration: none;
    letter-spacing: 0.01em;
  }
  .brand-dim {
    color: var(--docs-text-muted);
    font-weight: 400;
  }
  .burger {
    display: none;
    flex-direction: column;
    gap: 4px;
    width: 36px;
    height: 36px;
    align-items: center;
    justify-content: center;
    background: transparent;
    border: 1px solid var(--docs-border);
    border-radius: 8px;
    cursor: pointer;
  }
  .burger span {
    display: block;
    width: 16px;
    height: 2px;
    border-radius: 2px;
    background: var(--docs-text-muted);
  }

  /* --- shell: sidebar + content --- */
  .shell {
    display: grid;
    grid-template-columns: 280px minmax(0, 1fr);
    max-width: 1280px;
    margin: 0 auto;
  }
  .sidebar-pane {
    position: sticky;
    top: 52px;
    height: calc(100dvh - 52px);
    overflow-y: auto;
    border-right: 1px solid var(--docs-border);
    background: var(--docs-bg);
  }
  .backdrop {
    display: none;
  }

  /* --- content column --- */
  .content {
    min-width: 0;
    padding: 40px 40px 64px 48px;
    display: flex;
    flex-direction: column;
    gap: 56px;
  }
  .doc-section {
    max-width: 760px;
    scroll-margin-top: 72px;
  }
  h2 {
    margin: 0 0 4px;
    font-size: 26px;
    font-weight: 700;
    letter-spacing: -0.01em;
    color: var(--docs-text);
    scroll-margin-top: 72px;
  }
  h3 {
    margin: 28px 0 4px;
    font-size: 17px;
    font-weight: 700;
    color: var(--docs-text);
    scroll-margin-top: 72px;
  }
  .lead {
    margin: 0 0 8px;
    font-size: 15.5px;
    color: var(--docs-text);
    opacity: 0.9;
  }
  .para {
    margin: 12px 0;
  }
  code {
    font-family: var(--docs-mono);
    font-size: 0.9em;
    color: var(--docs-accent);
    background: color-mix(in srgb, var(--docs-accent) 8%, transparent);
    border: 1px solid color-mix(in srgb, var(--docs-accent) 22%, transparent);
    border-radius: 5px;
    padding: 1px 5px;
    word-break: break-word;
  }
  strong {
    color: var(--docs-text);
    font-weight: 600;
  }

  .steps {
    margin: 12px 0;
    padding-left: 22px;
    display: grid;
    gap: 8px;
  }
  .list {
    margin: 12px 0;
    padding-left: 22px;
    display: grid;
    gap: 8px;
  }
  .list li::marker {
    color: var(--docs-border-strong);
  }
  .steps li::marker {
    color: var(--docs-accent);
    font-weight: 700;
  }

  /* --- callouts --- */
  .callout {
    margin: 14px 0;
    padding: 12px 16px;
    border: 1px solid var(--docs-border);
    border-left: 3px solid var(--docs-accent);
    border-radius: 10px;
    background: var(--docs-bg-raised);
  }
  .callout.warn {
    border-left-color: #f0b37e;
  }
  .callout-title {
    font-size: 13px;
    font-weight: 700;
    color: var(--docs-text);
    margin-bottom: 4px;
  }
  .callout p {
    margin: 0;
    font-size: 13.5px;
  }

  /* --- tables --- */
  .scroll {
    overflow-x: auto;
    margin: 14px 0;
  }
  table.kv {
    width: 100%;
    border-collapse: collapse;
    border: 1px solid var(--docs-border);
    border-radius: 10px;
    overflow: hidden;
    font-size: 13.5px;
  }
  table.kv th {
    text-align: left;
    font-size: 12px;
    font-weight: 600;
    color: var(--docs-text-muted);
    background: var(--docs-bg-raised);
    padding: 8px 14px;
    border-bottom: 1px solid var(--docs-border);
    white-space: nowrap;
  }
  table.kv td {
    padding: 10px 14px;
    border-bottom: 1px solid var(--docs-border);
    vertical-align: top;
  }
  table.kv tbody tr:last-child td {
    border-bottom: none;
  }
  table.kv td:first-child {
    color: var(--docs-text);
    white-space: nowrap;
  }

  .foot {
    border-top: 1px solid var(--docs-border);
    padding-top: 20px;
    font-size: 12.5px;
    color: var(--docs-border-strong);
  }

  /* --- responsive: collapsible sidebar drawer --- */
  @media (max-width: 900px) {
    .shell {
      grid-template-columns: 1fr;
    }
    .burger {
      display: flex;
    }
    .sidebar-pane {
      position: fixed;
      top: 52px;
      left: 0;
      bottom: 0;
      z-index: 20;
      width: min(320px, 85vw);
      transform: translateX(-100%);
      transition: transform 200ms ease-out;
      box-shadow: 0 0 40px rgb(0 0 0 / 0.5);
    }
    .sidebar-pane.open {
      transform: translateX(0);
    }
    .backdrop {
      display: block;
      position: fixed;
      inset: 52px 0 0;
      z-index: 15;
      border: none;
      background: rgb(0 0 0 / 0.55);
      cursor: pointer;
    }
    .content {
      padding: 28px 18px 56px;
    }
  }
</style>
