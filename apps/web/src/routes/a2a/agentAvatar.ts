/**
 * The /a2a/{slug} page's generated avatar (owner template v2
 * 2026-12-24): a richly detailed 24×24 AI-AGENT robot face derived
 * from the slug — FNV-1a hash → Mulberry32 PRNG → deterministic
 * traits (8 chassis palettes, LED colors, 5 head shapes, 6 top-gear,
 * 5 ear-gear, 7 eye styles, 5 mouth styles, 4 body styles, forehead
 * node / cheek rivets / face plate). The same slug renders the same
 * face on every reload; a different slug a different face.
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
/* The trait tables (the owner template v2 verbatim)                   */
/* ------------------------------------------------------------------ */

const BG_COLOR = '#EBE4E0';
const INK = '#18181b';

/** 8 Chassis Palettes (base, shadow, highlight). */
interface Chassis {
  base: string;
  shade: string;
  light: string;
}

const CHASSIS_TONES: readonly Chassis[] = [
  { base: '#9aa5b1', shade: '#616e7c', light: '#cbd2d9' }, // Brushed Steel
  { base: '#4a5568', shade: '#2d3748', light: '#718096' }, // Matte Obsidian
  { base: '#e2d5c1', shade: '#b8a68e', light: '#f5efe6' }, // Classic Macintosh Beige
  { base: '#4c6ef5', shade: '#364fc7', light: '#748ffc' }, // Neural Cobalt
  { base: '#2f9e44', shade: '#237032', light: '#51cf66' }, // Bio-Synth Green
  { base: '#e8590c', shade: '#a63d06', light: '#ff922b' }, // Industrial Safety Orange
  { base: '#d6336c', shade: '#9c1f4b', light: '#f06595' }, // Cyber Crimson
  { base: '#f59f00', shade: '#b87400', light: '#fcc419' } // Hazard Gold
];

/** Glowing Optical / Core Colors. */
const LED_COLORS: readonly string[] = [
  '#00f5d4',
  '#ff2a6d',
  '#fee440',
  '#00bbf9',
  '#39ff14',
  '#ff9f1c',
  '#ffffff'
];

const SIZE = 24;

/** Build the 24×24 color grid (the template's drawing pass verbatim,
 * minus the canvas render). */
