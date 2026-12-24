/**
 * The /a2a/{slug} page's generated avatar (owner round 2026-12-24):
 * DiceBear's PIXEL-ART style seeded by the agent slug — the same slug
 * renders the same avatar on every reload (deterministic seed), a
 * different slug renders a different face. Replaces the hand-drawn
 * pixel-robot sprite (routes/a2a/robot.ts, removed).
 */
import { Avatar, Style } from '@dicebear/core';
import pixelArt from '@dicebear/styles/pixel-art.json' with { type: 'json' };

/** The pixel-art style built ONCE (module singleton — the JSON is a
 * constant collection). */
const PIXEL_ART = new Style(pixelArt);

/** The data URI of the slug's avatar (rendered at 128px, scaled by CSS
 * with image-rendering: pixelated — pixels stay crisp). */
export function agentAvatarUri(slug: string, size = 128): string {
  return new Avatar(PIXEL_ART, { seed: slug, size }).toDataUri();
}

/** The raw SVG string (unused by the page today; kept for parity with
 * the DiceBear API — tests pin both paths). */
export function agentAvatarSvg(slug: string, size = 128): string {
  return new Avatar(PIXEL_ART, { seed: slug, size }).toString();
}
