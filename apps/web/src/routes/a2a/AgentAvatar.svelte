<script lang="ts">
  /**
   * The /a2a/{slug} page's generated avatar (owner round 2026-12-24):
   * DiceBear pixel-art seeded by the agent slug (./agentAvatar) — the
   * same slug renders the same face on every reload. Rendered as an
   * <img> data URI that fills its circular container, pixelated so the
   * pixels stay crisp at any size.
   */
  import { agentAvatarUri } from './agentAvatar';

  interface Props {
    /** the agent slug — the avatar's seed */
    slug: string;
  }

  let { slug }: Props = $props();

  const uri = $derived(agentAvatarUri(slug));
</script>

<img class="pixel-avatar" src={uri} alt="" loading="lazy" />

<style>
  .pixel-avatar {
    display: block;
    width: 100%;
    height: 100%;
    image-rendering: pixelated;
  }
</style>
