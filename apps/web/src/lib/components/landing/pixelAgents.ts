/**
 * The editorial landing's 8-bit agent roster (route `/`, owner brief
 * 2026-12-15): hand-drawn monochrome sprite grids in the strict landing
 * palette — #262423 ink outlines, #8C8782 warm-slate mid-tones,
 * #D6D2CC alabaster highlights — classic 80s computer-era robot
 * silhouettes (CRT heads, floppy slots, antennas, treads, tape reels).
 *
 * Grid characters:
 *   `.` transparent (the alabaster canvas shows through)
 *   `k` ink    #262423 — outlines, dark screens, details
 *   `m` mid    #8C8782 — shading, treads, backpacks
 *   `h` highlight #D6D2CC — body fill, bezels, screen glints
 *   `e` eye   — an ink pixel PLUS a highlight overlay that BLINKS
 *               (2-frame idle animation, staggered per instance)
 *   `a` antenna tip — a mid-tone pixel that PULSES (signal tick)
 *
 * Every sprite is drawn FACING RIGHT (eyes/details offset toward the
 * right edge); left-facing instances are mirrored at render time.
 * Rows must be equal length per sprite — `assertGrids` enforces it in
 * dev/tests, the renderer tolerates ragged rows by padding.
 */

export interface AgentSprite {
  /** stable id, also the <symbol>-free rect-group key */
  id: string;
  /** tooltip role label (desktop hover, decorative) */
  role: string;
  /** the pixel grid, top row first, bottom row = ground */
  grid: string[];
}

export const PAL = {
  ink: '#262423',
  mid: '#8C8782',
  hi: '#D6D2CC'
} as const;

/* ------------------------------------------------------------------ */
/* The roster                                                          */
/* ------------------------------------------------------------------ */

/** A sprite id — the exact roster keys (typed lookups, no undefined). */
export type SpriteId =
  | 'crt'
  | 'attache'
  | 'orb'
  | 'terminal'
  | 'pup'
  | 'notes'
  | 'stocky'
  | 'wheel'
  | 'mainframe'
  | 'dish'
  | 'prof'
  | 'drone';

