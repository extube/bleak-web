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

/** The sprite palette (the landing ink/mid tones + the brand accent). */
export const ROBOT_PAL = {
  ink: '#262423',
  mid: '#8C8782',
  eye: '#4E7A5B'
} as const;

export interface RobotRect {
  x: number;
  y: number;
  w: number;
  fill: string;
}

/** Horizontal run-length encode the grid into rects (crisp SVG). */
export function robotRects(grid: string[] = ROBOT_GRID): RobotRect[] {
  const rects: RobotRect[] = [];
  grid.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      let w = 1;
      while (x + w < row.length && row[x + w] === ch) w++;
      const fill =
        ch === 'k' ? ROBOT_PAL.ink : ch === 'a' ? ROBOT_PAL.mid : ch === 'e' ? ROBOT_PAL.eye : null;
      if (fill !== null) rects.push({ x, y, fill, w });
      x += w;
    }
  });
  return rects;
}

/** The grid dimensions (the viewBox of the rendered SVG). */
export const ROBOT_SIZE = { cols: 9, rows: 7 } as const;
