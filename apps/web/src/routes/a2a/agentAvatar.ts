/**
 * The /a2a/{slug} page's generated avatar (owner template v6
 * 2026-12-24): a 16×16 modular pixel head built from STRING-GRID
 * LAYERS stamped over the base friendly rounded head contour —
 * FNV-1a hash → Mulberry32 PRNG → deterministic picks (8 hair
 * layers, 4 eye layers, 4 shirt layers). '#' = #262423 ink,
 * '.' = #EBE4E0 ground, ' ' = transparent (the layer below shows
 * through). The same slug renders the same face on every reload; a
 * different slug a different face.
 *
 * The template's canvas renderer is swapped for an SVG data URI
 * (row-run INK rects over the full-size ground rect, crispEdges —
 * crisper <img> scaling, no canvas dependency); the grid logic is
 * the template verbatim.
 */

/** 1. FNV-1a 32-bit hash for deterministic slug seeding. */
export function hashSlug(slug: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < slug.length; i++) {
    h ^= slug.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** 2. Deterministic PRNG (Mulberry32). */
export function createRng(seed: number): () => number {
  return function (): number {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ------------------------------------------------------------------ */
/* The layer tables (the owner template v6 verbatim)                   */
/* ------------------------------------------------------------------ */

const BG = '#EBE4E0';
const INK = '#262423';

const SIZE = 16;

/** 16x16 modular pixel layers ('#' = #262423, '.' = #EBE4E0,
 * ' ' = transparent). */
const HAIRS: readonly string[][] = [
  // 1. Soft Side-Part Crop
  [
    '     ######     ',
    '    ########    ',
    '   ##########   ',
    '   ###....###   ',
    '   ##......##   ',
    '                ',
    '                ',
    '                '
  ],
  // 2. Wavy Quiff
  [
    '     #####      ',
    '    #######     ',
    '   #########    ',
    '   ##.....###   ',
    '   #.......##   ',
    '                ',
    '                ',
    '                '
  ],
  // 3. Long Straight Hair
  [
    '    ########    ',
    '   ##########   ',
    '  ############  ',
    '  ###......###  ',
    '  ##........##  ',
    '  ##........##  ',
    '  ##........##  ',
    '  ###......###  '
  ],
  // 4. Rounded Bob
  [
    '    ########    ',
    '   ##########   ',
    '  ############  ',
    '  ###......###  ',
    '  ##........##  ',
    '  ##........##  ',
    '  ###......###  ',
    '                '
  ],
  // 5. High Top Bun
  [
    '      ####      ',
    '     ######     ',
    '    ########    ',
    '   ###....###   ',
    '   ##......##   ',
    '                ',
    '                ',
    '                '
  ],
  // 6. Curly Cloud Puff
  [
    '    ## ## ##    ',
    '   ##########   ',
    '  ############  ',
    '  ###......###  ',
    '  ##........##  ',
    '   #........#   ',
    '                ',
    '                '
  ],
  // 7. Cozy Beanie
  [
    '      ####      ',
    '     ######     ',
    '    ########    ',
    '   ##########   ',
    '   ##########   ',
    '                ',
    '                ',
    '                '
  ],
  // 8. Flat-Brim Cap
  [
    '     ######     ',
    '    ########    ',
    '    ########    ',
    '    ##########  ',
    '                ',
    '                ',
    '                ',
    '                '
  ]
];

const EYES: readonly string[][] = [
  // Gentle Dots
  ['     #    #     ', '                '],
  // Happy Curved Eyes (^ ^)
  ['    # #  # #    ', '                '],
  // Soft Tall Eyes
  ['     #    #     ', '     #    #     '],
  // Friendly Round Glasses
  ['    ###  ###    ', '    #.#..#.#    ']
];

const SHIRTS: readonly string[][] = [
  // Crew Neck
  ['      #  #      ', '    ###..###    ', '   ##########   ', '  ############  '],
  // V-Neck Sweater
  ['      #  #      ', '    ###..###    ', '   ####..####   ', '  ############  '],
  // Collared Shirt
  ['      #  #      ', '    ##.##.##    ', '   ##########   ', '  ############  '],
  // Overalls / Straps
  ['      #  #      ', '    ##.##.##    ', '   ##.####.##   ', '  ############  ']
];

/** Build the 16×16 char grid (the template's stamping pass verbatim,
 * minus the canvas render). Cells hold '#', '.' or ' '. */
function buildLayerGrid(slug: string): string[][] {
  const rng = createRng(hashSlug(slug.trim().toLowerCase()));
  const pick = <T>(arr: readonly T[]): T => arr[Math.floor(rng() * arr.length)]!;

  // Base friendly rounded head contour (rows 0..15)
  const canvasGrid: string[][] = [
    '                ',
    '                ',
    '                ',
    '     ######     ',
    '    #......#    ',
    '   #........#   ',
    '   #........#   ',
    '  ##........##  ',
    '  ##........##  ',
    '   #........#   ',
    '    #......#    ',
    '     ######     ',
    '                ',
    '                ',
    '                ',
    '                '
  ].map((row) => row.split(''));

  const stamp = (layer: readonly string[], startY: number): void => {
    layer.forEach((row, dy) => {
      for (let x = 0; x < SIZE; x++) {
        const ch = row[x];
        if (ch === '#' || ch === '.') {
          canvasGrid[startY + dy]![x] = ch;
        }
      }
    });
  };

  const hair = pick(HAIRS);
  const eyes = pick(EYES);
  const shirt = pick(SHIRTS);

  stamp(hair, 1);
  stamp(eyes, 7);
  stamp(shirt, 12);

  return canvasGrid;
}

/** The SVG string: the full-size ground rect + row-run INK rects
 * (crispEdges). The template's canvas render flattens every cell to
 * ink-or-ground ('#' → INK, '.'/' ' → BG) — the SVG does the same. */
export function agentAvatarSvg(slug: string): string {
  const grid = buildLayerGrid(slug);
  const parts: string[] = [
    `<rect x="0" y="0" width="${SIZE}" height="${SIZE}" fill="${BG}"/>`
  ];
  for (let y = 0; y < SIZE; y++) {
    let x = 0;
    while (x < SIZE) {
      const ch = grid[y]![x]!;
      let w = 1;
      while (x + w < SIZE && grid[y]![x + w] === ch) w++;
      if (ch === '#') {
        parts.push(`<rect x="${x}" y="${y}" width="${w}" height="1" fill="${INK}"/>`);
      }
      x += w;
    }
  }
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}" ` +
    `shape-rendering="crispEdges">${parts.join('')}</svg>`
  );
}

/** The data URI for an <img> tag (the page's render path). */
export function agentAvatarUri(slug: string): string {
  return `data:image/svg+xml,${encodeURIComponent(agentAvatarSvg(slug))}`;
}
