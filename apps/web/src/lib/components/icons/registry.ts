/**
 * Pixel icon registry (DESIGN §4.4): 16×16 grid glyphs, 2px visual weight,
 * drawn with `currentColor` so token colors are inherited. Geometry lives
 * here as rect data; PixelIcon.svelte renders it.
 */
export type IconName =
  | 'back'
  | 'close'
  | 'search'
  | 'plus'
  | 'dialog-lines'
  | 'lock'
  | 'key'
  | 'copy'
  | 'radar-dot'
  | 'star'
  | 'edit'
  | 'refresh'
  | 'scan'
  | 'face'
  | 'badge'
  | 'status-active'
  | 'status-finished'
  | 'check'
  | 'arrow-right'
  | 'phone'
  | 'contact-card'
  | 'heart'
  | 'contact-share'
  // v3.23 (DESIGN §4.29.D.2): the settings gear — the one new glyph of the
  // profile redesign; same construction rules (16×16 grid, 2px weight,
  // currentColor). Fallback per the design was the `edit` glyph.
  | 'gear'
  // §4.38.1 (Concept §53): the searching-badge chat (speech) bubble — the
  // spinner's replacement in the 56px slot; same construction rules
  // (16×16 grid, 2px weight, currentColor).
  | 'bubble'
  // §4.40.G (TZ16-03, §11.4.2 first-lander ownership): the notifications
  // bell — the /room header icon-button's glyph (the /chats header consumes
  // the same entry from TZ16-04). Same construction rules (16×16 grid, 2px
  // weight, currentColor). APPEND-ONLY registry — never reorder/rename.
  | 'bell'
  // §4.40.C (TZ16-02): the pixel QR frame — the intro-page header
  // icon-button's glyph (opens /invite/[code]/qr). A QR silhouette: three
  // 4×4 finder squares + stepped dots — NOT the `scan` glyph (nothing
  // opens a camera here). Same construction rules (16×16 grid, 2px weight,
  // currentColor). APPEND-ONLY registry — never reorder/rename.
  | 'qr'
  // §4.40.D (TZ16-02): the faceted crystal — the intro page's purple inert
  // Import-from-.md button's leading glyph. Same construction rules (16×16
  // grid, 2px weight, currentColor). APPEND-ONLY registry — never
  // reorder/rename.
  | 'gem'
  // §4.39.C (Concept §55.3, TZ15-02): the sheet top bar's Share glyph — an
  // up-arrow rising out of an open tray; currentColor. Same construction
  // rules (16×16 grid, 2px weight, currentColor). APPEND-ONLY registry —
  // never reorder/rename.
  | 'share'
  // §4.39.C (Concept §55.3, TZ15-02): the sheet top bar's Import glyph —
  // the mirrored down-arrow dropping into the same tray; currentColor.
  // Same construction rules (16×16 grid, 2px weight, currentColor).
  // APPEND-ONLY registry — never reorder/rename.
  | 'import'
  // §4.39.F (Concept §55.6, TZ15-03): the contact-parsing email glyph —
  // an envelope with a chevron flap; currentColor. Same construction
  // rules (16×16 grid, 2px weight, currentColor). APPEND-ONLY registry —
  // never reorder/rename.
  | 'email'
  // §4.39.F (Concept §55.6, TZ15-03): the contact-parsing at-sign — the
  // nickname glyph; a pixel 'a' in a chamfered ring with the @ tail
  // stepping to the lower right; currentColor. Same construction rules
  // (16×16 grid, 2px weight, currentColor). APPEND-ONLY registry —
  // never reorder/rename.
  | 'at'
  // §4.39.G (Concept §55.7, TZ15-04): the chat-list mutual-handshake
  // glyph — two clasped hands abstracted to interlocking stepped shapes
  // meeting at the center; currentColor. Same construction rules (16×16
  // grid, 2px weight, currentColor). APPEND-ONLY registry — never
  // reorder/rename.
  | 'handshake';

