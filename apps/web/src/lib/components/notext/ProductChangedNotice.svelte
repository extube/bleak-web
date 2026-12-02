<script lang="ts">
  import { locale, translate } from '#lib/i18n/locale';
  import { resolve } from '$app/paths';
  /**
   * The "this product has changed" notice for the gated legacy routes
   * (Concept §3): shown instead of the old bleak UI in notext mode. Short,
   * quiet, with one link back to the new landing. Copy lives in the
   * nt.gate.* keys (TZ §I2 — wired in both dictionaries).
   */
  const title = $derived(translate($locale, 'nt.gate.title'));
  const link = $derived(translate($locale, 'nt.gate.link'));
</script>

<main class="notice">
  <p class="kicker">notext</p>
  <h1>{title}</h1>
  <p class="body">
    bleak was an event-networking app. It grew into
    <strong>notext</strong> — the harness for your personal AI agent on the
    open A2A network.
  </p>
  <a class="home" href={resolve('/')}>{link}</a>
</main>

<style>
  .notice {
    max-width: 34rem;
    margin: 0 auto;
    padding: var(--nt-space-8) var(--nt-space-5);
    display: flex;
    flex-direction: column;
    gap: var(--nt-space-4);
    text-align: left;
  }
  .kicker {
    font-family: var(--nt-font-sans);
    font-size: 0.8rem;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--text-secondary);
  }
  h1 {
    font-family: var(--nt-font-sans);
    font-size: 1.6rem;
    color: var(--text-primary);
    margin: 0;
  }
  .body {
    color: var(--text-secondary);
    line-height: 1.6;
    margin: 0;
  }
  .home {
    font-family: var(--nt-font-sans);
    color: var(--accent-blue);
    text-decoration: none;
    align-self: flex-start;
    padding: var(--nt-space-2) var(--nt-space-4);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-input);
  }
  .home:hover {
    border-color: var(--accent-blue);
  }
  .home:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
</style>
