/**
 * The /a2a/{slug} page's generated avatar (owner template v5
 * 2026-12-24): a 24×24 1-bit MONOCHROME 3/4-profile portrait
 * (#262423 ink on #EBE4E0) — FNV-1a hash → Mulberry32 PRNG →
 * deterministic traits (9 hair/headgear styles incl. dithered buzz,
 * hoodie, snapback; 3 jaw types; wire glasses / dark shades; 3 brow
 * types; 5 mouths incl. goatee / full beard; 3 shirt styles; cheek
 * pixel). The same slug renders the same face on every reload; a
 * different slug a different face.
 *
 * The template's canvas renderer is swapped for an SVG data URI
 * (row-run rects, crispEdges — crisper <img> scaling, no canvas
 * dependency); the grid logic is the template verbatim.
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
/* The trait tables (the owner template v5 verbatim)                   */
/* ------------------------------------------------------------------ */

const BG = '#EBE4E0';
const INK = '#262423';

const SIZE = 24;

/** Build the 24×24 1-bit grid (the template's drawing pass verbatim,
 * minus the canvas render). */
function buildMonoGrid(slug: string): string[][] {
  const rng = createRng(hashSlug(slug.trim().toLowerCase()));
  const pick = <T>(arr: readonly T[]): T => arr[Math.floor(rng() * arr.length)]!;

  const grid: string[][] = Array.from({ length: SIZE }, () => Array<string>(SIZE).fill(BG));

  const px = (x: number, y: number, c: string = INK): void => {
    if (x >= 0 && x < SIZE && y >= 0 && y < SIZE) grid[y]![x] = c;
  };
  const rect = (x: number, y: number, w: number, h: number, c: string = INK): void => {
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) px(x + dx, y + dy, c);
    }
  };
  const clear = (x: number, y: number, w: number, h: number): void =>
    rect(x, y, w, h, BG);

  // Trait selections
  const hairStyle = pick([
    'buzz_dither',
    'side_swept',
    'quiff_curl',
    'ponytail_long',
    'bun_earring',
    'hoodie',
    'snapback_cap',
    'short_fade',
    'curly_bob'
  ] as const);
  const jawType = pick(['square', 'round', 'cheeky'] as const);
  const eyewear = pick(['none', 'none', 'wire_glasses', 'dark_shades'] as const);
  const browType = pick(['flat', 'angled', 'thick'] as const);
  const mouthType = pick([
    'neutral',
    'smirk',
    'open_o',
    'goatee',
    'full_beard'
  ] as const);
  const shirtStyle = pick(['collar_v', 'crew_neck', 'hoodie_straps'] as const);

  // --- 1. BACK LAYER (Long hair or Hoodie outer shell) ---
  if (hairStyle === 'ponytail_long') {
    rect(6, 5, 4, 15, INK);
    px(5, 7, INK);
    px(5, 11, INK);
  } else if (hairStyle === 'bun_earring') {
    rect(3, 6, 3, 4, INK);
    px(4, 5, INK);
    px(4, 10, INK);
  } else if (hairStyle === 'curly_bob') {
    rect(4, 5, 4, 9, INK);
    px(3, 7, INK);
    px(3, 10, INK);
  } else if (hairStyle === 'hoodie') {
    rect(7, 2, 9, 2, INK);
    rect(5, 4, 13, 3, INK);
    rect(4, 7, 15, 10, INK);
    rect(3, 11, 17, 7, INK);
  }

  // --- 2. FACE BASE SILHOUETTE (3/4 turned right) ---
  clear(8, 5, 9, 12);
  if (jawType === 'cheeky') {
    clear(17, 11, 1, 4);
  }

  // Crisp 1px head outline
  rect(8, 4, 9, 1, INK);
  rect(7, 5, 1, 11, INK);
  rect(17, 5, 1, 6, INK);
  if (jawType === 'square') {
    rect(17, 11, 1, 5, INK);
    rect(8, 16, 9, 1, INK);
    rect(9, 17, 7, 1, INK);
  } else if (jawType === 'round') {
    rect(17, 11, 1, 4, INK);
    px(16, 15, INK);
    rect(9, 16, 7, 1, INK);
    rect(10, 17, 5, 1, INK);
  } else if (jawType === 'cheeky') {
    rect(18, 11, 1, 4, INK);
    px(17, 15, INK);
    rect(8, 16, 9, 1, INK);
    rect(9, 17, 7, 1, INK);
  }

  // Left Ear
  clear(6, 9, 2, 4);
  rect(6, 9, 1, 4, INK);
  px(5, 10, INK);
  px(5, 11, INK);
  px(7, 10, INK);
  if (hairStyle === 'bun_earring') {
    rect(6, 13, 2, 2, INK);
    px(6, 13, BG);
  }

  // --- 3. NECK & SHOULDERS ---
  rect(9, 18, 1, 3, INK);
  rect(14, 18, 1, 2, INK);
  rect(5, 21, 13, 3, INK);
  rect(4, 22, 15, 2, INK);

  if (hairStyle === 'hoodie' || shirtStyle === 'hoodie_straps') {
    clear(9, 20, 6, 2);
    px(10, 22, BG);
    px(13, 22, BG);
  } else if (shirtStyle === 'collar_v') {
    clear(9, 20, 6, 1);
    clear(10, 21, 4, 2);
    px(9, 22, BG);
    px(14, 22, BG);
  } else if (shirtStyle === 'crew_neck') {
    clear(10, 20, 5, 2);
  }

  // --- 4. HAIR & HEADGEAR ---
  if (hairStyle === 'buzz_dither') {
    rect(8, 3, 8, 1, INK);
    rect(7, 4, 10, 3, BG);
    for (let y = 4; y <= 6; y++) {
      for (let x = 7; x <= 16; x++) {
        if ((x + y) % 2 === 0) px(x, y, INK);
      }
    }
    rect(7, 5, 1, 4, INK);
    rect(17, 5, 1, 2, INK);
  } else if (hairStyle === 'side_swept') {
    rect(8, 2, 9, 2, INK);
    rect(6, 3, 12, 3, INK);
    rect(6, 6, 6, 2, INK);
    rect(6, 8, 3, 2, INK);
    px(12, 4, BG);
    px(13, 4, BG);
  } else if (hairStyle === 'quiff_curl') {
    rect(8, 2, 10, 4, BG);
    rect(9, 1, 8, 1, INK);
    rect(7, 2, 2, 3, INK);
    rect(17, 2, 2, 3, INK);
    rect(7, 5, 11, 1, INK);
    px(11, 3, INK);
    px(12, 4, INK);
    px(14, 3, INK);
  } else if (hairStyle === 'ponytail_long') {
    rect(7, 2, 10, 3, INK);
    rect(6, 4, 3, 4, INK);
    px(11, 4, BG);
  } else if (hairStyle === 'bun_earring') {
    rect(7, 2, 10, 3, INK);
    px(10, 4, BG);
    px(14, 4, BG);
  } else if (hairStyle === 'curly_bob') {
    rect(6, 2, 11, 3, INK);
    rect(5, 4, 3, 4, INK);
    px(10, 3, BG);
  } else if (hairStyle === 'short_fade') {
    rect(8, 2, 9, 3, INK);
    rect(7, 4, 2, 4, INK);
  } else if (hairStyle === 'snapback_cap') {
    rect(8, 2, 9, 5, BG);
    rect(9, 1, 7, 1, INK);
    rect(7, 2, 1, 4, INK);
    rect(16, 2, 1, 4, INK);
    rect(7, 6, 14, 1, INK);
    rect(11, 3, 3, 2, INK);
  } else if (hairStyle === 'hoodie') {
    rect(8, 5, 9, 2, INK);
  }

  // --- 5. EYEBROWS, EYES, & NOSE ---
  if (hairStyle !== 'hoodie' && eyewear !== 'dark_shades') {
    if (browType === 'flat') {
      rect(10, 7, 2, 1, INK);
      rect(15, 7, 2, 1, INK);
    } else if (browType === 'angled') {
      rect(10, 7, 2, 1, INK);
      px(11, 8, INK);
      rect(15, 7, 2, 1, INK);
      px(15, 8, INK);
    } else if (browType === 'thick') {
      rect(9, 7, 3, 1, INK);
      rect(15, 7, 3, 1, INK);
    }
  }

  if (eyewear === 'wire_glasses') {
    rect(7, 9, 2, 1, INK);
    rect(9, 8, 4, 3, INK);
    clear(10, 9, 2, 1);
    px(11, 9, INK);
    px(13, 9, INK);
    rect(14, 8, 4, 3, INK);
    clear(15, 9, 2, 1);
    px(16, 9, INK);
  } else if (eyewear === 'dark_shades') {
    rect(7, 8, 11, 1, INK);
    rect(9, 9, 3, 2, INK);
    rect(14, 9, 3, 2, INK);
    px(10, 9, BG);
    px(15, 9, BG);
  } else {
    px(11, 9, INK);
    px(15, 9, INK);
    if (rng() > 0.5) {
      px(10, 9, INK);
    }
  }

  // 3/4 Profile Nose
  px(14, 10, INK);
  rect(13, 11, 2, 1, INK);

  if (rng() > 0.65) {
    px(9, 13, INK);
  }

  // --- 6. MOUTH & FACIAL HAIR ---
  if (mouthType === 'neutral') {
    rect(12, 14, 3, 1, INK);
    px(13, 15, INK);
  } else if (mouthType === 'smirk') {
    rect(12, 14, 3, 1, INK);
    px(15, 13, INK);
    px(13, 15, INK);
  } else if (mouthType === 'open_o') {
    rect(12, 13, 3, 3, INK);
    px(13, 14, BG);
  } else if (mouthType === 'goatee') {
    rect(12, 13, 3, 1, INK);
    rect(12, 15, 3, 2, INK);
  } else if (mouthType === 'full_beard') {
    rect(10, 12, 7, 5, INK);
    rect(12, 13, 3, 2, BG);
    px(13, 14, INK);
  }

  return grid;
}

/** The SVG string: one full-size bg rect + row-run rects (crispEdges). */
export function agentAvatarSvg(slug: string): string {
  const grid = buildMonoGrid(slug);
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
