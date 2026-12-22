<script lang="ts">
  /**
   * ParamTable — the parameter table of an EndpointCard: one row per
   * parameter (name badge, type, required, description), grouped by
   * location (Path / Query / Body / Header).
   */
  import type { Param } from '../docsData';

  interface Props {
    params: Param[];
  }

  let { params }: Props = $props();

  /** Group label per location, in display order. */
  const LOC_LABEL: Record<Param['loc'], string> = {
    path: 'Path',
    query: 'Query',
    body: 'Body',
    header: 'Header'
  };
  const LOCS = ['path', 'query', 'body', 'header'] as const;
  /** Locations actually present in this table. */
  const used = $derived(LOCS.filter((loc) => params.some((p) => p.loc === loc)));
</script>

<div class="ptables">
  {#each used as loc (loc)}
    <div class="loc-label">{LOC_LABEL[loc]} parameters</div>
    <div class="scroll">
      <table>
        <thead>
          <tr>
            <th>Parameter</th>
            <th>Type</th>
            <th>Required</th>
            <th>Description</th>
          </tr>
        </thead>
        <tbody>
          {#each params.filter((p) => p.loc === loc) as p (p.name)}
            <tr>
              <td>
                <span class="name">{p.name}</span>
              </td>
              <td><code class="type">{p.type}</code></td>
              <td>
                {#if p.required}
                  <span class="req">required</span>
                {:else}
                  <span class="opt">optional</span>
                {/if}
              </td>
              <td class="desc">{p.desc}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/each}
</div>

<style>
  .ptables {
    display: grid;
    gap: 10px;
  }
  .loc-label {
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--docs-text-muted);
    margin-top: 4px;
  }
  .scroll {
    overflow-x: auto;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    border: 1px solid var(--docs-border);
    border-radius: 8px;
    overflow: hidden;
    font-size: 13px;
  }
  th {
    text-align: left;
    font-size: 12px;
    font-weight: 600;
    color: var(--docs-text-muted);
    background: var(--docs-bg-raised);
    padding: 8px 12px;
    border-bottom: 1px solid var(--docs-border);
    white-space: nowrap;
  }
  td {
    padding: 10px 12px;
    border-bottom: 1px solid var(--docs-border);
    vertical-align: top;
  }
  tbody tr:last-child td {
    border-bottom: none;
  }
  .name {
    font-family: var(--docs-mono);
    font-size: 12.5px;
    color: var(--docs-accent);
    background: color-mix(in srgb, var(--docs-accent) 10%, transparent);
    border: 1px solid color-mix(in srgb, var(--docs-accent) 30%, transparent);
    border-radius: 5px;
    padding: 2px 7px;
    white-space: nowrap;
  }
  .type {
    font-family: var(--docs-mono);
    font-size: 12px;
    color: var(--docs-text-muted);
    font-style: normal;
  }
  .req {
    font-size: 11px;
    font-weight: 700;
    color: #f0b37e;
  }
  .opt {
    font-size: 11px;
    color: var(--docs-text-muted);
  }
  .desc {
    color: var(--docs-text-muted);
    min-width: 200px;
  }
</style>