function buildAgentGrid(slug: string): string[][] {
  const rng = createRng(hashSlug(slug.trim().toLowerCase()));
  const pick = <T>(arr: readonly T[]): T => arr[Math.floor(rng() * arr.length)]!;

  const chassis = pick(CHASSIS_TONES);
  const accentChassis = pick(CHASSIS_TONES);
  const led = pick(LED_COLORS);
  const altLed = pick(LED_COLORS);

  // Structural & Trait Variations
  const headShape = pick(['box', 'chamfer', 'tall', 'wide', 'dome'] as const);
  const topGear = pick([
    'single_antenna',
    'dual_horns',
    'radar_dish',
    'crown_fins',
    'halo_ring',
    'none'
  ] as const);
  const earGear = pick(['pods', 'headphones', 'bolts', 'fins', 'none'] as const);
  const eyeStyle = pick([
    'cyclops_visor',
    'dual_optics',
    'tri_lens',
    'matrix_scan',
    'crt_screen',
    'angry_slit',
    'binary_dots'
  ] as const);
  const mouthStyle = pick([
    'speaker_grill',
    'waveform',
    'vent_slots',
    'status_bar',
    'jaw_clamp'
  ] as const);
  const bodyStyle = pick([
    'standard',
    'heavy_pauldrons',
    'collar_core',
    'asym_arm'
  ] as const);

  const hasForeheadNode = rng() > 0.55;
  const hasCheekRivets = rng() > 0.5;
  const hasFacePlate = rng() > 0.6;

  const grid: string[][] = Array.from({ length: SIZE }, () =>
    Array<string>(SIZE).fill(BG_COLOR)
  );

  const px = (x: number, y: number, color: string): void => {
    if (x >= 0 && x < SIZE && y >= 0 && y < SIZE) grid[y]![x] = color;
  };
  const rect = (x: number, y: number, w: number, h: number, color: string): void => {
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) px(x + dx, y + dy, color);
    }
  };
  // Draw filled shape and automatically trace 1px dark outline around it
  const drawOutlinedMask = (
    coords: Array<[number, number]>,
    fillFn: (x: number, y: number) => void
  ): void => {
    const set = new Set(coords.map(([x, y]) => `${x},${y}`));
    coords.forEach(([x, y]) => {
      fillFn(x, y);
      for (const [dx, dy] of [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1]
      ] as const) {
        const nx = x + dx;
        const ny = y + dy;
        if (!set.has(`${nx},${ny}`)) px(nx, ny, INK);
      }
    });
  };

  // --- 1. TOP HEADGEAR / ANTENNAS ---
  if (topGear === 'single_antenna') {
    rect(11, 2, 2, 3, INK);
    rect(11, 1, 2, 1, led);
  } else if (topGear === 'dual_horns') {
    rect(7, 2, 2, 3, INK);
    rect(15, 2, 2, 3, INK);
    px(7, 1, led);
    px(16, 1, led);
  } else if (topGear === 'radar_dish') {
    rect(9, 2, 6, 1, INK);
    rect(10, 3, 4, 1, chassis.light);
    rect(11, 4, 2, 1, INK);
    px(11, 1, led);
  } else if (topGear === 'crown_fins') {
    rect(8, 3, 1, 2, INK);
    rect(11, 2, 2, 3, INK);
    rect(15, 3, 1, 2, INK);
    px(11, 1, led);
  } else if (topGear === 'halo_ring') {
    rect(8, 2, 8, 1, led);
    px(7, 3, led);
    px(16, 3, led);
  }

  // --- 2. HEAD SILHOUETTES (5 DISTINCT SHAPES) ---
  const headCoords: Array<[number, number]> = [];
  let minY = 6;
  let maxY = 16;
  let minX = 7;
  let maxX = 16;

  if (headShape === 'box') {
    for (let y = 6; y <= 16; y++) {
      for (let x = 7; x <= 16; x++) headCoords.push([x, y]);
    }
  } else if (headShape === 'chamfer') {
    for (let y = 6; y <= 16; y++) {
      for (let x = 7; x <= 16; x++) {
        const isCorner = (y === 6 || y === 16) && (x === 7 || x === 16);
        if (!isCorner) headCoords.push([x, y]);
      }
    }
  } else if (headShape === 'tall') {
    minY = 5;
    maxY = 17;
    minX = 8;
    maxX = 15;
    for (let y = 5; y <= 17; y++) {
      for (let x = 8; x <= 15; x++) headCoords.push([x, y]);
    }
  } else if (headShape === 'wide') {
    minY = 7;
    maxY = 16;
    minX = 6;
    maxX = 17;
    for (let y = 7; y <= 16; y++) {
      for (let x = 6; x <= 17; x++) headCoords.push([x, y]);
    }
  } else if (headShape === 'dome') {
    for (let y = 6; y <= 16; y++) {
      for (let x = 7; x <= 16; x++) {
        if (y === 6 && (x <= 8 || x >= 15)) continue;
        if (y === 7 && (x === 7 || x === 16)) continue;
        headCoords.push([x, y]);
      }
    }
  }

  drawOutlinedMask(headCoords, (x, y) => {
    let color = chassis.base;
    if (y <= minY + 1) color = chassis.light;
    else if (y >= maxY - 1 || x === maxX) color = chassis.shade;
    if (hasFacePlate && y >= 13 && x >= minX + 1 && x <= maxX - 1) {
      color = accentChassis.base;
    }
    px(x, y, color);
  });

  // --- 3. SIDE EAR / COMM HARDWARE ---
  if (earGear === 'pods') {
    rect(minX - 2, 9, 1, 4, INK);
    rect(maxX + 2, 9, 1, 4, INK);
    px(minX - 2, 10, led);
    px(maxX + 2, 10, led);
  } else if (earGear === 'headphones') {
    rect(minX - 2, 8, 1, 6, accentChassis.base);
    rect(maxX + 2, 8, 1, 6, accentChassis.base);
    rect(minX - 3, 9, 1, 4, INK);
    rect(maxX + 3, 9, 1, 4, INK);
  } else if (earGear === 'bolts') {
    rect(minX - 2, 11, 1, 2, chassis.light);
    rect(maxX + 2, 11, 1, 2, chassis.light);
  } else if (earGear === 'fins') {
    rect(minX - 2, 7, 1, 3, led);
    rect(maxX + 2, 7, 1, 3, led);
  }

  // --- 4. FOREHEAD SENSOR & CHASSIS DETAILS ---
  if (hasForeheadNode && minY <= 6) {
    rect(11, minY + 1, 2, 1, INK);
    px(11, minY + 1, altLed);
  }
  if (hasCheekRivets) {
    px(minX + 1, 13, chassis.shade);
    px(maxX - 1, 13, chassis.shade);
  }

  // --- 5. OPTICAL SENSORS / EYES ---
  if (eyeStyle === 'cyclops_visor') {
    rect(8, 9, 8, 3, INK);
    rect(9, 10, 6, 1, led);
    px(10, 10, '#ffffff'); // Specular glint
  } else if (eyeStyle === 'dual_optics') {
    rect(8, 9, 3, 3, INK);
    rect(13, 9, 3, 3, INK);
    rect(9, 10, 1, 1, led);
    rect(14, 10, 1, 1, led);
  } else if (eyeStyle === 'tri_lens') {
    rect(8, 9, 2, 2, INK);
    rect(11, 8, 2, 2, INK);
    rect(14, 9, 2, 2, INK);
    px(8, 9, led);
    px(11, 8, altLed);
    px(14, 9, led);
  } else if (eyeStyle === 'matrix_scan') {
    rect(8, 9, 8, 2, INK);
    for (let x = 9; x <= 14; x += 2) px(x, 10, led);
    for (let x = 10; x <= 15; x += 2) px(x, 9, altLed);
  } else if (eyeStyle === 'crt_screen') {
    rect(8, 8, 8, 5, INK);
    rect(9, 9, 6, 3, '#0b132b');
    px(10, 10, led);
    px(13, 10, led);
  } else if (eyeStyle === 'angry_slit') {
    rect(8, 9, 3, 2, INK);
    rect(13, 9, 3, 2, INK);
    px(9, 10, led);
    px(10, 10, led);
    px(13, 10, led);
    px(14, 10, led);
  } else if (eyeStyle === 'binary_dots') {
    rect(8, 9, 8, 3, INK);
    px(9, 9, led);
    px(11, 11, led);
    px(13, 9, led);
    px(14, 11, led);
  }

  // --- 6. VOCALIZER / MOUTH MODULE ---
  if (eyeStyle !== 'crt_screen') {
    if (mouthStyle === 'speaker_grill') {
      rect(9, 14, 6, 2, INK);
      px(10, 14, led);
      px(12, 14, led);
      px(14, 14, led);
    } else if (mouthStyle === 'waveform') {
      rect(9, 14, 6, 2, INK);
      px(10, 15, led);
      px(11, 14, led);
      px(12, 15, led);
      px(13, 14, led);
    } else if (mouthStyle === 'vent_slots') {
      rect(9, 14, 6, 1, INK);
      rect(10, 15, 4, 1, chassis.shade);
    } else if (mouthStyle === 'status_bar') {
      rect(9, 14, 6, 1, INK);
      rect(10, 14, 3, 1, led);
      px(14, 14, altLed);
    } else if (mouthStyle === 'jaw_clamp') {
      rect(8, 14, 8, 2, chassis.shade);
      rect(10, 14, 4, 1, INK);
    }
  }

  // --- 7. NECK & TORSO VARIATIONS ---
  rect(10, maxY + 2, 4, 2, '#2d3748');
  rect(9, maxY + 2, 1, 2, INK);
  rect(14, maxY + 2, 1, 2, INK);

  const torsoY = maxY + 4;
  if (torsoY < SIZE) {
    rect(6, torsoY, 12, SIZE - torsoY, chassis.shade);
    rect(6, torsoY - 1, 12, 1, INK);
    rect(5, torsoY, 1, SIZE - torsoY, INK);
    rect(18, torsoY, 1, SIZE - torsoY, INK);

    if (bodyStyle === 'heavy_pauldrons') {
      rect(4, torsoY - 1, 3, 4, accentChassis.base);
      rect(17, torsoY - 1, 3, 4, accentChassis.base);
      rect(4, torsoY - 2, 3, 1, INK);
      rect(17, torsoY - 2, 3, 1, INK);
    } else if (bodyStyle === 'collar_core') {
      rect(10, torsoY, 4, 3, INK);
      rect(11, torsoY + 1, 2, 1, led);
    } else if (bodyStyle === 'asym_arm') {
      rect(4, torsoY, 3, 4, accentChassis.base);
      px(5, torsoY + 1, led);
    } else {
      px(9, torsoY + 1, led);
      px(14, torsoY + 1, altLed);
    }
  }

  return grid;
}

/** The SVG string: one full-size bg rect + row-run rects (crispEdges). */
export function agentAvatarSvg(slug: string): string {
  const grid = buildAgentGrid(slug);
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
