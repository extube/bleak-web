<script lang="ts">
  /**
   * EndpointCard — one documented endpoint: a color-coded HTTP method
   * badge, a monospace path with a one-click copy, description, the
   * parameter tables and tabbed request/response examples. The card is
   * an anchor target (`id`) so sidebar links can jump straight to it.
   */
  import type { Endpoint } from '../docsData';
  import CodeTabs from './CodeTabs.svelte';
  import ParamTable from './ParamTable.svelte';

  interface Props {
    endpoint: Endpoint;
  }

  let { endpoint }: Props = $props();

  let copied = $state(false);

  /** Badge tint per method (kept muted against the dark background). */
  const METHOD_COLOR: Record<string, string> = {
    GET: '#34d399',
    POST: '#60a5fa',
    PUT: '#fbbf24',
    PATCH: '#fbbf24',
    DELETE: '#f87171'
  };

  async function copyPath() {
    try {
      await navigator.clipboard.writeText(`${endpoint.method} ${endpoint.path}`);
      copied = true;
      setTimeout(() => (copied = false), 1600);
    } catch {
      // Non-secure context / denied permission — ignore, text is visible.
    }
  }

  // Request examples + the response example as one extra tab.
  const tabs = $derived([
    ...(endpoint.samples ?? []),
    ...(endpoint.response
      ? [{ label: 'Response', lang: 'json', code: endpoint.response }]
      : [])
  ]);
</script>

<article class="endpoint" id={endpoint.id}>
  <header class="head">
    <span class="method" style={`color:${METHOD_COLOR[endpoint.method] ?? 'var(--docs-text)'};border-color:color-mix(in srgb, ${METHOD_COLOR[endpoint.method] ?? '#fff'} 45%, transparent);background:color-mix(in srgb, ${METHOD_COLOR[endpoint.method] ?? '#fff'} 10%, transparent);`}>
      {endpoint.method}
    </span>
    <code class="path">{endpoint.path}</code>
    <button type="button" class="copy" onclick={copyPath} aria-label="Copy endpoint path">
      {copied ? 'Copied ✓' : 'Copy'}
    </button>
  </header>
  <div class="title">{endpoint.title}</div>
  {#if endpoint.desc}
    <p class="desc">{endpoint.desc}</p>
  {/if}
  {#if endpoint.params?.length}
    <ParamTable params={endpoint.params} />
  {/if}
  {#if tabs.length}
    <CodeTabs {tabs} />
  {/if}
</article>

<style>
  .endpoint {
    border: 1px solid var(--docs-border);
    border-radius: 12px;
    background: var(--docs-bg-raised);
    padding: 16px;
    display: grid;
    gap: 12px;
    scroll-margin-top: 72px;
  }
  .head {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
  }
  .method {
    font-family: var(--docs-mono);
    font-size: 11.5px;
    font-weight: 700;
    letter-spacing: 0.06em;
    border: 1px solid;
    border-radius: 6px;
    padding: 3px 8px;
    flex: none;
  }
  .path {
    font-family: var(--docs-mono);
    font-size: 13px;
    color: var(--docs-text);
    word-break: break-all;
  }
  .copy {
    margin-left: auto;
    border: 1px solid var(--docs-border);
    background: transparent;
    color: var(--docs-text-muted);
    font-size: 12px;
    padding: 3px 10px;
    border-radius: 6px;
    cursor: pointer;
    flex: none;
  }
  .copy:hover {
    color: var(--docs-text);
    border-color: var(--docs-accent);
  }
  .title {
    font-size: 15px;
    font-weight: 700;
    color: var(--docs-text);
  }
  .desc {
    margin: 0;
    font-size: 13.5px;
    line-height: 1.65;
    color: var(--docs-text-muted);
  }
</style>
