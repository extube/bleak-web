<script lang="ts">
  /**
   * The room intro content (DESIGN §4.40.D, TZ16-02 — reworks the §3.1
   * Step-2 preview): the visitor's welcome surface on /invite/[code] —
   * what Bleak is, which room they are joining, and the ways in.
   *
   * Content (top → bottom, inside the shared FormShell): BleakMascot 96
   * idle (carried), the welcome h1 (`invite.welcome.title`), the muted
   * app description (`invite.welcome.about`, 2 lines max), the room block
   * — name (Handjet, prominent) + description (muted, pre-wrap); the
   * member count is NOT shown (§4.40.D ruling — the §4.34.C data set keeps
   * name/description/language for the wizard; the intro renders
   * name+description only).
   *
   * Actions (the §30 footer): primary full-width accent Create profile →
   * /invite/[code]/create (§4.34.D — the code travels in the path param
   * only), the purple INERT Import-from-.md button (the ONE owner-directed
   * palette exception — `--color-import`/`--color-import-ink`; leading
   * `gem` glyph; `aria-disabled` + opacity 0.55 + press no-op ALWAYS, the
   * import is in development), and Change code as a quiet text link (the
   * §4.34.C correction path).
   *
   * §4.40.C header: the QR icon-button in the FormShell header cluster,
   * immediately LEFT of the LocaleControl — navigates to
   * /invite/[code]/qr (`onqr`, wired by JoinFlow). Rendered ONLY in this
   * resolved state (the resolving/error treatments render the shell
   * without header actions — a QR of an unverified code invites dead
   * shares).
   */
  import { locale, translate } from '#lib/i18n/locale';
  import type { Room } from '@bleak/api-client';
  import BleakMascot from '#lib/components/BleakMascot.svelte';
  import PixelIcon from '#lib/components/icons/PixelIcon.svelte';
  import FormShell from './FormShell.svelte';

  interface Props {
    room: Room;
    oncreate?: () => void;
    onchange?: () => void;
    /** §4.40.C: open the invite-QR page /invite/[code]/qr. */
    onqr?: () => void;
  }

  let { room, oncreate, onchange, onqr }: Props = $props();
</script>

<FormShell>
  {#snippet headerActions()}
    <!-- §4.40.C: the QR icon-button — 16px `qr` glyph (NOT `scan`); opens
         /invite/[code]/qr. §4.42.F amendment: no plate (transparent) and
         40px height, matching the other header items. -->
    <button
      type="button"
      class="qr-btn"
      aria-label={translate($locale, 'invite.qr.open')}
      title={translate($locale, 'invite.qr.open')}
      onclick={() => onqr?.()}
    >
      <PixelIcon name="qr" size={16} />
    </button>
  {/snippet}
  <div class="body">
    <!-- §23.1 item 3 content order (now the §30 MIDDLE block): mascot
         → title → content. -->
    <div class="mascot-row">
      <BleakMascot size={96} idle />
    </div>
    <!-- §4.40.D: the welcome phrase is the page's main heading. -->
    <h1 class="welcome-title">{translate($locale, 'invite.welcome.title')}</h1>
    <p class="about">{translate($locale, 'invite.welcome.about')}</p>
    <h2 class="room-name">{room.name}</h2>
    {#if room.description}
      <p class="description">{room.description}</p>
    {/if}
  </div>
  {#snippet footer()}
    <!-- §30 footer: 1..n action buttons — create, the inert import, the
         correction link. -->
    <button type="button" class="cta" onclick={() => oncreate?.()}>
      {translate($locale, 'join.create_persona')}
    </button>
    <!-- §4.40.D: the purple INERT import — aria-disabled, opacity 0.55,
         press is a no-op ALWAYS (no enabled state exists in this batch);
         the "coming soon" clause rides the title + a visually-hidden
         span so it is announced without burying the button label. -->
    <button type="button" class="import" aria-disabled="true" title={translate($locale, 'invite.import.soon')}>
      <PixelIcon name="gem" size={16} />
      <span>{translate($locale, 'invite.import.md')}</span>
      <span class="vh">{translate($locale, 'invite.import.soon')}</span>
    </button>
    <button type="button" class="link" onclick={() => onchange?.()}>
      {translate($locale, 'join.change_code')}
    </button>
  {/snippet}
</FormShell>

<style>
  .body {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    align-items: stretch;
    text-align: left;
  }
  .mascot-row {
    display: flex;
    justify-content: center;
  }
  /* §4.40.D: the welcome phrase — the intro page's main heading. */
  .welcome-title {
    font-size: 32px;
    /* User-facing copy wraps; long words never overflow. */
    overflow-wrap: anywhere;
  }
  /* §4.40.D: the brief app description — muted, 2 lines max. */
  .about {
    margin: 0;
    color: var(--color-text-muted);
    font-size: 14px;
  }
  .room-name {
    font-size: 36px;
    /* Room names are user data — a long unbroken word must not overflow. */
    overflow-wrap: anywhere;
  }
  .description {
    margin: 0;
    color: var(--color-text-muted);
    font-size: 14px;
    /* Room descriptions are user data with their own line breaks. */
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  /* §4.40.C: the header QR icon-button — the muted-ink icon-button
   * pattern of the room bell/scan header buttons (§4.42.F: no plate —
   * background: transparent + border: none; the UA-default chip is gone)
   * around the 16px glyph; height 40px to match the other header items
   * (the §30 app mark and the header-scoped 40px locale switch —
   * supersedes the 48px touch target). */
  .qr-btn {
    width: 40px;
    height: 40px;
    background: transparent;
    border: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    color: var(--color-text-muted);
    border-radius: var(--radius-pill);
    transition: color 120ms ease-out;
  }
  /* §4.40.D: the purple INERT import button — the ONE owner-directed
   * palette exception (the --color-import/--color-import-ink token pair;
   * no raw hex, no other purple). aria-disabled + 0.55 opacity; no
   * enabled state exists. */
  .import {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-2);
    min-height: var(--touch-target);
    border: none;
    border-radius: var(--radius-md);
    background: var(--color-import);
    color: var(--color-import-ink);
    font-size: 14px;
    font-weight: 600;
    opacity: 0.55;
  }
  .import[aria-disabled='true'] {
    cursor: default;
  }
  .vh {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
    white-space: nowrap;
  }
  .link {
    align-self: center;
    background: transparent;
    border: none;
    color: var(--color-text-muted);
    min-height: var(--touch-target);
    font-size: 14px;
    text-decoration: underline;
  }
</style>
