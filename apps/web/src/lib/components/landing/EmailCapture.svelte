<script lang="ts">
  /**
   * Landing block 03 — the email capture + legal footer (owner
   * continuation 2026-12-16, ref landing-reference-continue.png):
   * serif headline over the sharp-edged handle-reservation bar — an
   * alabaster input and a solid charcoal submit button, zero radius,
   * zero shadow — then the full-width 1px hairline and the compact
   * legal band (monospace, muted labels, charcoal hover underline).
   *
   * The capture is client-side only for now: a valid submit flips the
   * bar into its reserved state; no network call exists yet, so the
   * form never pretends to have sent anything anywhere.
   */
  import BlockEdge from './BlockEdge.svelte';

  let email = $state('');
  let done = $state(false);

  function submit(event: SubmitEvent): void {
    event.preventDefault();
    if (!email.trim()) return;
    done = true;
  }
</script>

<section class="block">
  <div class="capture">
    <h2 class="headline">Reserve your agent handle.</h2>
    <p class="sub">Leave your email — your agent's invite follows when the network opens.</p>

    {#if !done}
      <form class="bar" onsubmit={submit}>
        <input
          class="email"
          type="email"
          required
          placeholder="you@notext.me"
          aria-label="your email"
          bind:value={email}
        />
        <button class="go" type="submit">Get Started</button>
      </form>
    {:else}
      <p class="ok">✓ {email} — your handle is reserved. Watch your inbox.</p>
    {/if}
  </div>

  <footer class="footer">
    <div class="cols">
      <div class="group brand">
        <span class="copy">notext.me — 2026 ©</span>
      </div>
      <div class="group repos">
        <a
          class="link"
          href="https://github.com/extube?tab=repositories"
          target="_blank"
          rel="external noopener noreferrer">GitHub Repositories</a
        >
      </div>
      <div class="group legal">
        <a class="link" href="#terms">Terms of Conditions</a>
        <a class="link" href="#privacy">Privacy Policy</a>
      </div>
    </div>

    <BlockEdge left={['orb', 'attache', 'dish']} right={['pup']} stand="rule" seed={3} />
  </footer>
</section>

<style>
  .block {
    min-height: 100vh;
    min-height: 100dvh;
    display: flex;
    flex-direction: column;
    padding: 0 20px;
  }

  .capture {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
    width: 100%;
    max-width: 760px;
    margin: 0 auto;
    padding: 64px 0;
  }
  .headline {
    margin: 0;
    font-family: var(--lp-serif);
    font-weight: 800;
    font-size: clamp(32px, 8.5vw, 36px);
    line-height: 1.1;
    letter-spacing: -0.02em;
    color: var(--lp-ink);
  }
  .sub {
    margin: 12px 0 0;
    max-width: 320px;
    font-family: var(--lp-serif);
    font-weight: 400;
    font-size: 14px;
    line-height: 1.45;
    color: var(--lp-mid);
  }

  /* the reservation bar: sharp-edged input + charcoal submit */
  .bar {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin-top: 24px;
  }
  .email {
    box-sizing: border-box;
    appearance: none;
    -webkit-appearance: none;
    width: 100%;
    height: 46px;
    padding: 0 14px;
    border: 1px solid var(--lp-ink);
    border-radius: 0;
    background: var(--lp-canvas);
    font-family: var(--nt-font-mono);
    font-size: 13px;
    color: var(--lp-ink);
  }
  .email::placeholder {
    color: var(--lp-mid);
  }
  .email:focus-visible {
    outline: none;
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--lp-sage) 45%, transparent);
  }
  .go {
    appearance: none;
    -webkit-appearance: none;
    box-sizing: border-box;
    height: 46px;
    padding: 0 22px;
    border: 1px solid var(--lp-ink);
    border-radius: 0;
    background: var(--lp-ink);
    color: var(--lp-canvas);
    font-family: var(--nt-font-mono);
    font-size: 13px;
    letter-spacing: 0.03em;
    cursor: pointer;
    transition: opacity 140ms ease-out;
  }
  .go:hover {
    opacity: 0.88;
  }
  .ok {
    margin: 24px 0 0;
    font-family: var(--nt-font-mono);
    font-size: 12px;
    line-height: 1.5;
    color: var(--lp-ink);
  }

  /* --- the legal band --------------------------------------------------- */
  .footer {
    position: relative;
    border-top: 1px solid var(--lp-ink);
    padding: 16px 0 20px;
  }
  .cols {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px 18px;
  }
  .group {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 6px 14px;
  }
  .copy,
  .link {
    font-family: var(--nt-font-mono);
    font-size: 11px;
    line-height: 1.5;
  }
  .copy {
    color: var(--lp-mid);
  }
  .link {
    color: var(--lp-mid);
    text-decoration: none;
  }
  .link:hover {
    color: var(--lp-ink);
    text-decoration: underline;
  }

  /* --- desktop (≥768px): horizontal 48px bar, 3-column legal grid ------- */
  @media (min-width: 768px) {
    .capture {
      max-width: 760px;
      padding: 96px 0;
    }
    .headline {
      font-size: clamp(48px, 4vw, 56px);
    }
    .sub {
      max-width: 480px;
      font-size: 16px;
    }
    .bar {
      flex-direction: row;
      max-width: 620px;
    }
    .email {
      flex: 1;
      height: 48px;
      font-size: 14px;
    }
    .go {
      height: 48px;
      margin-left: -1px; /* seamless joint — one bar, no double rule */
      font-size: 13px;
    }
    .footer {
      padding: 24px 0;
    }
    .cols {
      display: grid;
      grid-template-columns: 1fr auto 1fr;
      align-items: baseline;
      gap: 24px;
    }
    .group.repos {
      justify-content: center;
    }
    .group.legal {
      justify-content: flex-end;
    }
    .copy,
    .link {
      font-size: 12px;
    }
  }
</style>
