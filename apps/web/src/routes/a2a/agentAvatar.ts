/**
 * The /a2a/{slug} page's generated avatar (owner template v8
 * 2026-12-24): a 12×12 layered pixel-art face with SYMMETRIC 1px eyes
 * and its own #E2DDD5 background rect — FNV-1a 32-bit hash with trait
 * picks by BIT SHIFTS (no PRNG): skin (hash%3), hair color
 * ((hash>>>4)%7), body color ((hash>>>8)%7), hair style
 * ((hash>>>12)%6), body style ((hash>>>16)%4). Layers: a FIXED base
 * face grid (rows 2–8: forehead, symmetric eyes at x=4/x=7, mouth,
 * chin, neck shadow), hair templates overriding rows 0–5, body
 * templates overriding rows 9–11. Legend: '.' transparent | 'S' skin
 * | 's' skin shadow | 'E' eyes | 'M' mouth | 'H' hair | 'h' hair
 * accent/band | 'B' shirt | 'b' shirt accent.
 *
 * The same slug renders the same face on every reload; a different
 * slug a different face.
 */

/** Deterministic string hash (FNV-1a 32-bit). */
export function hashSlug(str: string): number {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/* ------------------------------------------------------------------ */
/* The trait tables (the owner template v7 verbatim)                   */
/* ------------------------------------------------------------------ */

// 1. Color Palettes (extracted from reference)
const SKINS = [
  { main: '#FFCC99', shadow: '#F2B279', mouth: '#E88D72' },
  { main: '#F5C29B', shadow: '#E0A377', mouth: '#D97B66' },
  { main: '#E0A882', shadow: '#C98E67', mouth: '#B86B58' }
];

const HAIR_COLORS = [
  { main: '#5C3824', accent: '#FF4081' }, // Brown
  { main: '#4A4A4A', accent: '#FF4081' }, // Charcoal
  { main: '#8A0E32', accent: '#FFD54F' }, // Burgundy
  { main: '#E64A19', accent: '#26C6DA' }, // Ginger / Orange
  { main: '#2B110E', accent: '#FF6E9C' }, // Dark Espresso
  { main: '#9E9E9E', accent: '#4DD0E1' }, // Silver / Grey
  { main: '#F5A623', accent: '#29B6F6' } // Blonde
];

const BODY_COLORS = [
  { main: '#E5A93B', accent: '#E0E0E0' }, // Yellow + White tee
  { main: '#E54D42', accent: '#FF8A80' }, // Red striped
  { main: '#37474F', accent: '#9CCC65' }, // Dark jacket + Lime
  { main: '#00BFA5', accent: '#00796B' }, // Teal
  { main: '#FF9800', accent: '#E65100' }, // Orange jacket
  { main: '#AD1457', accent: '#6A1B9A' }, // Magenta
  { main: '#90A4AE', accent: '#CFD8DC' } // Light Blue-Grey
];

// 2. Fixed Base Face (Rows 3-7) + Hair/Body Templates (12x12)
const HAIR_STYLES = [
  // Short crop (Top-left)
  [
    '..HHHHHHHH..',
    '.HHHHHHHHHH.',
    '.HH......HH.',
    '.H........H.',
    '............',
    '............'
  ],
  // Medium bob (Top-2)
  [
    '...HHHHHH...',
    '..HHHHHHHH..',
    '.HH......HH.',
    '.H........H.',
    '.HH......HH.',
    '..HH....HH..'
  ],
  // Pigtails with ties (Top-4)
  [
    '...HHHHHH...',
    '..HHHHHHHH..',
    '..H......H..',
    '............',
    '.hH......Hh.',
    'HH........HH'
  ],
  // Curly volume (Mid-left)
  [
    '...HHhhHH...',
    '.HHHHHHHHHH.',
    'HHH......HHH',
    'HH........HH',
    '.H........H.',
    '............'
  ],
  // Long wavy hair (Mid-4)
  [
    '...HHHHHH...',
    '..HHHHHHHH..',
    '.HH......HH.',
    '.H........H.',
    'HHH......HHH',
    'HH........HH'
  ],
  // Beanie / Hat (Mid-right)
  [
    '...hhhhhh...',
    '..hhhhhhhh..',
    '.hHHHHHHHHh.',
    '.H........H.',
    '.HH......HH.',
    '.HH......HH.'
  ]
];

const BODY_STYLES = [
  // Jacket over undershirt
  ['...BBssBB...', '..BBBbbBBB..', '..BBBbbBBB..'],
  // Crewneck with horizontal stripe
  ['....BssB....', '..BBBBBBBB..', '..BbbbbbbB..'],
  // V-neck / Collar shirt
  ['...bBssBb...', '..BBBBBBBB..', '..BBbBBbBB..'],
  // Open vest
  ['...BBssBB...', '..BBbbbbBB..', '..BBbbbbBB..']
];

  // 4. Fixed Base Face (Symmetric 1px eyes at x=4 and x=7)
  const FACE_GRID: readonly string[][] = [
    '............',
    '............',
    '...SSSSSS...',
    '...SSSSSS...',
    '..SSESSESS..',
    '...SSSSSS...',
    '...SSMMSS...',
    '....SSSS....',
    '.....ss.....',
    '............',
    '............',
    '............'
  ].map((row) => row.split(''));

const SIZE = 12;

/** The raw SVG string (the template verbatim — the only fix is the
 * xmlns, whose 'http://w3.org' typo would render a blank image; the
 * correct namespace is http://www.w3.org/2000/svg). */
export function agentAvatarSvg(
  slug: string,
  size = 120,
  bgColor = '#E2DDD5'
): string {
  const hash = hashSlug(slug.toLowerCase().trim());

  // 3. Deterministically pick traits using bit shifts from the hash
  const skin = SKINS[hash % SKINS.length]!;
  const hairColor = HAIR_COLORS[(hash >>> 4) % HAIR_COLORS.length]!;
  const bodyColor = BODY_COLORS[(hash >>> 8) % BODY_COLORS.length]!;
  const hair = HAIR_STYLES[(hash >>> 12) % HAIR_STYLES.length]!;
  const body = BODY_STYLES[(hash >>> 16) % BODY_STYLES.length]!;

  const colorMap: Record<string, string> = {
    S: skin.main,
    s: skin.shadow,
    E: '#2C221E',
    M: skin.mouth,
    H: hairColor.main,
    h: hairColor.accent,
    B: bodyColor.main,
    b: bodyColor.accent
  };

  let rects = `<rect width="${SIZE}" height="${SIZE}" fill="${bgColor}" />`;

  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      // Layer priority: Hair (top 6 rows) -> Body (bottom 3 rows) -> Base Face
      let pixel = FACE_GRID[y]![x]!;

      if (y < 6 && hair[y]![x] !== '.') {
        pixel = hair[y]![x]!;
      }
      if (y >= 9 && body[y - 9]![x] !== '.') {
        pixel = body[y - 9]![x]!;
      }

      if (pixel !== '.' && colorMap[pixel]) {
        rects += `<rect x="${x}" y="${y}" width="1" height="1" fill="${colorMap[pixel]}" />`;
      }
    }
  }

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}" ` +
    `width="${size}" height="${size}" shape-rendering="crispEdges">${rects}</svg>`
  );
}

/** The data URI for an <img> tag (the page's render path). */
export function agentAvatarUri(slug: string): string {
  return `data:image/svg+xml,${encodeURIComponent(agentAvatarSvg(slug))}`;
}
