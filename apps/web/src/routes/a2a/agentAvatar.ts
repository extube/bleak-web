/**
 * The /a2a/{slug} page's generated avatar (owner template v4
 * 2026-12-24): a 16×16 flat-pixel avatar with clean, separated eyes —
 * FNV-1a hash → Mulberry32 PRNG → deterministic traits (7 high-
 * contrast flat-art palettes, the duotone contrast inversion, 9
 * hair/headgear styles, 4 torso styles, a FIXED 6px-wide symmetric
 * head on columns 5..10, 5 eye styles on x=6/x=9, 5 mouth styles).
 * The same slug renders the same face on every reload; a different
 * slug a different face.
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
/* The trait tables (the owner template v4 verbatim)                   */
/* ------------------------------------------------------------------ */

const BG = '#EBE4E0';

/** High-contrast 4-color palettes: [face/skin, dark hair/ink, crisp
 * light/white, pop accent]. */
const PALETTES: readonly string[][] = [
  ['#F06459', '#1B222C', '#FFFFFF', '#1584B8'], // Coral + Midnight + White + Cyan
  ['#18A4E0', '#1B222C', '#FFFFFF', '#E63946'], // Electric Cyan + Midnight + White + Red
  ['#E63946', '#FFFFFF', '#F8AD9D', '#1D3557'], // Crimson + White + Peach + Navy
  ['#1D3557', '#48CAE4', '#FFFFFF', '#F06459'], // Deep Navy + Ice Blue + White + Coral
  ['#F4A261', '#1B222C', '#FFFFFF', '#2A9D8F'], // Warm Apricot + Charcoal + White + Teal
  ['#3A86FF', '#1B222C', '#FFFFFF', '#FFBE0B'], // Cobalt + Charcoal + White + Signal Yellow
  ['#8338EC', '#1B222C', '#FFFFFF', '#FF006E'] // Violet + Charcoal + White + Magenta
];

const SIZE = 16;

/** Build the 16×16 color grid (the template's drawing pass verbatim,
 * minus the canvas render). */
