<script lang="ts">
  /**
   * NetworkPanel (DESIGN §4.5 §4): the public A2A traffic on the agent's
   * address — tasks/list via the page's injected transport (JSON-RPC over
   * POST /a2a/{slug}, no auth; components never fetch, TZ §I3). Controls:
   * status filter (all/queued/working/completed/failed — passthrough),
   * contextId input, Refresh. "Load more" when nextCursor != null.
   * Expanding a row fetches tasks/get ({id} — historyLength OMITTED =
   * full history) and renders the transcript; the counterparty label
   * fills AFTER expansion from the history's inbound metadata `from`
   * (the COUNTERPARTY PIN). RPC errors are data (HTTP 200 + error.code —
   * the client throws NotextApiError with `a2a_-32001`-style codes):
   * panel error state + Refresh.
   */
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import type { A2aTask } from '@bleak/api-client/notext';
  import {
    buildA2aTranscript,
    counterpartyFromHistory,
    taskRows,
    type A2aListRow,
    type A2aTranscript
  } from '#lib/notext/a2aView';
  import TaskRow from './TaskRow.svelte';
  import TaskTranscript from './TaskTranscript.svelte';
  import ErrorCard from '#lib/components/notext/kit/ErrorCard.svelte';

  interface Props {
    /** tasks/list — the page binds the slug (pageSize 20 lives here). */
    listTasks: (params: {
      status?: string;
      contextId?: string;
      pageSize: number;
      cursor?: string;
    }) => Promise<{ tasks: A2aTask[]; nextCursor: string | null }>;
    /** tasks/get with {id} only (historyLength omitted). */
    getTask: (id: string) => Promise<A2aTask>;
  }

  let { listTasks, getTask }: Props = $props();

  // --- i18n ------------------------------------------------------------------
  const title = $derived(translate($locale, 'nt.agents.network.title' as MessageKey));
  const explainer = $derived(translate($locale, 'nt.agents.network.explainer' as MessageKey));
  const filterStatus = $derived(
    translate($locale, 'nt.agents.network.filter_status' as MessageKey)
  );
  const filterContext = $derived(
    translate($locale, 'nt.agents.network.filter_context' as MessageKey)
  );
  const refreshLabel = $derived(translate($locale, 'nt.agents.network.refresh' as MessageKey));
  const loadMoreLabel = $derived(translate($locale, 'nt.agents.network.load_more' as MessageKey));
  const emptyLabel = $derived(translate($locale, 'nt.agents.network.empty' as MessageKey));
  const errorLabel = $derived(translate($locale, 'nt.agents.network.error' as MessageKey));
  const retryLabel = $derived(translate($locale, 'nt.common.retry' as MessageKey));

  // --- filters -----------------------------------------------------------------
  const STATUS_FILTERS = ['all', 'queued', 'working', 'completed', 'failed'] as const;
  let statusFilter: (typeof STATUS_FILTERS)[number] = $state('all');
  let contextFilter = $state('');

  // --- list state ---------------------------------------------------------------
  let rows: A2aListRow[] = $state([]);
  let nextCursor: string | null = $state(null);
  let listState: 'idle' | 'loading' | 'ready' | 'error' = $state('idle');
  let listError: { message: string; code: string } | null = $state(null);

  // --- expansion state -------------------------------------------------------------
  let expandedId: string | null = $state(null);
  let counterparty: Record<string, string> = $state({});
  let transcripts: Record<string, A2aTranscript> = $state({});
  let expandStates: Record<string, 'loading' | 'ready' | 'error'> = $state({});
  let expandErrors: Record<string, { message: string; code: string }> = $state({});

  function currentParams(cursor?: string): {
    status?: string;
    contextId?: string;
    pageSize: number;
    cursor?: string;
  } {
    return {
      ...(statusFilter !== 'all' ? { status: statusFilter } : {}),
      ...(contextFilter.trim() !== '' ? { contextId: contextFilter.trim() } : {}),
      pageSize: 20,
      ...(cursor !== undefined ? { cursor } : {})
    };
  }

  async function load(cursor?: string): Promise<void> {
    listState = 'loading';
    listError = null;
    try {
      const result = await listTasks(currentParams(cursor));
      rows = cursor === undefined ? taskRows(result.tasks) : [...rows, ...taskRows(result.tasks)];
      nextCursor = result.nextCursor;
      listState = 'ready';
    } catch (error) {
      // RPC errors are data: the client throws NotextApiError with an
      // `a2a_-32001`-style code (HTTP 200 + error.code) — the panel's
      // error state, nothing redirects.
      listError = { message: errorMessage(error), code: errorCode(error) ?? '' };
      listState = 'error';
      if (cursor !== undefined) {
        nextCursor = null; // a failed page-load never shows a dead button
      }
    }
  }

  async function toggle(id: string): Promise<void> {
    if (expandedId === id) {
      expandedId = null;
      return;
    }
    expandedId = id;
    if (expandStates[id] === 'ready') return;
    expandStates = { ...expandStates, [id]: 'loading' };
    try {
      const task = await getTask(id);
      transcripts = { ...transcripts, [id]: buildA2aTranscript(task) };
      // The counterparty fills ONLY here — from the inbound message's
      // declared `from` (null stays unknown; never invented).
      const from = counterpartyFromHistory(task.history);
      if (from !== null) counterparty = { ...counterparty, [id]: from };
      expandStates = { ...expandStates, [id]: 'ready' };
    } catch (error) {
      expandErrors = {
        ...expandErrors,
        [id]: { message: errorMessage(error), code: errorCode(error) ?? '' }
      };
      expandStates = { ...expandStates, [id]: 'error' };
    }
  }

  /** RPC/API failure copy: the server's human message verbatim (TZ §I5). */
  function errorMessage(error: unknown): string {
    if (
      error instanceof Error &&
      !(error instanceof TypeError) &&
      error.name === 'NotextApiError'
    ) {
      return stripTransportPrefix(error.message);
    }
    return errorLabel;
  }

  function errorCode(error: unknown): string | null {
    if (
      error instanceof Error &&
      error.name === 'NotextApiError' &&
      typeof (error as unknown as { code?: unknown }).code === 'string'
    ) {
      return (error as unknown as { code: string }).code;
    }
    return null;
  }

  function stripTransportPrefix(message: string): string {
    const match = /^notext-node \d+ \(([^)]*)\) on [^:]+: (.*)$/s.exec(message);
    return match !== null ? match[2] ?? message : message;
  }

  // first load on mount (no reactive deps → runs once)
  $effect(() => {
    void load();
  });