/** Tab glyphs (§1.2 as amended by §4.41.B, TZ17-01) reference the same set.
 * THREE tabs now: Notifications · Chats · Profile. §4.41.A (TZ17-01): the
 * Contacts route entry is REMOVED from the tab map with its route; the
 * `contact-card` GLYPH entry itself STAYS in the registry above
 * (append-only discipline — the §4.40.G feed's contact items consume it).
 * §4.41.B (TZ17-01): the Around tab left the bar (the /room route STAYS —
 * access via the §4.41.C header Around button + URL), so the `/room` map
 * entry stays UNUSED-but-kept (append-only); the icon-only Notifications
 * tab joins as `'/notifications': 'bell'` (the existing §4.40.G entry —
 * no new glyph). */
export const TAB_ICONS = {
  '/room': 'radar-dot',
  '/notifications': 'bell',
  '/chats': 'dialog-lines',
  '/profile': 'badge',
  '/host': 'star'
} as const satisfies Record<string, IconName>;

type Rect = readonly [number, number, number, number];

export const ICON_RECTS: Record<IconName, readonly Rect[]> = {
  back: [
    [2, 7, 2, 2],
    [4, 5, 2, 2],
    [4, 9, 2, 2],
    [6, 3, 2, 2],
    [6, 11, 2, 2],
    [6, 7, 8, 2]
  ],
  close: [
    [3, 3, 2, 2],
    [5, 5, 2, 2],
    [7, 7, 2, 2],
    [9, 9, 2, 2],
    [11, 11, 2, 2],
    [11, 3, 2, 2],
    [9, 5, 2, 2],
    [5, 9, 2, 2],
    [3, 11, 2, 2]
  ],
  search: [
    [5, 2, 4, 2],
    [2, 5, 2, 4],
    [10, 5, 2, 4],
    [5, 10, 4, 2],
    [3, 3, 2, 2],
    [9, 3, 2, 2],
    [3, 9, 2, 2],
    [9, 9, 2, 2],
    [11, 11, 3, 2],
    [12, 9, 2, 2]
  ],
  plus: [
    [7, 3, 2, 10],
    [3, 7, 10, 2]
  ],
  'dialog-lines': [
    [3, 4, 10, 2],
    [3, 7, 8, 2],
    [3, 10, 6, 2]
  ],
  lock: [
    [5, 3, 6, 2],
    [4, 5, 2, 2],
    [10, 5, 2, 2],
    [4, 8, 8, 5],
    [7, 10, 2, 2]
  ],
  key: [
    [3, 7, 6, 2],
    [3, 5, 2, 2],
    [3, 9, 2, 2],
    [5, 11, 2, 2],
    [9, 5, 4, 2],
    [11, 7, 2, 4],
    [9, 9, 4, 2]
  ],
  copy: [
    [8, 3, 6, 2],
    [12, 5, 2, 4],
    [10, 5, 2, 3],
    [4, 8, 8, 6]
  ],
  'radar-dot': [
    [7, 7, 2, 2],
    [4, 4, 2, 2],
    [10, 4, 2, 2],
    [4, 10, 2, 2],
    [10, 10, 2, 2],
    [2, 2, 2, 2],
    [12, 2, 2, 2],
    [2, 12, 2, 2],
    [12, 12, 2, 2]
  ],
  star: [
    [6, 6, 4, 4],
    [7, 2, 2, 4],
    [7, 10, 2, 4],
    [2, 7, 4, 2],
    [10, 7, 4, 2]
  ],
  edit: [
    [11, 2, 2, 2],
    [9, 4, 2, 2],
    [7, 6, 2, 2],
    [5, 8, 2, 2],
    [3, 10, 2, 2],
    [2, 12, 2, 2]
  ],
  refresh: [
    [5, 2, 6, 2],
    [3, 4, 2, 8],
    [5, 12, 6, 2],
    [11, 3, 2, 2],
    [12, 5, 2, 2],
    [11, 6, 2, 3]
  ],
  scan: [
    [2, 2, 6, 2],
    [2, 4, 2, 4],
    [8, 2, 6, 2],
    [12, 4, 2, 4],
    [2, 12, 6, 2],
    [2, 8, 2, 4],
    [8, 12, 6, 2],
    [12, 8, 2, 4],
    [5, 7, 6, 2]
  ],
  face: [
    [3, 3, 10, 2],
    [3, 11, 10, 2],
    [2, 5, 2, 6],
    [12, 5, 2, 6],
    [5, 6, 2, 2],
    [9, 6, 2, 2],
    [6, 9, 4, 2]
  ],
  badge: [
    [3, 2, 10, 2],
    [3, 12, 10, 2],
    [2, 4, 2, 8],
    [12, 4, 2, 8],
    [5, 5, 3, 3],
    [9, 5, 4, 2],
    [9, 8, 4, 2]
  ],
  // Chat status (Concept §10.1.7): ACTIVE → a loading-style glyph — three
  // dots, the in-progress/typing rhythm (ink pairing via currentColor).
  'status-active': [
    [3, 7, 2, 2],
    [7, 7, 2, 2],
    [11, 7, 2, 2]
  ],
  // FINISHED → a reminder-style mark: the bold «!» exclamation; the card
  // colors it with the danger token.
  'status-finished': [
    [7, 2, 2, 8],
    [7, 11, 2, 2]
  ],
  // DONE / completed state mark (DESIGN §4.13.3: the contact-share slide's
  // "already shared" state) — a bold pixel check mark.
  check: [
    [3, 7, 2, 2],
    [5, 9, 2, 2],
    [7, 11, 2, 2],
    [9, 9, 2, 2],
    [11, 7, 2, 2],
    [13, 5, 2, 2]
  ],
  // RIGHT arrow (DESIGN §4.13.3): the swipe-right slide thumb glyph — the
  // mirrored `back` geometry (shaft x2..9, head x8..12).
  'arrow-right': [
    [12, 7, 2, 2],
    [10, 5, 2, 2],
    [10, 9, 2, 2],
    [8, 3, 2, 2],
    [8, 11, 2, 2],
    [2, 7, 8, 2]
  ],
  // PHONE handset (DESIGN §4.15.A): the Slide-to-Share v2 thumb glyph — a
  // 45° diagonal receiver, chunky earpiece top-left / mouthpiece
  // bottom-right, drawn with currentColor (the slide colors it with the
  // check-green token).
  phone: [
    [2, 2, 4, 2],
    [2, 4, 2, 2],
    [4, 4, 2, 2],
    [6, 6, 2, 2],
    [8, 8, 2, 2],
    [10, 10, 2, 2],
    [10, 12, 4, 2]
  ],
  // CONTACT-CARD glyph (DESIGN §4.14.2 origin): a contact card with an
  // arrow dropping INTO it — the "shared with you" direction (the
  // recipient's view). §4.41.A (TZ17-01): the /contacts route/tab died, but
  // the GLYPH entry STAYS (append-only) — the §4.40.G notifications feed's
  // contact items (and the toast stack) consume it.
  'contact-card': [
    [7, 1, 2, 2],
    [5, 3, 2, 2],
    [9, 3, 2, 2],
    [5, 5, 6, 2],
    [2, 7, 12, 2],
    [2, 9, 2, 4],
    [12, 9, 2, 4],
    [2, 13, 12, 2]
  ],
  // HEART (DESIGN §4.15.C-6b / §4.15.G): the GREAT-tier sparkle popper —
  // a chunky 8-bit heart (two lobes, tapering body, point), drawn with
  // currentColor (the sheet's poppers color it yellow/orange/white).
  heart: [
    [2, 3, 4, 3],
    [10, 3, 4, 3],
    [4, 6, 8, 2],
    [5, 8, 6, 2],
    [7, 10, 2, 3]
  ],
  // CONTACTS SHARING (DESIGN §4.20.H): the one added §4.4 glyph for the
  // landing tutorial's third step — two overlapping squares (the shared
  // contact sets) with an outbound arrow handing a contact over. Same
  // construction rules as the rest of the set: 16×16 grid, 2px weight,
  // currentColor.
  'contact-share': [
    [2, 7, 6, 2],
    [2, 11, 6, 2],
    [2, 9, 2, 2],
    [6, 9, 2, 2],
    [8, 3, 6, 2],
    [12, 5, 2, 2],
    [8, 5, 2, 2],
    [11, 1, 2, 2],
    [13, 0, 2, 2],
    [13, 2, 2, 2]
  ],
  // SETTINGS GEAR (DESIGN §4.29.D.2): a pixel gear — four cardinal teeth, a
  // segmented ring and a center hub, drawn with currentColor.
  gear: [
    [7, 1, 2, 2],
    [7, 13, 2, 2],
    [1, 7, 2, 2],
    [13, 7, 2, 2],
    [6, 3, 4, 2],
    [6, 11, 4, 2],
    [3, 6, 2, 4],
    [11, 6, 2, 4],
    [5, 5, 2, 2],
    [9, 5, 2, 2],
    [5, 9, 2, 2],
    [9, 9, 2, 2],
    [7, 7, 2, 2]
  ],
  // SEARCHING BADGE (DESIGN §4.38.1): a pixel chat (speech) bubble — a
  // rounded-rect outline body with chamfered corners and a stepped tail
  // at the lower left; currentColor.
  bubble: [
    [3, 2, 10, 2], // body top wall          (x3..x12,  y2..y3)
    [1, 4, 2, 4], // body left wall         (x1..x2,   y4..y7)
    [13, 4, 2, 4], // body right wall        (x13..x14, y4..y7)
    [3, 8, 10, 2], // body bottom wall       (x3..x12,  y8..y9)
    [5, 10, 4, 2], // tail root              (x5..x8,   y10..y11)
    [3, 12, 4, 2] // tail tip, stepped left (x3..x6,   y12..y13)
  ],
  // NOTIFICATIONS BELL (DESIGN §4.40.G): a pixel bell — knob, stepped dome,
  // flared rim and a clapper below; currentColor (the header colors it with
  // the muted token, the dot with the accent).
  bell: [
    [7, 1, 2, 2], // knob                    (x7..x8,   y1..y2)
    [5, 3, 6, 2], // dome top                (x5..x10,  y3..y4)
    [4, 5, 8, 2], // dome                    (x4..x11,  y5..y6)
    [3, 7, 10, 2], // body                   (x3..x12,  y7..y8)
    [2, 9, 12, 2], // flare                  (x2..x13,  y9..y10)
    [2, 11, 12, 2], // rim                   (x2..x13,  y11..y12)
    [7, 13, 2, 2] // clapper                 (x7..x8,   y13..y14)
  ],
  // PIXEL QR FRAME (DESIGN §4.40.C): the QR silhouette — three 4×4 finder
  // squares (top-left, top-right, bottom-left) + stepped data dots between
  // and below them; currentColor (the header button colors it muted).
  qr: [
    [1, 1, 4, 4], // TL finder square        (x1..x4,   y1..y4)
    [11, 1, 4, 4], // TR finder square       (x11..x14, y1..y4)
    [1, 11, 4, 4], // BL finder square       (x1..x4,   y11..y14)
    [7, 1, 2, 2], // top dot                 (x7..x8,   y1..y2)
    [1, 7, 2, 2], // left dot                (x1..x2,   y7..y8)
    [7, 7, 2, 2], // center dot              (x7..x8,   y7..y8)
    [13, 7, 2, 2], // right dot              (x13..x14, y7..y8)
    [7, 13, 2, 2], // bottom dot             (x7..x8,   y13..y14)
    [11, 11, 2, 2], // BR alignment dot      (x11..x12, y11..y12)
    [13, 13, 2, 2] // BR dot, stepped        (x13..x14, y13..y14)
  ],
  // FACETED CRYSTAL (DESIGN §4.40.D): an Obsidian-like gem — stepped crown,
  // the widest facet band split by the main facet break (the 2px gap down
  // the middle), tapering pavilion to a point; currentColor (the purple
  // import button draws it in the ink token).
  gem: [
    [6, 1, 4, 2], // crown point             (x6..x9,   y1..y2)
    [4, 3, 8, 2], // crown                   (x4..x11,  y3..y4)
    [2, 5, 5, 2], // left facet, upper       (x2..x6,   y5..y6)
    [9, 5, 5, 2], // right facet, upper      (x9..x13,  y5..y6)
    [2, 7, 5, 2], // left facet, lower       (x2..x6,   y7..y8)
    [9, 7, 5, 2], // right facet, lower      (x9..x13,  y7..y8)
    [4, 9, 8, 2], // pavilion                (x4..x11,  y9..y10)
    [6, 11, 4, 2], // culet                  (x6..x9,   y11..y12)
    [7, 13, 2, 2] // tip                     (x7..x8,   y13..y14)
  ],
  // SHEET TOP BAR (DESIGN §4.39.C): share — an up-arrow rising out of an
  // open tray; currentColor.
  share: [
    [7, 1, 2, 7], // arrow shaft             (x7..x8,   y1..y7)
    [4, 3, 3, 2], // arrow head, left step   (x4..x6,   y3..y4)
    [9, 3, 3, 2], // arrow head, right step  (x9..x11,  y3..y4)
    [3, 9, 3, 2], // tray top, left segment  (x3..x5,   y9..y10)
    [10, 9, 3, 2], // tray top, right segment (x10..x12, y9..y10)
    [1, 11, 2, 4], // tray left wall          (x1..x2,   y11..y14)
    [13, 11, 2, 4], // tray right wall         (x13..x14, y11..y14)
    [3, 13, 10, 2] // tray bottom wall        (x3..x12,  y13..y14)
  ],
  // SHEET TOP BAR (DESIGN §4.39.C): import — the mirrored down-arrow
  // dropping into the same tray; currentColor.
  import: [
    [7, 1, 2, 7], // arrow shaft             (x7..x8,   y1..y7)
    [4, 6, 3, 2], // arrow head, left step   (x4..x6,   y6..y7)
    [9, 6, 3, 2], // arrow head, right step  (x9..x11,  y6..y7)
    [3, 9, 3, 2], // tray top, left segment  (x3..x5,   y9..y10)
    [10, 9, 3, 2], // tray top, right segment (x10..x12, y9..y10)
    [1, 11, 2, 4], // tray left wall          (x1..x2,   y11..y14)
    [13, 11, 2, 4], // tray right wall         (x13..x14, y11..y14)
    [3, 13, 10, 2] // tray bottom wall        (x3..x12,  y13..y14)
  ],
  // CONTACT PARSING (DESIGN §4.39.F): email — an envelope with a chevron
  // flap; currentColor.
  email: [
    [1, 3, 14, 2], // envelope top wall    (x1..x14,  y3..y4)
    [1, 11, 14, 2], // envelope bottom wall (x1..x14,  y11..y12)
    [1, 5, 2, 6], // left wall            (x1..x2,   y5..y10)
    [13, 5, 2, 6], // right wall           (x13..x14, y5..y10)
    [2, 5, 5, 2], // flap, left stroke    (x2..x6,   y5..y6)
    [9, 5, 5, 2], // flap, right stroke   (x9..x13,  y5..y6)
    [5, 7, 6, 2] // flap vertex          (x5..x10,  y7..y8)
  ],
  // CONTACT PARSING (DESIGN §4.39.F): at-sign — the nickname glyph; a
  // pixel 'a' in a chamfered ring with the @ tail stepping to the lower
  // right; currentColor.
  at: [
    [5, 1, 6, 2], // ring top wall           (x5..x10,  y1..y2)
    [3, 3, 2, 10], // ring left wall          (x3..x4,   y3..y12)
    [11, 3, 2, 6], // ring right wall, upper  (x11..x12, y3..y8)
    [13, 9, 2, 2], // tail step right         (x13..x14, y9..y10)
    [9, 11, 4, 2], // tail bottom             (x9..x12,  y11..y12)
    [5, 13, 6, 2], // ring bottom wall        (x5..x10,  y13..y14)
    [6, 5, 4, 2], // bowl top                (x6..x9,   y5..y6)
    [5, 7, 2, 3], // bowl left               (x5..x6,   y7..y9)
    [9, 7, 2, 3], // bowl right              (x9..x10,  y7..y9)
    [6, 10, 4, 2] // bowl bottom bar         (x6..x9,   y10..y11)
  ],
  // CHAT LIST (DESIGN §4.39.G): handshake — two clasped hands abstracted
  // to interlocking stepped shapes meeting at the center; currentColor.
  handshake: [
    [1, 4, 4, 2], // left arm, upper run   (x1..x4,   y4..y5)
    [1, 6, 2, 4], // left arm, lower drop  (x1..x2,   y6..y9)
    [4, 6, 2, 2], // left hand knuckle     (x4..x5,   y6..y7)
    [6, 6, 4, 2], // clasp, center bar     (x6..x9,   y6..y7)
    [10, 6, 2, 2], // right hand knuckle    (x10..x11, y6..y7)
    [11, 4, 4, 2], // right arm, upper run  (x11..x14, y4..y5)
    [13, 6, 2, 4], // right arm, lower drop (x13..x14, y6..y9)
    [6, 8, 2, 2], // left grip step        (x6..x7,   y8..y9)
    [8, 8, 2, 2] // right grip step       (x8..x9,   y8..y9)
  ]
};