function buildPortraitGrid(slug: string): string[][] {
  const rng = createRng(hashSlug(slug.trim().toLowerCase()));
  const pick = <T>(arr: readonly T[]): T => arr[Math.floor(rng() * arr.length)]!;

  const palette = pick(PALETTES);
  const skin = palette[0]!;
  const dark = palette[1]!;
  const light = palette[2]!;
  const accent = palette[3]!;

  // Occasional stylized monochrome/blue/dark portraits like the reference
  const invertContrast = rng() > 0.75;
  const faceColor = invertContrast ? dark : skin;
  const hairColor = invertContrast ? accent : dark;
  const eyeColor = invertContrast ? light : dark;
  const mouthColor = light;
  const shirtColor = pick(
    [accent, dark, light, skin].filter((c) => c !== BG && c !== faceColor)
  );
  const collarColor = shirtColor === light ? accent : light;

  const grid: string[][] = Array.from({ length: SIZE }, () => Array<string>(SIZE).fill(BG));

  const px = (x: number, y: number, c: string): void => {
    if (x >= 0 && x < SIZE && y >= 0 && y < SIZE) grid[y]![x] = c;
  };
  const rect = (x: number, y: number, w: number, h: number, c: string): void => {
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) px(x + dx, y + dy, c);
    }
  };

  // --- 1. HEAD DIMENSIONS (Consistent 6px wide face for clean symmetry) ---
  // Centered on columns 5..10 (x = 5, 6, 7, 8, 9, 10)
  // Left eye sits on x = 6, Nose bridge on x = 7..8, Right eye on x = 9
  const headX = 5;
  const headW = 6;

  const hairStyle = pick([
    'short_crop',
    'long_straight',
    'bob_bangs',
    'afro_puff',
    'quiff_fade',
    'cap_forward',
    'fedora_hat',
    'bandana',
    'cyber_antenna'
  ] as const);

  // Back hair layer (drawn behind head & shoulders)
  if (hairStyle === 'long_straight') {
    rect(4, 3, 8, 11, hairColor);
    px(3, 5, hairColor);
    px(12, 5, hairColor);
  } else if (hairStyle === 'afro_puff') {
    rect(4, 2, 8, 8, hairColor);
    rect(3, 4, 10, 5, hairColor);
    px(3, 2, hairColor);
    px(12, 2, hairColor);
  } else if (hairStyle === 'bob_bangs') {
    rect(4, 3, 8, 8, hairColor);
  }

  // --- 2. NECK & SHOULDERS ---
  rect(7, 11, 2, 2, faceColor);
  rect(4, 13, 8, 3, shirtColor);
  rect(3, 14, 10, 2, shirtColor);

  const torsoStyle = pick(['v_neck', 'collar', 'core_badge', 'suspenders'] as const);
  if (torsoStyle === 'v_neck') {
    rect(6, 13, 4, 1, collarColor);
    rect(7, 14, 2, 2, collarColor);
  } else if (torsoStyle === 'collar') {
    rect(6, 13, 1, 3, collarColor);
    rect(9, 13, 1, 3, collarColor);
  } else if (torsoStyle === 'core_badge') {
    rect(7, 14, 2, 1, collarColor);
  } else if (torsoStyle === 'suspenders') {
    rect(5, 13, 1, 3, collarColor);
    rect(10, 13, 1, 3, collarColor);
  }

  // --- 3. HEAD & EARS ---
  rect(headX, 4, headW, 7, faceColor);
  px(headX - 1, 7, faceColor);
  px(headX + headW, 7, faceColor);

  // --- 4. TOP HAIR & HEADGEAR (Never drops below y=5 over the eyes) ---
  if (hairStyle === 'short_crop') {
    rect(5, 2, 6, 3, hairColor);
    px(4, 4, hairColor);
    px(11, 4, hairColor);
  } else if (hairStyle === 'long_straight') {
    rect(5, 2, 6, 2, hairColor);
    px(5, 4, hairColor);
    px(10, 4, hairColor);
  } else if (hairStyle === 'bob_bangs') {
    rect(5, 2, 6, 3, hairColor);
    rect(4, 4, 1, 6, hairColor);
    rect(11, 4, 1, 6, hairColor);
  } else if (hairStyle === 'afro_puff') {
    rect(5, 2, 6, 2, hairColor);
  } else if (hairStyle === 'quiff_fade') {
    rect(5, 2, 7, 2, hairColor);
    rect(6, 1, 5, 1, hairColor);
    px(5, 4, hairColor);
  } else if (hairStyle === 'cap_forward') {
    rect(5, 2, 6, 3, hairColor);
    rect(6, 4, 7, 1, hairColor);
    px(7, 3, light);
  } else if (hairStyle === 'fedora_hat') {
    rect(5, 2, 6, 2, hairColor);
    rect(3, 4, 10, 1, hairColor);
  } else if (hairStyle === 'bandana') {
    rect(5, 2, 6, 3, light);
    px(11, 3, light);
    px(12, 4, light);
  } else if (hairStyle === 'cyber_antenna') {
    rect(7, 1, 2, 2, accent);
    px(7, 3, dark);
  }

  // --- 5. EYES (Always two clearly separated eyes on x=6 and x=9) ---
  const eyeStyle = pick([
    'tall_eyes',
    'square_eyes',
    'pixel_dots',
    'two_lens_shades',
    'white_shades'
  ] as const);

  if (eyeStyle === 'tall_eyes') {
    // Classic 1x2 vertical pixel eyes with 2px face gap between them
    rect(6, 6, 1, 2, eyeColor);
    rect(9, 6, 1, 2, eyeColor);
  } else if (eyeStyle === 'square_eyes') {
    // 1x1 eyes with subtle brow accent
    px(6, 6, eyeColor);
    px(9, 6, eyeColor);
    px(6, 5, hairColor);
    px(9, 5, hairColor);
  } else if (eyeStyle === 'pixel_dots') {
    px(6, 7, eyeColor);
    px(9, 7, eyeColor);
  } else if (eyeStyle === 'two_lens_shades') {
    // Two distinct 2x2 lenses separated by a 1px bridge
    rect(5, 6, 2, 2, dark);
    rect(9, 6, 2, 2, dark);
    px(7, 6, dark); // Thin top bridge
    px(8, 6, dark);
    px(5, 6, light); // Lens glint
    px(9, 6, light);
  } else if (eyeStyle === 'white_shades') {
    // Retro white-framed sunglasses from row 2 col 4 of reference
    rect(5, 6, 6, 2, light);
    px(6, 6, dark);
    px(9, 6, dark);
  }

  // --- 6. MOUTH & FACIAL HAIR (rows 8–10) ---
  const mouthStyle = pick([
    'smile_block',
    'beard_box',
    'stache',
    'grin_wide',
    'small_dot'
  ] as const);
  if (mouthStyle === 'smile_block') {
    rect(7, 9, 2, 1, mouthColor);
  } else if (mouthStyle === 'beard_box') {
    rect(5, 8, 6, 3, hairColor);
    rect(7, 9, 2, 1, mouthColor);
  } else if (mouthStyle === 'stache') {
    rect(6, 8, 4, 1, hairColor);
    rect(7, 9, 2, 1, mouthColor);
  } else if (mouthStyle === 'grin_wide') {
    rect(6, 9, 4, 1, mouthColor);
  } else if (mouthStyle === 'small_dot') {
    px(7, 9, mouthColor);
    px(8, 9, mouthColor);
  }

  return grid;
}

/** The SVG string: one full-size bg rect + row-run rects (crispEdges). */
export function agentAvatarSvg(slug: string): string {
  const grid = buildPortraitGrid(slug);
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
