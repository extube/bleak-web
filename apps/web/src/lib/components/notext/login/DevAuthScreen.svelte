<script lang="ts">
  /**
   * DevAuthScreen (owner directive 2026-12-03): the IN-APP simulated
   * GitHub authorize screen of the web's DEV mode — clearly marked
   * "DEV — simulated GitHub login" (muted badge + muted card border, no
   * GitHub-blue, so it can never be confused with the real OAuth page).
   * The developer edits the prefilled GitHub login, previews the
   * deterministic avatar placeholder and consents via "Authorize"; the
   * consent then calls the hub's REAL, env-gated `POST
   * /api/auth/dev-login` (a2ahub A2A_HUB_DEV_LOGIN=1), which issues a
   * REAL session — nothing downstream is mocked. This component never
   * fetches (TZ §I3); the page owns the round-trip.
   */
  import { locale, translate } from '#lib/i18n/locale';

  interface Props {
    /** True while the consent round-trip is in flight. */
    working?: boolean;
    onauthorize: (login: string) => void;
    oncancel: () => void;
  }

  let { working = false, onauthorize, oncancel }: Props = $props();

  let login = $state('devuser');

  const badge = $derived(translate($locale, 'nt.login.dev.badge'));
  const title = $derived(translate($locale, 'nt.login.dev.title'));
  const hint = $derived(translate($locale, 'nt.login.dev.hint'));
  const loginLabel = $derived(translate($locale, 'nt.login.dev.login'));
  const authorizeLabel = $derived(translate($locale, 'nt.login.dev.authorize'));
  const workingLabel = $derived(translate($locale, 'nt.login.dev.working'));
  const cancelLabel = $derived(translate($locale, 'nt.login.cancel'));

  /** Deterministic placeholder avatar for the preview (the hub's dev
   * login answers `https://github.com/<login>.png` as avatar_url — this
   * inline SVG keeps the PREVIEW local and deterministic). */
  const avatar = $derived.by(() => {
    const name = login.trim() === '' ? 'devuser' : login;
    let h = 0x811c9dc5;
    for (let i = 0; i < name.length; i += 1) {
      h = ((h ^ name.charCodeAt(i)) * 0x01000193) >>> 0;
    }
    const hue = h % 360;
    const initial = (name[0] ?? '?').toUpperCase();
    const svg =
      `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64">` +
      `<rect width="64" height="64" fill="hsl(${hue} 45% 42%)"/>` +
      `<text x="32" y="41" font-family="sans-serif" font-size="28" ` +
      `fill="white" text-anchor="middle">${initial}</text></svg>`;
    return `data:image/svg+xml,${encodeURIComponent(svg)}`;
  });

  function consent(): void {
    if (working) return;
    onauthorize(login.trim() === '' ? 'devuser' : login.trim());
  }
</script>

<div class="dev-card">
  <p class="badge" data-testid="dev-badge">{badge}</p>
  <h2 class="title">{title}</h2>
  <p class="hint">{hint}</p>

  <div class="field">
    <img class="avatar" src={avatar} alt="" width="40" height="40" />
    <div class="input-wrap">
      <label class="label" for="nt-login-dev-github">{loginLabel}</label>
      <input
        id="nt-login-dev-github"
        class="input"
        type="text"
        autocomplete="off"
        spellcheck="false"
        bind:value={login}
        disabled={working}
      />
    </div>
  </div>

  <div class="actions" aria-live="polite">
    <button class="authorize" type="button" onclick={consent} disabled={working}>
      {working ? workingLabel : authorizeLabel}
    </button>
    <button class="cancel" type="button" onclick={oncancel} disabled={working}>
      {cancelLabel}
    </button>
  </div>
</div>

<style>
  /* Muted, unmistakably simulated: dashed/dim border + badge, no accents. */
  .dev-card {
    width: 100%;
    display: grid;
    gap: var(--nt-space-4);
    justify-items: center;
    padding: var(--nt-space-4);
    border: 1px dashed var(--border-default);
    border-radius: var(--nt-radius-card);
    background: color-mix(in srgb, var(--text-primary) 3%, var(--bg-overlay));
  }
  .badge {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--text-secondary);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-input);
    padding: 2px 10px;
    background: transparent;
  }
  .title {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 16px;
    color: var(--text-primary);
  }
  .hint {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--text-secondary);
    line-height: 1.5;
    text-align: center;
  }
  .field {
    width: 100%;
    display: flex;
    align-items: center;
    gap: var(--nt-space-3);
  }
  .avatar {
    flex: none;
    border-radius: 50%;
    border: 1px solid var(--border-default);
    background: var(--bg-overlay);
  }
  .input-wrap {
    flex: 1;
    display: grid;
    gap: var(--nt-space-1);
    text-align: left;
  }
  .label {
    font-family: var(--nt-font-sans);
    font-size: 12px;
    color: var(--text-secondary);
  }
  .input {
    width: 100%;
    min-height: var(--nt-control-h);
    padding: 0 var(--nt-space-3);
    background: var(--bg-canvas);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-input);
    color: var(--text-primary);
    font-family: var(--nt-font-sans);
    font-size: 14px;
  }
  .input:focus-visible {
    outline: 2px solid var(--text-secondary);
    outline-offset: 1px;
  }
  .input:disabled {
    opacity: 0.6;
  }
  .actions {
    width: 100%;
    display: grid;
    gap: var(--nt-space-2);
  }
  .authorize {
    min-height: var(--nt-control-h);
    padding: 0 var(--nt-space-5);
    background: var(--bg-overlay);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-input);
    color: var(--text-primary);
    font-family: var(--nt-font-sans);
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
  }
  .authorize:hover:not(:disabled) {
    background: color-mix(in srgb, var(--text-primary) 6%, var(--bg-overlay));
  }
  .authorize:disabled {
    opacity: 0.6;
    cursor: default;
  }
  .cancel {
    min-height: var(--nt-control-h);
    padding: 0 var(--nt-space-5);
    background: transparent;
    border: none;
    color: var(--text-secondary);
    font-family: var(--nt-font-sans);
    font-size: 13px;
    cursor: pointer;
  }
  .cancel:hover:not(:disabled) {
    color: var(--text-primary);
  }
  .authorize:focus-visible,
  .cancel:focus-visible {
    outline: 2px solid var(--text-secondary);
    outline-offset: 2px;
  }
</style>