export const SPRITES = {
  /* The classic CRT-monitor bot — heart eyes, antenna, floppy slot. */
  crt: {
    id: 'crt',
    role: 'greeter',
    grid: [
      '......aa........',
      '......kk........',
      '................',
      '...kkkkkkkkkk...',
      '..khhhhhhhhhhk..',
      '..khkkkkkkkkhk..',
      '..khkkeekkekhk..',
      '..khkkeekkekhk..',
      '..khkkkkkkkkhk..',
      '..khhhhhhhhhhk..',
      '..kkkkkkkkkkkk..',
      '.......kk.......',
      '...kkkkkkkkkk...',
      '...khhhhhhhhk...',
      '...khhkkkkhhk...',
      '...khhkkkkhhk...',
      '...kmmmmmmmmk...',
      '...kkkkkkkkkk...',
      '....kk....kk....',
      '....kk....kk....',
      '....kk....kk....',
      '...kkk....kkk...'
    ]
  },

  /* The small attache bot — boxy head, backpack, floppy slot. */
  attache: {
    id: 'attache',
    role: 'deal scout',
    grid: [
      '.....aa.......',
      '.....kk.......',
      '..............',
      '..kkkkkkkkkk..',
      '..khhhhhhhhk..',
      '..khkkkkkkhk..',
      '..khkekkekhk..',
      '..khkkkkkkhk..',
      '..khhhhhhhhk..',
      '..kkkkkkkkkk..',
      '......kk......',
      '..kkkkkkkkkk..',
      'mmkhhhhhhhhk..',
      'mmkhhkkkkhhk..',
      'mmkmmmmmmmmk..',
      '.mkkkkkkkkkk..',
      '...kk...kk....',
      '...kk...kk....',
      '..kkk...kkk...'
    ]
  },

  /* The helmet scout — rounded visor, side pack, one lit eye pair. */
  orb: {
    id: 'orb',
    role: 'scout',
    grid: [
      '..............',
      '....kkkkkk....',
      '...khhhhhhk...',
      '..khhhhhhhhk..',
      '..khkkkkkkhk..',
      '..khkeeeekhk..',
      '..khkkkkkkhk..',
      '...khhhhhhk...',
      '....kkkkkk....',
      '...kkkkkkkk...',
      'mmkhhhhhhhhk..',
      'mmkhhhhhhhhk..',
      'mmkmmmmmmmmk..',
      '.mkkkkkkkkkk..',
      '...kk....kk...',
      '...kk....kk...',
      '..kkk....kkk..'
    ]
  },

  /* The tall terminal — big CRT with a `>>` prompt, floppy slot. */
  terminal: {
    id: 'terminal',
    role: 'terminal',
    grid: [
      '........aa........',
      '........kk........',
      '........kk........',
      '........kk........',
      '...kkkkkkkkkkkk...',
      '..khhhhhhhhhhhhk..',
      '..khkkkkkkkkkkhk..',
      '..khkkkkkkkkkkhk..',
      '..khkkkkkkkkkkhk..',
      '..khkkkkkkkkkkhk..',
      '..khkhkkkkhkkkhk..',
      '..khkkhkkkkhkkhk..',
      '..khkkkhkkkkhkhk..',
      '..khkkhkkkkhkkhk..',
      '..khkhkkkkhkkkhk..',
      '..khkkkkkkkkkkhk..',
      '..khhhhhhhhhhhhk..',
      '..kkkkkkkkkkkkkk..',
      '........kk........',
      '....kkkkkkkkkk....',
      '....khhhhhhhhk....',
      '....khhkkkkhhk....',
      '....khhkkkkhhk....',
      '....kmmmmmmmmk....',
      '....kkkkkkkkkk....',
      '......kk..kk......',
      '.....kkk..kkk.....'
    ]
  },

  /* The tiny companion node — dark visor, stub legs, signal tail. */
  pup: {
    id: 'pup',
    role: 'companion',
    grid: [
      '..........a.',
      '..........k.',
      '..kkkkkkkk..',
      '.khhhhhhhhk.',
      '.khkkkkeehk.',
      '.khhhhhhhhk.',
      '..kkkkkkkk..',
      '...kkkkkk...',
      '...kk..kk...',
      '..kkk..kkk..'
    ]
  },

  /* The registrar — lined-screen monitor on a compact body. */
  notes: {
    id: 'notes',
    role: 'registrar',
    grid: [
      '.....aa.......',
      '.....kk.......',
      '..............',
      '..kkkkkkkkkk..',
      '..khhhhhhhhk..',
      '..khkkkkkkhk..',
      '..khkhhhhhhk..',
      '..khkkkkkkhk..',
      '..khkkhhhhhk..',
      '..khkkkkkkhk..',
      '..khhhhhhhhk..',
      '..kkkkkkkkkk..',
      '......kk......',
      '..kkkkkkkkkk..',
      '..khhhhhhhhk..',
      '..khhkkkkhhk..',
      '..kmmmmmmmmk..',
      '..kkkkkkkkkk..',
      '....kk..kk....',
      '....kk..kk....',
      '...kkk..kkk...'
    ]
  },

  /* The stocky ops bot — wide gauge eyes, dial chest, heavy feet. */
  stocky: {
    id: 'stocky',
    role: 'network ops',
    grid: [
      '..aa............',
      '..kk............',
      '................',
      '.kkkkkkkkkkkkkk.',
      '.khhhhhhhhhhhhk.',
      '.khkkkkkkkkkkhk.',
      '.khkkeekkeekkhk.',
      '.khkkeekkeekkhk.',
      '.khkmmkkkkmmkhk.',
      '.khkkkkkkkkkkhk.',
      '.khhhhhhhhhhhhk.',
      '.kkkkkkkkkkkkkk.',
      '....kk....kk....',
      '.kkkkkkkkkkkkkk.',
      '.khhhhhhhhhhhhk.',
      '.khhmmkkkkmmhhk.',
      '.khhmmkkkkmmhhk.',
      '.kmmmmmmmmmmmmk.',
      '.kkkkkkkkkkkkkk.',
      '...kkk....kkk...',
      '..kkkk....kkkk..'
    ]
  },

  /* The courier — boxy computer riding alternating tank treads. */
  wheel: {
    id: 'wheel',
    role: 'courier',
    grid: [
      '......aa........',
      '......kk........',
      '................',
      '..kkkkkkkkkk....',
      '..khhhhhhhhk....',
      '..khkkkkkkhk....',
      '..khkeekkekhk...',
      '..khkkkkkkhk....',
      '..khhhhhhhhk....',
      '..kkkkkkkkkk....',
      '.kkkkkkkkkkkkk..',
      '.kmmmmmmmmmmmk..',
      '.kmkmkmkmkmkmk..',
      '.kmkmkmkmkmkmk..',
      '.kkkkkkkkkkkkk..'
    ]
  },

  /* The archivist — tall mainframe tower with tape reels and slot. */
  mainframe: {
    id: 'mainframe',
    role: 'archivist',
    grid: [
      '......aa......',
      '......kk......',
      '..............',
      '.kkkkkkkkkkkk.',
      '.khhhhhhhhhhk.',
      '.kkkkkkkkkkkk.',
      '.khhhhhhhhhhk.',
      '.k.kk.h.kk.hk.',
      '.kkhhkhkhhkhk.',
      '.kkhhkhkhhkhk.',
      '.k.kk.h.kk.hk.',
      '.khhhhhhhhhhk.',
      '.khhhhkkhhhhk.',
      '.khhhhkkhhhhk.',
      '.khhhhhhhhhhk.',
      '.kmmmmmmmmmmk.',
      '.kkkkkkkkkkkk.',
      '.kk........kk.'
    ]
  },

  /* The listener — small unit carrying a parabolic dish. */
  dish: {
    id: 'dish',
    role: 'listener',
    grid: [
      '....kkkk........',
      '....k..k........',
      '....kkkk........',
      '......k.........',
      '......k.........',
      '.....kkkkkkkk...',
      '.....khhhhhhk...',
      '.....khkkeehk...',
      '.....khkkkkhk...',
      '.....khhhhhhk...',
      '.....kkkkkkkk...',
      '.......kk..kk...',
      '.......kk..kk...',
      '......kkk..kkk..'
    ]
  },

  /* The liaison — hatted bot with a mustache screen and a tie. */
  prof: {
    id: 'prof',
    role: 'liaison',
    grid: [
      '....kkkkkkkk....',
      '....khhhhhhk....',
      '..kkkkkkkkkkkk..',
      '..kmmmmmmmmmmk..',
      '...kkkkkkkkkk...',
      '...khhhhhhhhk...',
      '...khkkkkkkhk...',
      '...khkeekkehk...',
      '...khkmmmmkhk...',
      '...khkkkkkkhk...',
      '...khhhhhhhhk...',
      '...kkkkkkkkkk...',
      '.......kk.......',
      '...kkkkkkkkkk...',
      '...khhhkkhhhk...',
      '...khhhkkhhhk...',
      '...khhhkkhhhk...',
      '...khhhkkhhhk...',
      '...kmmmmmmmmk...',
      '...kkkkkkkkkk...',
      '....kk....kk....',
      '....kk....kk....',
      '...kkk....kkk...'
    ]
  },

  /* The spotter — tiny hovering drone with a rotor mast. */
  drone: {
    id: 'drone',
    role: 'spotter',
    grid: [
      '..kkkkkkkk..',
      '......kk....',
      '.kkkkkkkkkk.',
      '.khhhhhhhhk.',
      '.khkeeeekhk.',
      '.khkkkkkkhk.',
      '.khhhhhhhhk.',
      '.kkkkkkkkkk.',
      '...kk..kk...',
      '....k..k....'
    ]
  }
};

