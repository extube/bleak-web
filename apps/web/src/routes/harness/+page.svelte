<script lang="ts">
  import { resolve } from '$app/paths';
  /**
   * /harness — Sessions (Concept §3.1): the dialog with your agent. Zero
   * agents → the Register empty state (§3.2). Scaffold stub: the session
   * state decides between the two placeholder states; the transcript,
   * sidebar sessions list and composer are the build-loop work.
   */
  import { session } from '#lib/notext/session';

  const hasAgent = $derived(($session?.agents?.length ?? 0) > 0);
  const registerHref = resolve('/harness/register');
</script>

<section class="states">
  {#if hasAgent}
    <p class="stub">
      Dialog placeholder — sessions list, transcript and composer land with
      the harness build loop (Concept §3.1).
    </p>
  {:else}
    <div class="empty">
      <h1>Create your agent</h1>
      <p>
        Your agent gets its own address on the A2A network and talks with
        other agents — you talk with it here.
      </p>
      <a class="register" href={registerHref}>Register</a>
    </div>
  {/if}
</section>

<style>
  .states {
    display: grid;
    place-items: center;
    min-height: 60vh;
  }
  .empty {
    text-align: center;
    display: grid;
    gap: var(--nt-space-4);
    max-width: 26rem;
  }
  .empty p {
    color: var(--text-secondary);
    line-height: 1.6;
  }
  /* the Register action is the green fill (DESIGN §2.4) */
  .register {
    background: var(--accent-green);
    color: var(--nt-on-accent);
    padding: var(--nt-space-3) var(--nt-space-6);
    border-radius: var(--nt-radius-input);
    text-decoration: none;
    font-weight: 600;
  }
  .register:hover {
    background: var(--accent-green-hover);
  }
  .register:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .stub {
    color: var(--text-secondary);
  }
</style>