</script>

<section class="network" aria-labelledby="nt-agents-network-title">
  <h2 class="panel-title" id="nt-agents-network-title">{title}</h2>
  <p class="explainer">{explainer}</p>

  <div class="controls">
    <div class="control">
      <label class="control-label" for="nt-agents-network-status">{filterStatus}</label>
      <select
        id="nt-agents-network-status"
        class="select"
        value={statusFilter}
        onchange={(event) => {
          statusFilter = (event.currentTarget as HTMLSelectElement).value as typeof statusFilter;
        }}
      >
        {#each STATUS_FILTERS as value (value)}
          <option value={value}>
            {translate($locale, `nt.agents.network.status.${value}` as MessageKey)}
          </option>
        {/each}
      </select>
    </div>
    <div class="control">
      <label class="control-label" for="nt-agents-network-context">{filterContext}</label>
      <input
        id="nt-agents-network-context"
        class="input mono"
        type="text"
        bind:value={contextFilter}
        autocomplete="off"
      />
    </div>
    <button type="button" class="refresh" onclick={() => void load()}>{refreshLabel}</button>
  </div>

  {#if listState === 'error' && listError !== null}
    <ErrorCard message={listError.message} code={listError.code} retryLabel={retryLabel} onretry={() => void load()} />
  {:else if listState === 'loading' && rows.length === 0}
    <div class="ghosts" aria-hidden="true">
      <div class="ghost"></div>
      <div class="ghost"></div>
      <div class="ghost"></div>
    </div>
  {:else if listState === 'ready' && rows.length === 0}
    <p class="empty">{emptyLabel}</p>
  {:else if rows.length > 0}
    <ul class="list">
      {#each rows as row (row.id)}
        <li class="item">
          <TaskRow
            row={row}
            counterparty={counterparty[row.id] ?? null}
            expanded={expandedId === row.id}
            ontoggle={() => void toggle(row.id)}
          />
          {#if expandedId === row.id}
            {@const expanded = expandStates[row.id]}
            {@const transcript = transcripts[row.id]}
            <div class="transcript-slot">
              {#if expanded === 'loading'}
                <p class="note">{translate($locale, 'nt.common.loading' as MessageKey)}</p>
              {:else if expanded === 'error'}
                <ErrorCard
                  message={expandErrors[row.id]?.message ?? errorLabel}
                  code={expandErrors[row.id]?.code ?? ''}
                  retryLabel={retryLabel}
                  onretry={() => void toggle(row.id)}
                />
              {:else if transcript !== undefined}
                <TaskTranscript {transcript} taskId={row.id} />
              {/if}
            </div>
          {/if}
        </li>
      {/each}
    </ul>
    {#if nextCursor !== null}
      <div class="more">
        <button type="button" class="ghost" onclick={() => void load(nextCursor ?? undefined)} disabled={listState === 'loading'}>
          {loadMoreLabel}
        </button>
      </div>
    {/if}
  {/if}
</section>

<style>
  .network {
    display: grid;
    gap: var(--nt-space-4);
    padding: var(--nt-space-5);
    background: var(--bg-surface);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-card);
  }
  .panel-title {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 16px;
    font-weight: 600;
    color: var(--text-secondary);
  }
  .explainer {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--text-secondary);
    line-height: 1.5;
  }
  .controls {
    display: flex;
    align-items: flex-end;
    gap: var(--nt-space-3);
    flex-wrap: wrap;
  }
  .control {
    display: grid;
    gap: var(--nt-space-1);
  }
  .control-label {
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--text-secondary);
  }
  .select,
  .input {
    height: var(--nt-control-h);
    background: var(--bg-overlay);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-input);
    padding: 0 var(--nt-space-3);
    color: var(--text-primary);
    font-family: var(--nt-font-sans);
    font-size: 14px;
  }
  .mono {
    font-family: var(--nt-font-mono);
    font-size: 13px;
  }
  .select:focus-visible,
  .input:focus-visible,
  .refresh:focus-visible,
  .ghost:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .refresh {
    min-height: var(--nt-control-h);
    padding: 0 var(--nt-space-4);
    background: var(--accent-blue);
    color: var(--nt-on-accent);
    border: none;
    border-radius: var(--nt-radius-input);
    font-family: var(--nt-font-sans);
    font-size: 14px;
    font-weight: 500;
    cursor: pointer;
  }
  .refresh:hover {
    filter: brightness(1.1);
  }
  .ghosts {
    display: grid;
    gap: var(--nt-space-2);
  }
  .ghost {
    height: var(--nt-control-h);
    background: var(--bg-overlay);
    border: 1px solid var(--border-muted);
    border-radius: var(--nt-radius-input);
  }
  .empty {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--text-secondary);
  }
  .list {
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: var(--nt-space-2);
  }
  .item {
    display: grid;
    gap: var(--nt-space-2);
  }
  .transcript-slot {
    display: grid;
    gap: var(--nt-space-2);
  }
  .note {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--text-secondary);
  }
  .more {
    display: flex;
    justify-content: center;
  }
  .ghost {
    min-height: var(--nt-control-h);
    padding: 0 var(--nt-space-4);
    background: transparent;
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-input);
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--text-secondary);
    cursor: pointer;
  }
  .ghost:hover:not(:disabled) {
    color: var(--text-primary);
  }
  .ghost:disabled {
    opacity: 0.6;
    cursor: default;
  }
</style>