/* ------------------------------------------------------------------ */
/* Standalone sprites                                                  */
/* ------------------------------------------------------------------ */

/**
 * The CRT monitor head for the domain showcase (block 01): a big
 * boxy 80s monitor with a mid-tone bezel, dark screen, symmetric lit
 * eyes (blinking, per the `e` convention) and an 8-bit grin, side
 * ears, a neck and a base plate — rendered 96px wide on phones and
 * 128px on desktop, inside the square head box.
 */
export const CRT_HEAD: AgentSprite = {
  id: 'crt-head',
  role: '',
  grid: [
    '...............aa...............',
    '...............kk...............',
    '...............kk...............',
    '....kkkkkkkkkkkkkkkkkkkkkkkk....',
    '...kmmmmmmmmmmmmmmmmmmmmmmmmk...',
    '...kmkkkkkkkkkkkkkkkkkkkkkkmk...',
    '...kmkkeeeekkkkkkkkkeeeekkkmk...',
    '...kmkkeeeekkkkkkkkkeeeekkkmk...',
    '.kkkmkkeeeekkkkkkkkkeeeekkmkkk.',
    '...kmkkkkkkkkkkkkkkkkkkkkkkmk...',
    '...kmkkkkkkkkeeeekkkkkkkkkkmk...',
    '...kmkkkkkkkkeeeekkkkkkkkkkmk...',
    '...kmkkkkkkkkkkkkkkkkkkkkkkmk...',
    '...kmkkkkkkkkkkkkkkkkkkkkkkmk...',
    '...kmkkkkkkkkkkkkkkkkkkkkkkmk...',
    '...kmmmmmmmmmmmmmmmmmmmmmmmmk...',
    '....kkkkkkkkkkkkkkkkkkkkkkkk....',
    '..........kkkkkkkkkkkk..........',
    '.......kkkkkkkkkkkkkkkkkk.......',
    '.......kmmmmmmmmmmmmmmmmk.......',
    '.......kmmmmmmmmmmmmmmmmk.......',
    '.......kkkkkkkkkkkkkkkkkk.......'
  ]
};

