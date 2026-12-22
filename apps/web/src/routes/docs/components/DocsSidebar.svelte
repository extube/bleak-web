<script lang="ts">
  /**
   * DocsSidebar — the fixed table of contents: nested groups with
   * smooth accordions (svelte slide) and an active-item indicator bar.
   * Clicking an item scrolls to its anchor via the shared onNavigate
   * callback; legal items (id "doc:<name>") open the legal documents.
   */
  import { slide } from 'svelte/transition';
  import type { NavGroup } from '../docsData';

  interface Props {
    groups: NavGroup[];
    /** Currently highlighted anchor id. */
    active: string;
    /** Anchor click handler (the page owns scrolling + hash). */
    onNavigate: (id: string) => void;
    /** Legal-document href resolver (locale-aware, provided by the page). */
    legalHref: (name: string) => string;
  }

  let { groups, active, onNavigate, legalHref }: Props = $props();

  /** Groups the user manually opened (auto-open also follows `active`). */
  let opened = $state<Record<string, boolean>>({});

  /** A group is open when it holds the active item or was clicked open. */
  function isOpen(group: NavGroup): boolean {
    return opened[group.id] ?? group.items.some((it) => it.id === active);
  }

  function toggle(group: NavGroup) {
    opened[group.id] = !isOpen(group);
  }
</script>

<nav class="sidebar" aria-label="Documentation">
  {#each groups as group (group.id)}
    <div class="group">
      <button
        type="button"
        class="group-btn"
        aria-expanded={isOpen(group)}
        onclick={() => toggle(group)}
      >
        <span>{group.label}</span>
        <span class="chev" class:open={isOpen(group)} aria-hidden="true">›</span>
      </button>
      {#if isOpen(group)}
        <ul transition:slide={{ duration: 180 }}>
          {#each group.items as item (item.id)}
            <li>
              {#if item.id.startsWith('doc:')}
                <!-- Legal documents live at their dedicated routes
                     /docs/<name>/<locale> — real links, not anchors. The
                     href IS built with resolve() (legalHref in the page);
                     the rule cannot see through the function call. -->
                <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
                <a class="item" href={legalHref(item.id.slice(4))}>{item.label}</a>
              {:else}
                <button
                  type="button"
                  class="item"
                  class:active={item.id === active}
                  aria-current={item.id === active ? 'true' : undefined}
                  onclick={() => onNavigate(item.id)}
                >
                  {item.label}
                </button>
              {/if}
            </li>
          {/each}
        </ul>
      {/if}
    </div>
  {/each}
</nav>

<style>
  .sidebar {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 8px;
    font-size: 13.5px;
  }
  .group-btn {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    border: none;
    background: transparent;
    color: var(--docs-text);
    font-size: 13.5px;
    font-weight: 700;
    text-align: left;
    padding: 8px 10px;
    border-radius: 7px;
    cursor: pointer;
  }
  .group-btn:hover {
    background: var(--docs-bg-raised);
  }
  .chev {
    color: var(--docs-text-muted);
    transition: transform 150ms ease-out;
    display: inline-block;
  }
  .chev.open {
    transform: rotate(90deg);
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0 0 2px;
    display: flex;
    flex-direction: column;
    gap: 1px;
  }
  .item {
    display: block;
    width: 100%;
    border: none;
    background: transparent;
    color: var(--docs-text-muted);
    font-size: 13px;
    text-align: left;
    text-decoration: none;
    padding: 6px 10px 6px 22px;
    border-radius: 7px;
    cursor: pointer;
    position: relative;
  }
  .item:hover {
    color: var(--docs-text);
    background: var(--docs-bg-raised);
  }
  /* The active indicator: a short accent bar on the left edge. */
  .item.active {
    color: var(--docs-accent);
    background: color-mix(in srgb, var(--docs-accent) 8%, transparent);
    font-weight: 600;
  }
  .item.active::before {
    content: '';
    position: absolute;
    left: 8px;
    top: 6px;
    bottom: 6px;
    width: 2px;
    border-radius: 2px;
    background: var(--docs-accent);
  }
</style>
