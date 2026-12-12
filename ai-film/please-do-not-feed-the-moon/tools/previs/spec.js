// Shared measurements and conventions for the previs. Every module reads these; nobody hard-codes them.
//
// Coordinates (metres): +Y up. The waterline is y = 0. The BOAT'S LOCAL FRAME has its centre at the
// origin, the bow toward +X, the stern toward -X, the starboard (right-hand) side toward +Z, port -Z.
// The fisherman sits on the stern seat facing the bow (+X); his right hand is on the +Z side.
// Sources: design/REFERENCE_PLAN.md, prompts/refs/PROP_P01_boat.md, CHAR_C01a_fisherman_casting.md.

export const BOAT = {
  length: 4.2,          // stem (x = +2.1) to transom (x = -2.1)
  beam: 1.5,            // widest, at x = -0.2
  halfBeam(x) {         // half-width of the hull at the gunwale, at station x
    const u = (x + 2.1) / 4.2; // 0 at the transom, 1 at the stem
    if (u >= 1) return 0;
    const stern = 0.52, max = 0.75, um = 0.45;
    if (u < um) return stern + (max - stern) * Math.sin((u / um) * Math.PI / 2);
    const v = (u - um) / (1 - um);
    return max * Math.cos(v * Math.PI / 2) ** 0.85;
  },
  sheer(x) {            // gunwale height above the waterline at station x
    const u = (x + 2.1) / 4.2;
    return 0.36 + 0.10 * (1 - u) ** 2 + 0.20 * u ** 3;
  },
  keel(x) {             // keel depth (negative) at station x
    const u = (x + 2.1) / 4.2;
    return -0.24 + 0.10 * (2 * u - 1) ** 4;
  },
  planks: 6,            // clinker strakes a side
  floorY: -0.13,        // top of the floorboards
  seats: { stern: -1.55, middle: -0.05, bow: 1.15 },  // x of each thwart's centre
  seatTopY: 0.07,       // top of the thwarts
  seatDepth: 0.22, seatThick: 0.035,
  oarlocksX: -0.30,     // just behind the middle seat
  // the reinforced bow crossbeam: oak, 12 x 12 cm, 1.2 m overall, its top 8 cm under the gunwale, its ends standing
  // 15 cm out through both sides. The author (12 December): "make the crossbeam 1.2 m, just under the gunwale".
  // 1.2 m overall needs a hull about 90 cm wide there: about 80 cm behind the stem, just forward of the bow seat.
  beamX: 1.32, beamY: 0.33, beamSize: 0.12, beamProtrude: 0.15,
  // fixed dressing
  oar: { from: [-1.7, 0.11, 0.55], to: [1.35, 0.11, 0.50], length: 2.9 },   // along the starboard gunwale, blade forward, resting on the thwarts
  bucket: { pos: [-1.05, -0.13, -0.33], r: 0.14, h: 0.26 },                  // by his left boot
  baitTin: { pos: [-0.82, -0.13, -0.22], r: 0.055, h: 0.06 },
  tackleBox: { pos: [-0.05, -0.13, 0.0], size: [0.34, 0.15, 0.20] },       // under the middle seat
};

export const MAN = {
  height: 1.75,
  // pelvis centre when seated on the stern thwart (boat frame)
  seatedPelvis: [-1.55, 0.17, 0.0],
};

// Colours: the film's palette and the wardrobe of casting prompt v2 (hex, sRGB).
export const COL = {
  abyss: 0x071019, midnight: 0x253e50, silver: 0xc1cdd3, wood: 0x95785b, emerald: 0x18864d,
  hullWood: 0x4a4038,      // weathered timber, dark brown-grey
  hullWoodWet: 0x2e2822,
  gunwale: 0x8a7258,       // paler worn wood
  oak: 0x3a2e24, iron: 0x1d1d1f,
  galvanised: 0x7c8084, tackleBox: 0x34383c, baitTin: 0x8a8d90,
  overalls: 0x2e3033,      // faded dark charcoal bib-and-brace waterproofs
  braces: 0x3a3c40,
  fleece: 0x3b2c22,        // faded dark brown fleece
  gloves: 0x1e2638,        // dull dark navy rubber gloves
  boots: 0x3a2a1f, soles: 0xb59c76,
  belt: 0x4b3424, sheath: 0x4b3424, knifeHandle: 0x6a5238,
  skin: 0xc79a86, hair: 0x9d9c99, beard: 0xa3a19d,
  rodBlank: 0x3a2a20, cork: 0x8d6e4e, reel: 0x3a3d42,
  floatPaint: 0x18864d, floatBand: 0x0e0f10, line: 0xc8d0d4, bigLine: 0x3a3e42,
};