/**
 * The contact portrait for the relay demo's answer card: a small
 * 8-bit bust (hair, rectangular glasses, shirt) — static, no blink.
 */
export const AVATAR: AgentSprite = {
  id: 'avatar',
  role: '',
  grid: [
    '..kkkkkkkkkk..',
    '.kkkkkkkkkkkk.',
    '.kkkkkkkkkkkk.',
    '.khhhhhhhhhhk.',
    '.khkkkkkkkkhk.',
    '.khkhhhhhhkhk.',
    '.khkhhhhhhkhk.',
    '.khkkkkkkkkhk.',
    '.khhhhhhhhhhk.',
    '.khhhmmmmhhhk.',
    '.khhhhhhhhhhk.',
    '..khhhhhhhhk..',
    '..kkkkkkkkkk..',
    '.kkhhhhhhhhkk.',
    '.kkhhhhhhhhkk.',
    '..kkkkkkkkkk..'
  ]
};

/**
 * The A2A orbital graph's central hub (block 03): the boxy smiley CRT
 * — antenna, side ears, dark screen with lit ^ ^ eyes and a wide
 * smile (blinking, per the `e` convention), small pedestal stand.
 */
export const SMILEY_CRT: AgentSprite = {
  id: 'smiley-crt',
  role: '',
  grid: [
    '...........aa...........',
    '...........kk...........',
    '..kkkkkkkkkkkkkkkkkkkk..',
    '..khhhhhhhhhhhhhhhhhhk..',
    '..khkkkkkkkkkkkkkkkkhk..',
    'kkkhkkkeekkkkkeeekkkhkkk',
    'kkkhkkkeekkkkkeeekkkhkkk',
    'kkkhkkkkkkkkkkkkkkkkhkkk',
    '..khkkkhhhhhhhhhhkkkhk..',
    '..khkkkkkhhhhhhkkkkkhk..',
    '..khkkkkkkkkkkkkkkkkhk..',
    '..khhhhhhhhhhhhhhhhhhk..',
    '..kkkkkkkkkkkkkkkkkkkk..',
    '..........kkkk..........',
    '......kkkkkkkkkkkk......',
    '......kmmmmmmmmmmk......',
    '......kkkkkkkkkkkk......'
  ]
};

