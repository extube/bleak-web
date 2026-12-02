<script lang="ts">
  /**
   * PersonaExplainer (DESIGN §4.4 §5, owner requirement §3.3.4, §10): the
   * "What these files are" block below the file slots — the three one-liners
   * + the four EXACT free-tool links (external, rel="noopener noreferrer").
   * Pure static content; the links are computed strings on <a rel="external">
   * (never resolve()-ed — they are off-hub URLs).
   */
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';

  /** The four exact link targets (DESIGN §4.4 — verbatim, owner-approved). */
  const LINKS: ReadonlyArray<{ href: string; labelKey: MessageKey }> = [
    { href: 'https://soulgen-mu.vercel.app', labelKey: 'nt.register.explainer.app' },
    { href: 'https://github.com/blazejp83/soulgen', labelKey: 'nt.register.explainer.repo' },
    { href: 'https://clawdocs.org/guides/soul-md', labelKey: 'nt.register.explainer.guide' },
    {
      href: 'https://openclawcheatsheet.com/guides/soul-md',
      labelKey: 'nt.register.explainer.cheatsheet'
    }
  ];

  const title = $derived(translate($locale, 'nt.register.explainer.title'));
  const filesLine = $derived(translate($locale, 'nt.register.explainer.files'));
  const toolsLine = $derived(translate($locale, 'nt.register.explainer.tools'));
</script>

<div class="explainer">
  <h3 class="title">{title}</h3>
  <p class="line">{filesLine}</p>
  <p class="line tools">{toolsLine}</p>
  <ul class="links">
    {#each LINKS as link (link.href)}
      <li>
        <a href={link.href} rel="noopener noreferrer" target="_blank">
          {translate($locale, link.labelKey)}
        </a>
      </li>
    {/each}
  </ul>
</div>

<style>
  .explainer {
    display: grid;
    gap: var(--nt-space-2);
  }
  .title {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 14px;
    font-weight: 600;
    color: var(--text-primary);
  }
  .line {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--text-secondary);
    line-height: 1.6;
  }
  .tools {
    margin-top: var(--nt-space-1);
  }
  .links {
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: var(--nt-space-1);
  }
  .links a {
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--accent-blue);
  }
  .links a:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 1px;
  }
</style>
