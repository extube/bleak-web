<script lang="ts">
  /**
   * GuestSignInButton (owner directive 2026-12-21): the /login guest
   * button — the SAME construction as the GitHub button (the extracted
   * kit shape, min-height/radius/typography identical) but WHITE: white
   * background, dark text. Creates a full anonymous guest account with
   * four passkeys. Always `type="button"` — it sits on /login and must
   * never submit anything.
   */
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';

  interface Props {
    onclick?: () => void;
    disabled?: boolean;
  }

  let { onclick, disabled = false }: Props = $props();

  const label = $derived(translate($locale, 'nt.guest.button' as MessageKey));
</script>

<button class="guest" type="button" {onclick} {disabled}>
  {label}
</button>

<style>
  .guest {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--nt-space-2);
    width: 100%;
    min-height: var(--nt-control-h);
    background: var(--guest-btn-bg);
    color: var(--guest-btn-ink);
    border: none;
    border-radius: var(--nt-radius-input);
    padding: var(--nt-space-2) var(--nt-space-5);
    font-family: var(--nt-font-sans);
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
  }
  .guest:hover:not(:disabled) {
    filter: brightness(0.96);
  }
  .guest:focus-visible {
    outline: 2px solid var(--guest-btn-ink);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .guest:disabled {
    opacity: 0.8;
    cursor: default;
  }
</style>
