<script lang="ts">
  /**
   * ToastStack (DESIGN §4.40.H, TZ16-05): the pop-up stack rendered by the
   * root overlay container in routes/+layout.svelte (z-index 60).
   *
   * Structure: a transparent full-viewport scrim BEHIND the cards
   * (aria-hidden, not focusable — the next pointer press anywhere outside
   * the cards dismisses ALL, H4) + the live region (`role="status"` +
   * `aria-live="polite"`, newest announcement wins) holding the pixel-corners
   * surface cards: the §4.40.G type glyph, title + description, and a close
   * button (48px target, `toast.close` aria) that removes only its own
   * pop-up (H3). Cards are buttons (Enter/Space → /notifications, H5); the
   * Escape key dismisses all (keyboard parity, H4).
   *
   * Animations are transform/opacity only (§2.5/§4.6): the slide-in from the
   * top runs 200ms ease-out on spawn, the slide-up-out 150ms on dismissal —
   * both INSTANT under reduced motion. NO auto-dismiss (§4.40.Z-2). Focus is
   * never trapped or moved by spawn/dismiss (H9).
   *
   * The scrim's press listener attaches via an action (a real DOM listener —
   * the inert aria-hidden div stays out of the interaction tree by design).
   */
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { locale, translate } from '#lib/i18n/locale';
  import { dismissAllToasts, dismissToast, toasts } from '#lib/stores/toastPrefs';
  import PixelIcon from '#lib/components/icons/PixelIcon.svelte';

  /**
   * The scrim catches the pointer press OUTSIDE the cards (H4). An action
   * (a real DOM listener) — the inert aria-hidden div stays out of the
   * interaction tree by design.
   */
  function pressOutside(node: HTMLElement): { destroy: () => void } {
    const onPress = (): void => dismissAllToasts();
    node.addEventListener('pointerdown', onPress);
    return {
      destroy: () => node.removeEventListener('pointerdown', onPress)
    };
  }

  /** Tapping a pop-up opens /notifications (marks seen per §4.40.G-3, H5). */
  function openNotifications(): void {
    dismissAllToasts();
    void goto(resolve('/notifications'));
  }

  /** Escape dismisses all — keyboard parity with the scrim press (H4). */
  function onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') dismissAllToasts();
  }
</script>

<svelte:window onkeydown={onKeydown} />

{#if $toasts.length > 0}
  <div class="scrim" aria-hidden="true" use:pressOutside></div>
{/if}

<!-- The live region persists while empty so spawns announce reliably
     (role="status" + aria-live="polite", H9 — newest announcement wins). -->
<div class="stack" role="status" aria-live="polite">
  {#each $toasts as toast (toast.id)}
    <div class="card-wrap">
      <button
        type="button"
        class="toast-card pixel-corners"
        class:leaving={toast.leaving}
        data-toast-type={toast.type}
        onclick={openNotifications}
      >
        <span class="glyph" aria-hidden="true">
          <PixelIcon name={toast.glyph} size={16} />
        </span>
        <span class="texts">
          <span class="title">{toast.title}</span>
          <span class="description">{toast.description}</span>
        </span>
      </button>
      <button
        type="button"
        class="close"
        aria-label={translate($locale, 'toast.close')}
        onclick={() => dismissToast(toast.id)}
      >
        <PixelIcon name="close" size={16} />
      </button>
    </div>
  {/each}
</div>

<style>
  /* The transparent full-viewport scrim BEHIND the cards (§4.40.H-4):
     inert, not focusable; it intercepts the next pointer press anywhere
     outside the cards. */
  .scrim {
    position: fixed;
    inset: 0;
    background: transparent;
    pointer-events: auto;
  }
  /* The stack itself never eats presses — the gaps belong to the scrim. */
  .stack {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: var(--space-2); /* §4.40.H-2: 8px gaps */
    pointer-events: none;
  }
  .card-wrap {
    position: relative;
  }
  /* The pop-up card: the pixel-corners surface family with the type glyph,
     title + description (the §4.40.G item pairs). Spawn = slide-in from the
     top (translateY -100% → 0 + opacity, transform/opacity only, 200ms
     ease-out, §4.40.H-1); dismissal = the slide-up-out 150ms (§4.40.H-2/-6)
     driven by the .leaving state flip. */
  .toast-card {
    pointer-events: auto;
    display: flex;
    align-items: flex-start;
    gap: var(--space-3);
    width: 100%;
    min-height: var(--touch-target);
    padding: var(--space-3) calc(var(--touch-target)) var(--space-3) var(--space-4);
    background: var(--color-surface);
    border: 1px solid var(--color-surface-elevated);
    color: var(--color-text);
    text-align: left;
    font-family: var(--font-body);
    cursor: pointer;
    transform: translateY(0);
    opacity: 1;
    transition:
      transform 150ms ease-out,
      opacity 150ms ease-out;
    animation: toast-in 200ms ease-out;
  }
  .toast-card.leaving {
    transform: translateY(-100%);
    opacity: 0;
  }
  @keyframes toast-in {
    from {
      transform: translateY(-100%);
      opacity: 0;
    }
    to {
      transform: translateY(0);
      opacity: 1;
    }
  }
  .toast-card:focus-visible,
  .close:focus-visible {
    outline: 2px solid var(--color-accent);
    outline-offset: 2px;
  }
  .glyph {
    flex-shrink: 0;
    color: var(--color-text-muted);
    padding-top: var(--space-1);
  }
  .texts {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    min-width: 0;
  }
  .title {
    font-size: 15px;
    font-weight: 600;
    color: var(--color-text);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .description {
    font-size: 13px;
    color: var(--color-text-muted);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  /* The close button: the pixel `close` glyph, 48px target, top-right INSIDE
     the card (its click never reaches the card's own handler — siblings). */
  .close {
    position: absolute;
    top: 0;
    right: 0;
    width: var(--touch-target);
    height: var(--touch-target);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: transparent;
    border: none;
    color: var(--color-text-muted);
    cursor: pointer;
  }
  /* §2.5/§4.6: the morphs are INSTANT under reduced motion. */
  @media (prefers-reduced-motion: reduce) {
    .toast-card {
      animation: none;
      transition: none;
    }
  }
</style>
