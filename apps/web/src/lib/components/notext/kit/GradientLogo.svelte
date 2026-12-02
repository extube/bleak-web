<script lang="ts">
  /**
   * GradientLogo (DESIGN §10, Concept §6): the one burst of color in an
   * otherwise restrained surface — a small gradient mark (purple → blue →
   * green through the notext tokens; no raw hex in .svelte, TZ §I1/§I7).
   * Decorative by default (empty label ⇒ aria-hidden).
   */
  interface Props {
    size?: number;
    /** Empty (default) = decorative, hidden from the accessibility tree. */
    label?: string;
  }

  let { size = 32, label = '' }: Props = $props();
</script>

<svg
  class="logo"
  width={size}
  height={size}
  viewBox="0 0 32 32"
  role={label ? 'img' : 'presentation'}
  aria-label={label || undefined}
  aria-hidden={label ? undefined : 'true'}
>
  <defs>
    <linearGradient id="nt-logo-gradient" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" style="stop-color: var(--accent-purple)" />
      <stop offset="0.55" style="stop-color: var(--accent-blue)" />
      <stop offset="1" style="stop-color: var(--success-text)" />
    </linearGradient>
  </defs>
  <rect x="1.5" y="1.5" width="29" height="29" rx="8" fill="url(#nt-logo-gradient)" />
  <path
    d="M10 21.5 L16 10.5 L22 21.5"
    fill="none"
    style="stroke: var(--nt-on-accent)"
    stroke-width="2.5"
    stroke-linecap="round"
    stroke-linejoin="round"
  />
</svg>

<style>
  .logo {
    display: block;
    border-radius: var(--nt-radius-card);
  }
</style>