/* The orbital graph's badge portraits — tiny head-only sprites that
 * sit inside the 30px/46px circular agent badges. */
export const BADGE_HEADS = {
  headScout: {
    id: 'head-scout',
    role: '',
    grid: [
      '......a......',
      '......k......',
      '...kkkkkkk...',
      '..khhhhhhhk..',
      '..khkkkkkhk..',
      '..khkekekhk..',
      '..khkkkkkhk..',
      '..khhhhhhhk..',
      '...kkkkkkk...'
    ]
  },
  headVisor: {
    id: 'head-visor',
    role: '',
    grid: [
      '...kkkkkkk...',
      '..khhhhhhhk..',
      '..khkkkkkhk..',
      '..kheeeekhk..',
      '..khkkkkkhk..',
      '..khhhhhhhk..',
      '...kkkkkkk...'
    ]
  },
  headSmile: {
    id: 'head-smile',
    role: '',
    grid: [
      '...kkkkkkk...',
      '..khhhhhhhk..',
      '..khkkkkkhk..',
      '..khkekekhk..',
      '..khkhhhhhk..',
      '..khkkkkkhk..',
      '..khhhhhhhk..',
      '...kkkkkkk...'
    ]
  },
  headReel: {
    id: 'head-reel',
    role: '',
    grid: [
      '...kkkkkkk...',
      '..khhhhhhhk..',
      '..khmmkmmhk..',
      '..khmmkmmhk..',
      '..khkkkkkhk..',
      '..khhhhhhhk..',
      '...kkkkkkk...'
    ]
  },
  headGrill: {
    id: 'head-grill',
    role: '',
    grid: [
      '......a......',
      '......k......',
      '...kkkkkkk...',
      '..khhhhhhhk..',
      '..khkkkkkhk..',
      '..khkekekhk..',
      '..khkmmmkhk..',
      '..khhhhhhhk..',
      '...kkkkkkk...'
    ]
  },
  headRound: {
    id: 'head-round',
    role: '',
    grid: [
      '.....kkk.....',
      '...khhhhhhk..',
      '..khhhhhhhk..',
      '..khkkeekhk..',
      '..khkkkkkhk..',
      '...khhhhhk...',
      '.....kkk.....'
    ]
  }
};

/* ------------------------------------------------------------------ */
/* Compositions                                                        */
/* ------------------------------------------------------------------ */

/** One rendered instance: sprite id, facing (+1 right / −1 left). */
export interface Placement {
  sprite: SpriteId;
  facing: 1 | -1;
}

/**
 * The desktop panorama: 28 agents in ONE packed line (owner patch
 * 2026-12-16 — no cluster gaps; the sprites' own transparent edge
 * columns are the only breathing room), most facing right, occasional
 * left-facing pairs. The queue is centered, so wide viewports crop it.
 */
export const DESKTOP_QUEUE: Placement[] = [
  { sprite: 'crt', facing: 1 },
  { sprite: 'pup', facing: 1 },
  { sprite: 'dish', facing: 1 },
  { sprite: 'mainframe', facing: 1 },
  { sprite: 'orb', facing: 1 },
  { sprite: 'attache', facing: 1 },
  { sprite: 'wheel', facing: -1 },
  { sprite: 'prof', facing: 1 },
  { sprite: 'wheel', facing: 1 },
  { sprite: 'terminal', facing: 1 },
  { sprite: 'pup', facing: 1 },
  { sprite: 'notes', facing: 1 },
  { sprite: 'dish', facing: -1 },
  { sprite: 'stocky', facing: 1 },
  { sprite: 'mainframe', facing: 1 },
  { sprite: 'prof', facing: 1 },
  { sprite: 'pup', facing: -1 },
  { sprite: 'wheel', facing: 1 },
  { sprite: 'orb', facing: 1 },
  { sprite: 'crt', facing: -1 },
  { sprite: 'attache', facing: 1 },
  { sprite: 'terminal', facing: 1 },
  { sprite: 'drone', facing: 1 },
  { sprite: 'notes', facing: 1 },
  { sprite: 'prof', facing: 1 },
  { sprite: 'stocky', facing: 1 },
  { sprite: 'dish', facing: 1 },
  { sprite: 'wheel', facing: 1 }
];

