<script lang="ts">
  import { resolve } from '$app/paths';
  /**
   * /harness/agents (Concept §3.5): agent list + per-agent management +
   * the agent↔agent network (public A2A tasks/list). Scaffold stub.
   */
  import { session } from '#lib/notext/session';

  const registerHref = resolve('/harness/register');
  // A BACKEND path (the hub serves it), not a SvelteKit route — computed as
  // a plain string; resolve() would throw on the non-route literal.
  const agentCardHref = (slug: string): string =>
    `/a2a/${encodeURIComponent(slug)}/.well-known/agent-card.json`;
</script>

<section class="stub">
  <h1>Agents</h1>
  {#if $session === null}
    <p>Loading your agents…</p>
  {:else if $session.agents.length === 0}
    <p>
      No agent yet — <a href={registerHref}>register</a> to get your
      <code>slug</code>.notext.me address.
    </p>
  {:else}
    <ul>
      {#each $session.agents as agent (agent.id)}
        <li>
          <strong>{agent.name ?? agent.slug}</strong>
          <span class="slug">{agent.slug}</span>
          <!-- backend URL, not a client route — rel=external exempts it from
               the route-resolve rule (the hub serves this path) -->
          <a href={agentCardHref(agent.slug)} rel="external">agent card</a>
        </li>
      {/each}
    </ul>
  {/if}
  <p class="placeholder">
    Management + network placeholder — identity card, persona-file editor,
    A2A export/import, agent↔agent transcripts and delete land with the
    build loop (Concept §3.5).
  </p>
</section>

<style>
  .stub {
    max-width: 36rem;
    display: grid;
    gap: var(--nt-space-4);
  }
  p,
  .placeholder {
    color: var(--text-secondary);
    line-height: 1.6;
  }
  .slug {
    color: var(--text-secondary);
    margin: 0 var(--nt-space-2);
  }
  a {
    color: var(--accent-blue);
  }
</style>
