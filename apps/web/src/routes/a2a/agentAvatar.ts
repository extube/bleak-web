/**
 * The /a2a/{slug} page's generated avatar (owner template
 * 2026-12-24): a crypto-punk-style 24×24 pixel face derived from the
 * slug — FNV-1a hash → Mulberry32 PRNG → deterministic traits (bg,
 * skin, hair, shades/mohawk/earring/cig). The same slug renders the
 * same face on every reload; a different slug a different face.
 *
 * The template's canvas renderer is swapped for an SVG data URI
 * (crisper <img> scaling, no canvas dependency) — the grid logic is
 * the template verbatim.
 */

/** 1. Convert any slug string into a 32-bit integer seed (FNV-1a). */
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
/* The trait tables (the owner template verbatim)                      */
/* ------------------------------------------------------------------ */

const BG_COLORS: readonly string[] = ['#638596', '#829bb0', '#95554f', '#5b7d5e', '#765d8a'];

interface Skin {
  base: string;
  shade: string;
}

const SKIN_TONES: readonly Skin[] = [
  { base: '#f2c19d', shade: '#d99f77' },
  { base: '#c68642', shade: '#a3672c' },
  { base: '#8d5524', shade: '#6b3e17' },
  { base: '#7da27e', shade: '#5c805d' }, // Zombie
  { base: '#a4d8e6', shade: '#7eb8c9' } // Alien
];

const HAIR_COLORS: readonly string[] = [
  '#222222',
  '#6e3b1e',
  '#d4a017',
  '#b8332a',
  '#4b8b3b',
  '#e8e8e8'
];

const SIZE = 24;

/** Build the 24×24 color grid (the template's drawing pass verbatim,
 * minus the canvas render). */
function buildPunkGrid(slug: string): string[][] {
  const rng = createRng(hashSlug(slug.trim().toLowerCase()));
  const pick = <T>(arr: readonly T[]): T => arr[Math.floor(rng() * arr.length)]!;

  const bg = pick(BG_COLORS);
  const skin = pick(SKIN_TONES);
  const hair = pick(HAIR_COLORS);
  const hasShades = rng() > 0.55;
  const hasMohawk = rng() > 0.5;
  const hasEarring = rng() > 0.65;
  const hasCig = rng() > 0.7;

  const grid: string[][] = Array.from({ length: SIZE }, () => Array<string>(SIZE).fill(bg));
  const px = (x: number, y: number, color: string): void => {
    if (x >= 0 && x < SIZE && y >= 0 && y < SIZE) grid[y]![x] = color;
  };
  const rect = (x: number, y: number, w: number, h: number, color: string): void => {
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) px(x + dx, y + dy, color);
    }
  };

  // Head silhouette & neck
  rect(8, 6, 8, 12, skin.base);
  rect(7, 8, 10, 8, skin.base);
  rect(9, 18, 6, 6, skin.base);
  rect(9, 18, 2, 6, skin.shade); // Neck shadow
  rect(7, 11, 1, 3, skin.shade); // Ear

  // Outline
  rect(8, 5, 8, 1, '#000');
  rect(7, 6, 1, 2, '#000');
  rect(16, 6, 1, 2, '#000');
  rect(6, 8, 1, 8, '#000');
  rect(17, 8, 1, 8, '#000');
  rect(7, 16, 1, 2, '#000');
  rect(16, 16, 1, 2, '#000');
  rect(8, 18, 1, 6, '#000');
  rect(15, 18, 1, 6, '#000');

  // Hair / Mohawk
  if (hasMohawk) {
    rect(11, 1, 2, 5, hair);
    rect(10, 2, 1, 3, '#000');
    rect(13, 2, 1, 3, '#000');
    rect(11, 0, 2, 1, '#000');
  } else {
    rect(8, 5, 8, 2, hair);
    rect(7, 6, 2, 2, hair);
    rect(15, 6, 2, 2, hair);
  }

  // Eyes or Shades
  if (hasShades) {
    rect(8, 10, 9, 2, '#111');
    px(10, 10, '#555');
    px(14, 10, '#555');
  } else {
    rect(9, 10, 2, 2, '#fff');
    px(10, 11, '#000');
    rect(13, 10, 2, 2, '#fff');
    px(14, 11, '#000');
  }

  // Nose & Mouth
  px(12, 12, skin.shade);
  px(12, 13, skin.shade);
  rect(10, 15, 4, 1, '#5e2c25');

  // Accessories
  if (hasEarring) px(6, 13, '#ffd700');
  if (hasCig) {
    rect(14, 15, 4, 1, '#fff');
    px(18, 15, '#ff4500');
  }

  return grid;
}

/** The SVG string: one full-size bg rect + row-run rects (crispEdges). */
export function agentAvatarSvg(slug: string): string {
  const grid = buildPunkGrid(slug);
  const bg = grid[0]![0]!;
  const parts: string[] = [
    `<rect x="0" y="0" width="${SIZE}" height="${SIZE}" fill="${bg}"/>`
  ];
  for (let y = 0; y < SIZE; y++) {
    let x = 0;
    while (x < SIZE) {
      const color = grid[y]![x]!;
      let w = 1;
      while (x + w < SIZE && grid[y]![x + w] === color) w++;
      if (color !== bg) {
        parts.push(`<rect x="${x}" y="${y}" width="${w}" height="1" fill="${color}"/>`);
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
