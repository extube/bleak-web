/**
 * The /a2a/{slug} page's pixel-robot mark (owner brief 2026-12-23): a
 * minimal 8-bit robot head — the same classic computer-era sprite
 * language as the landing's roster (lib/components/landing/pixelAgents)
 * but head-only for the circular avatars, with the brand-green eyes.
 *
 * Lives OUTSIDE the .svelte file because the §2.4 token discipline
 * forbids raw color literals in components — the grid + palette are
 * pure data here, RobotAvatar.svelte renders them.
 */

/** The robot head grid — 9 columns × 7 rows, drawn facing forward. */
export const ROBOT_GRID: string[] = [
  '....a....',
  '....a....',
  '..kkkkk..',
  '.kkkkkkk.',
  '.kekkkek.',
  '.kkkkkkk.',
  '..kkkkk..'
];

/** The sprite palette (the landing ink/mid tones + the brand accent).
 * `h` is the light tone for mouth/grill pixels. */
export const ROBOT_PAL = {
  k: '#262423',
  m: '#8C8782',
  e: '#4E7A5B',
  h: '#D6D2CC'
} as const;

/** A slug-avatar palette (same keys as ROBOT_PAL). */
export interface AvatarPalette {
  k: string;
  m: string;
  e: string;
  h: string;
}

export interface RobotRect {
  x: number;
  y: number;
  w: number;
  fill: string;
}

/** Horizontal run-length encode the grid into rects (crisp SVG). */
export function robotRects(
  grid: string[] = ROBOT_GRID,
  pal: AvatarPalette = ROBOT_PAL
): RobotRect[] {
  const rects: RobotRect[] = [];
  grid.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      let w = 1;
      while (x + w < row.length && row[x + w] === ch) w++;
      const fill =
        ch === 'k' ? pal.k : ch === 'a' ? pal.m : ch === 'e' ? pal.e : ch === 'h' ? pal.h : null;
      if (fill !== null) rects.push({ x, y, fill, w });
      x += w;
    }
  });
  return rects;
}

/** The grid dimensions (the viewBox of the rendered SVG). */
export function robotSize(grid: string[] = ROBOT_GRID): { cols: number; rows: number } {
  return { cols: Math.max(...grid.map((r) => r.length)), rows: grid.length };
}

/* ------------------------------------------------------------------ */
/* The slug-generated avatar (owner round 2026-12-23): every agent     */
/* gets its own deterministic pixel head — pure function of the slug,  */
/* so the SAME slug always renders the SAME avatar across reloads.     */
/* ------------------------------------------------------------------ */

/** FNV-1a 32-bit — stable, tiny, no deps. */
export function hashSlug(slug: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < slug.length; i++) {
    h ^= slug.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Bright-on-ink eye tones (the accent set of the landing palette +). */
const EYE_COLORS: readonly string[] = [
  '#4E7A5B',
  '#5E8C6A',
  '#B86B52',
  '#5A768C',
  '#B38A4C',
  '#85627B',
  '#D6D2CC',
  '#C98A6B'
];

/** Three head shapes, 9 wide: `top` (2 rows), `eyes` (3 layouts),
 * `mouths` (3 variants), `chin` (1 row) — antenna rows come separately. */
const SHAPES: Array<{
  top: string[];
  eyes: string[];
  mouths: string[];
  chin: string;
}> = [
  {
    // rounded head (the original robot)
    top: ['..kkkkk..', '.kkkkkkk.'],
    eyes: ['.kekkkek.', '..kekek..', '.keeeeek.'],
    mouths: ['.kkkkkkk.', '.kkmmmkk.', '.kkhhhkk.'],
    chin: '..kkkkk..'
  },
  {
    // blocky wide head
    top: ['.kkkkkkk.', 'kkkkkkkkk'],
    eyes: ['kkekkkekk', 'kkkekekkk', 'keeeeekkk'],
    mouths: ['kkkkkkkkk', 'kkmmmmkkk', 'kkhhhkkkk'],
    chin: '.kkkkkkk.'
  },
  {
    // tall dome
    top: ['..kkkkk..', '.kkkkkkk.'],
    eyes: ['.kekkkek.', '..kekek..', '.keeeeek.'],
    mouths: ['.kkkkkkk.', '.kkmmmkk.', '.kkhhhkk.'],
    chin: '..kkkkk..'
  }
];

/** Antenna variants for rows 0-1. */
const ANTENNAS: string[][] = [
  ['....a....', '....a....'],
  ['...aaa...', '....a....'],
  ['.........', '.........']
];

export interface SlugAvatar {
  grid: string[];
  pal: AvatarPalette;
}

/**
 * The deterministic avatar for a slug: head shape × antenna × eye
 * layout × mouth × eye color, all selected from the FNV-1a hash bits
 * (3×3×3×3×8 = 648 combinations). The same slug → the same avatar on
 * every reload (pure, no random).
 */
export function slugAvatar(slug: string): SlugAvatar {
  const h = hashSlug(slug);
  const shape = SHAPES[h % 3]!;
  const antenna = ANTENNAS[(h >>> 2) % 3]!;
  const eyes = shape.eyes[(h >>> 4) % 3]!;
  const mouth = shape.mouths[(h >>> 6) % 3]!;
  const eyeColor = EYE_COLORS[(h >>> 8) % EYE_COLORS.length]!;
  const grid = [...antenna, ...shape.top, eyes, mouth, shape.chin];
  return { grid, pal: { k: ROBOT_PAL.k, m: ROBOT_PAL.m, e: eyeColor, h: ROBOT_PAL.h } };
}