/**
 * The mobile line: 9 agents at a larger sprite scale, mostly facing
 * right with two turned left; the last one crops at the screen edge
 * (the row is centered, so narrow viewports trim it symmetrically).
 */
export const MOBILE_QUEUE: Placement[] = [
  { sprite: 'crt', facing: 1 },
  { sprite: 'attache', facing: 1 },
  { sprite: 'orb', facing: 1 },
  { sprite: 'terminal', facing: 1 },
  { sprite: 'pup', facing: 1 },
  { sprite: 'notes', facing: -1 },
  { sprite: 'stocky', facing: 1 },
  { sprite: 'prof', facing: 1 },
  { sprite: 'wheel', facing: 1 }
];

/* ------------------------------------------------------------------ */
/* Rendering support                                                   */
/* ------------------------------------------------------------------ */

/** One merged horizontal run of same-colored pixels. */
export interface SpriteRect {
  x: number;
  y: number;
  w: number;
  fill: string;
  /** eye overlay — blinks (2-frame idle) */
  blink?: boolean;
  /** antenna tip — pulses (signal tick) */
  tick?: boolean;
}

/**
 * Run-length-encodes a sprite grid into SVG <rect> data: horizontal
 * runs of one character merge into a single rect, so an instance is
 * ~40–90 rects instead of hundreds of pixels.
 */
export function spriteRects(sprite: AgentSprite): SpriteRect[] {
  const rects: SpriteRect[] = [];
  sprite.grid.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      let w = 1;
      while (x + w < row.length && row[x + w] === ch) w++;
      if (ch === 'e') {
        rects.push({ x, y, w, fill: PAL.ink });
        rects.push({ x, y, w, fill: PAL.hi, blink: true });
      } else if (ch === 'a') {
        rects.push({ x, y, w, fill: PAL.mid, tick: true });
      } else if (ch === 'k') {
        rects.push({ x, y, w, fill: PAL.ink });
      } else if (ch === 'm') {
        rects.push({ x, y, w, fill: PAL.mid });
      } else if (ch === 'h') {
        rects.push({ x, y, w, fill: PAL.hi });
      }
      x += w;
    }
  });
  return rects;
}

/** Sprite dimensions in grid cells (for the renderer's viewBox). */
export function spriteSize(sprite: AgentSprite): { cols: number; rows: number } {
  return {
    cols: Math.max(...sprite.grid.map((r) => r.length)),
    rows: sprite.grid.length
  };
}

/* ------------------------------------------------------------------ */
/* Grid validation (dev/tests)                                         */
/* ------------------------------------------------------------------ */
/** Throws when any sprite has ragged rows or unknown characters. */
export function assertGrids(): void {
  const ok = new Set(['.', 'k', 'm', 'h', 'e', 'a']);
  for (const sprite of Object.values(SPRITES)) {
    const width = sprite.grid[0]?.length ?? 0;
    sprite.grid.forEach((row, i) => {
      if (row.length !== width) {
        throw new Error(
          `sprite "${sprite.id}" row ${i}: length ${row.length} != ${width}`
        );
      }
      for (const ch of row) {
        if (!ok.has(ch)) {
          throw new Error(`sprite "${sprite.id}" row ${i}: unknown char "${ch}"`);
        }
      }
    });
  }
}
