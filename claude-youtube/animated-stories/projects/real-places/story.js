// Two worked examples of realistic places: a canal-side yard in the afternoon, and a workshop lit by its window and a fire. Copy the parts you need.
// node engine/tools/render.mjs real-places out/real "0,60" --s 0.5
import { THREE, group, rnd, lerp, ss, lamp, glow } from '/engine/web/engine.js';
import { load, scan, plain, solid, block, turned, rock, rockGeo, grass, tree, ivy, water, daylight, indoors, beam, motes, fire, tick } from '/engine/web/real.js';
import { actor, poseAt } from '/projects/rig-test/story.js'; // the test person on the new rig
await load('cobblestone_floor_04', 'medieval_blocks_03', 'plastered_wall', 'rough_wood', 'weathered_brown_planks', 'clay_roof_tiles_02', 'rock_face_03', 'rusty_metal_03', 'aerial_grass_rock', 'kloofendal_48d_partly_cloudy_puresky', 'old_wood_floor', 'dark_wood', 'red_brick', 'cayley_interior');

const scanStone = () => scan('medieval_blocks_03', { size: 1.5, grime: .3 });
export const sets = {
  yard(s) {
    const cobble = scan('cobblestone_floor_04', { size: 2.1, tint: '#d8d0c4', wet: .6, bump: 1.4 }), stone = scan('medieval_blocks_03', { size: 1.5, grime: .4, floor: -.42, bump: 1.4 }), plaster = scan('plastered_wall', { tint: '#f2dcb8', grime: 1.3, floor: .7, vary: .85, bump: 1.6 });
    const beam = scan('rough_wood', { tint: '#8a6a50', size: 1.1, grain: 'longv' }), plank = scan('weathered_brown_planks', { tint: '#d9b79a', grain: 'long' }), tile = scan('clay_roof_tiles_02', { tint: '#8f8074', vary: 1, size: 3.2, bump: 1.6 }), cliff = scan('rock_face_03', { tint: '#a8a49c', size: 1.8 }), iron = scan('rusty_metal_03', { tint: '#4a4440', rough: .7 }), turf = scan('aerial_grass_rock', { size: 6, tint: '#7f8f5c' });
    // ground, quay and canal
    solid(s, new THREE.PlaneGeometry(9, 6.6, 1, 1).rotateX(-Math.PI / 2), cobble, 0, 0, -1.3, { cast: false });
    for (let i = 0; i < 9; i++) block(s, .945, .2, .42, stone, -4 + i * .95, -.05, 2.12, { b: .035, r: [0, 0, (rnd(i) - .5) * .012] });
    block(s, 9, 1.75, .3, stone, 0, -.9, 2.08, { b: .02 });
    water(s, 16, 8, 0, -.4, 6.1);
    for (let i = 0; i < 13; i++) rock(s, .13 + .16 * rnd(i), cliff, -2.6 + i * .42 + rnd(i + 5) * .2, -.47, 2.42 + rnd(i + 9) * .22);
    solid(s, new THREE.PlaneGeometry(60, 40).rotateX(-Math.PI / 2), turf, 0, -.04, -24.5, { cast: false });
    // the house: stone foot, plaster, oak frame, tiled roof
    const H = group(s, 1.75, 0, -2.6), w = 4.6;
    block(H, w, .75, .3, stone, 0, .37, 0, { b: .03 }); block(H, w - .1, 2.6, .2, plaster, 0, 1.9, 0, { b: .01 }); block(H, .2, 3.2, 5, plaster, -w / 2 + .1, 1.6, -2.6, { b: .01 });
    for (const x of [-w / 2 + .1, -.98, .02, w / 2 - .1]) block(H, .17, 2.5, .13, beam, x, 1.95, .08, { b: .018 }); for (const y of [.8, 2.35, 3.16]) block(H, w, .16, .14, beam, 0, y, .085, { b: .018 });
    for (const [x, r] of [[-1.62, .62], [.55, -.62]]) block(H, .13, 1.0, .1, beam, x, 2.75, .07, { b: .015, r: [0, 0, r] });
    const D = group(H, -.48, 0, .14); for (let i = 0; i < 5; i++) block(D, .165, 2.02, .05, plank, -.34 + i * .17, 1.05, 0, { b: .008 }); for (const y of [.55, 1.6]) block(D, .8, .055, .012, iron, .02, y, .03, { b: .004 }); solid(D, new THREE.TorusGeometry(.055, .011, 8, 22), iron, .28, 1.08, .045); block(D, 1.1, .16, .5, stone, 0, .06, .2, { b: .03 });
    const W = group(H, 1.02, 1.62, .1); block(W, .84, .98, .02, plain('#1c2a33', { rough: .08, metal: .3 }), 0, 0, -.02); for (const x of [-.42, 0, .42]) block(W, .05, 1, .06, beam, x, 0, .02, { b: .008 }); for (const y of [-.5, -.05, .5]) block(W, .9, .05, .06, beam, 0, y, .02, { b: .008 }); block(W, 1.1, .07, .2, beam, 0, -.55, .06, { b: .012 });
    const roof = group(H, 0, 3.2, .45); roof.rotation.x = .72; block(roof, w + .5, .1, 3.4, tile, 0, .06, -1.7, { b: .02 }); block(roof, w + .5, .14, .06, beam, 0, -.05, .02, { b: .01 }); for (let i = 0; i < 9; i++) block(roof, .08, .1, .6, beam, -w / 2 + .1 + i * .56, -.06, -.3, { b: .01 });
    ivy(H, [-w / 2 - .05, 0, -.95, 3.1], .16, 1700);
    // the garden wall and what grows behind it
    for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) block(s, .5, .23, .36 + .05 * rnd(i + r * 9), stone, -4.6 + i * .5 + (r % 2) * .25, .12 + r * .225, -2.75 + (rnd(i * 3 + r) - .5) * .05, { b: .045, r: [0, (rnd(i + r * 7) - .5) * .06, 0] });
    tree(s, -2.7, 0, -5.4, 5.2, beam, { seed: 3 }); tree(s, -.6, 0, -9.5, 6.4, beam, { seed: 5 }); tree(s, -5.4, 0, -10, 7, beam, { seed: 8 }); tree(s, 2.8, 0, -13, 9, beam, { seed: 11 });
    for (let i = 0; i < 9; i++) solid(s, rockGeo(1, i, [9, 2.6 + 2 * rnd(i), 4]), turf, -20 + i * 5.2, -.6, -34 - 7 * rnd(i + 4));
    for (let i = 0; i < 9; i++) tree(s, -9.5 + i * 2.1 + rnd(i), 0, -17 - 6 * rnd(i + 2), 5 + 3 * rnd(i + 7), beam, { seed: 20 + i, limbs: 7, leaves: 130, size: .24 });
    // things people use
    const B = group(s, 1.55, 0, -1.55), staves = turned(B, [[0, 0], [.24, 0], [.285, .2], [.3, .42], [.285, .64], [.24, .84], [.22, .84], [.21, .78], [0, .78]], plank, 0, 0, 0); for (const [y, r] of [[.07, .262], [.22, .292], [.62, .292], [.77, .262]]) solid(B, new THREE.CylinderGeometry(r, r, .05, 40, 1, true), iron, 0, y, 0); water(B, .42, .42, 0, .79, 0, { chop: .3, mirror: 0 });
    const C = group(s, 1.2, 0, .1); C.rotation.y = -.35; for (let k = 0; k < 4; k++) { block(C, .56, .1, .02, plank, 0, .06 + k * .115, .2, { b: .006 }); block(C, .56, .1, .02, plank, 0, .06 + k * .115, -.2, { b: .006 }); block(C, .02, .1, .4, plank, .28, .06 + k * .115, 0, { b: .006 }); block(C, .02, .1, .4, plank, -.28, .06 + k * .115, 0, { b: .006 }); } for (let i = 0; i < 9; i++) solid(C, new THREE.SphereGeometry(.075, 18, 14), plain(['#a3231c', '#b8431f', '#8f1a1a'][i % 3], { rough: .32, vertexColors: true, vary: .6 }), -.18 + (i % 3) * .18, .47 + rnd(i) * .03, -.12 + (i / 3 | 0) * .12);
    const tufts = []; for (let i = 0; i < 46; i++) tufts.push([-4.4 + i * .1 * .8 + rnd(i) * .1, 0, -2.45 + rnd(i + 3) * .22, .6 + .7 * rnd(i + 8)]); for (let i = 0; i < 24; i++) tufts.push([-2.2 + rnd(i * 5) * 4.4, -.01, 1.86 + rnd(i) * .1, .35 + .35 * rnd(i + 1)]); for (let i = 0; i < 260; i++) tufts.push([-7 + rnd(i * 7) * 9, -.04, -3.2 - rnd(i * 3) * 7, .8 + rnd(i + 2)]); grass(s, tufts);
    const light = daylight(s, 'kloofendal_48d_partly_cloudy_puresky', { turn: 0, el: 38, at: [0, 1, -1] });
    const who = group(s, -.3, 0, .35), A = actor(); who.add(A.h.group);
    return { ...light, update({ f, lf, film }) { tick(f); poseAt(A, lf, film.mouth(f), 0); } };
  },
  workshop(s) {
    const floor = scan('old_wood_floor', { tint: '#e2c6a8', size: 2.4, vary: .8 }), wall = scan('plastered_wall', { tint: '#d9bf98', grime: 1.4, vary: 1, bump: 1.8 }), brick = scan('red_brick', { tint: '#a08478', bump: 1.5, vary: .9 }), beamW = scan('rough_wood', { tint: '#7d5a40', size: 1, grain: 'longv' }), oak = scan('dark_wood', { tint: '#e0a878', size: 1.3, grain: 'long', rough: .75, vary: .7 }), plank = scan('weathered_brown_planks', { tint: '#c79c7c', grain: 'long' }), iron = scan('rusty_metal_03', { tint: '#3c3633', rough: .6 });
    solid(s, new THREE.PlaneGeometry(6, 7).rotateX(-Math.PI / 2), floor, 0, 0, 0, { cast: false });
    block(s, 6, 3.2, .2, wall, 0, 1.6, -2.6, { b: .01 }); block(s, 6, .16, .05, beamW, 0, .08, -2.48, { b: .012 }); block(s, .2, 3.2, 7, wall, 2.35, 1.6, 0, { b: .01 });
    // left wall, built round the window so the sun can only come through it
    const X = -2.35, z0 = -1.75, z1 = -.45, y0 = 1.05, y1 = 2.35; block(s, .3, 3.2, 5.2, wall, X, 1.6, z1 + 2.6, { b: .01 }); block(s, .3, 3.2, .95, wall, X, 1.6, z0 - .47, { b: .01 }); block(s, .3, y0, 1.3, wall, X, y0 / 2, (z0 + z1) / 2, { b: .01 }); block(s, .3, 3.2 - y1, 1.3, wall, X, (3.2 + y1) / 2, (z0 + z1) / 2, { b: .01 }); block(s, .34, .06, 1.42, beamW, X + .04, y0, (z0 + z1) / 2, { b: .012 });
    for (const k of [0, .333, .667, 1]) block(s, .05, y1 - y0, .035, beamW, X, (y0 + y1) / 2, lerp(z0, z1, k), { b: .006 }); for (const k of [0, .5, 1]) block(s, .05, .035, 1.3, beamW, X, lerp(y0, y1, k), (z0 + z1) / 2, { b: .006 }); solid(s, new THREE.PlaneGeometry(3, 2.6).rotateY(Math.PI / 2), plain('#000', { em: '#dfeaff', emi: 2.6 }), X - .5, 1.75, -1.1, { cast: false });
    block(s, 6, .1, 7, plank, 0, 3.22, 0, { b: .01 }); for (let i = 0; i < 4; i++) block(s, 5, .2, .16, beamW, 0, 3.07, -2.1 + i * 1.15, { b: .02 }); for (const x of [-.45, 1.95]) block(s, .17, 3.1, .15, beamW, x, 1.55, -2.45, { b: .01 });
    // hearth
    const F = group(s, 1.0, 0, -2.3), log = scan('rough_wood', { tint: '#3b2a22', size: .8, grain: 'longv' }); block(F, .28, 1.25, .55, brick, -.62, .62, .1, { b: .015 }); block(F, .28, 1.25, .55, brick, .62, .62, .1, { b: .015 }); block(F, 1.52, 1.75, .5, brick, 0, 2.18, .08, { b: .015 }); block(F, 1.75, .15, .7, beamW, 0, 1.3, .13, { b: .025 }); block(F, 1.6, .07, .85, scanStone(), 0, .035, .25, { b: .02 }); block(F, 1, 1.25, .04, plain('#120c0a', { rough: 1 }), 0, .62, -.13); for (let i = 0; i < 5; i++) turned(F, [[0, 0], [.045, 0], [.05, .3], [.045, .6], [0, .6]], log, -.3 + (i % 3) * .06, .12 + (i / 2 | 0) * .075, .1 + (i % 2) * .09, { r: [0, .3 * i, -Math.PI / 2] });
    fire(F, .02, .16, .1, .72, .62); glow(F, 0, .4, .3, 1.5, '#ff8a30', .16); const fl = lamp(F, 0, .5, .5, '#ff9348', 5, 6); fl.castShadow = false;
    // bench, tools, shavings
    const T = group(s, -.75, 0, -1.55); block(T, 1.75, .09, .62, oak, 0, .86, 0, { b: .014 }); for (const x of [-.72, .72]) for (const z of [-.2, .2]) block(T, .1, .82, .1, beamW, x, .41, z, { b: .014 }); block(T, 1.5, .08, .05, beamW, 0, .3, .2, { b: .01 });
    block(T, .34, .09, .09, oak, -.3, .95, .08, { b: .01, r: [0, .3, 0] }); for (let i = 0; i < 3; i++) block(T, .62, .03, .13, plank, .4, .92 + i * .032, -.05, { b: .004, r: [0, (rnd(i) - .5) * .3, 0] }); turned(T, [[0, 0], [.055, 0], [.065, .06], [.06, .14], [.05, .14], [.05, .02], [0, .02]], plain('#5a7f8a', { rough: .28, vary: .5, vertexColors: true }), -.62, .905, -.05);
    // chisels in a rack, a saw and two shelves of pots: small things people know make a room believable
    block(s, 1.2, .05, .09, oak, -1.35, 1.72, -2.45, { b: .008 }); for (let i = 0; i < 7; i++) { const x = -1.86 + i * .17, l = .1 + .05 * rnd(i + 2); turned(s, [[0, 0], [.012, 0], [.019, .03], [.015, .07], [.02, .11], [.014, .13], [0, .13]], oak, x, 1.745, -2.44, { n: 16 }); block(s, .02 + .012 * rnd(i), l, .008, iron, x, 1.7 - l / 2, -2.44, { b: .003 }); }
    for (const [y, n] of [[2.12, 5], [2.48, 4]]) { block(s, 1.35, .035, .2, plank, -1.35, y, -2.4, { b: .006 }); for (let i = 0; i < n; i++) { const k = .75 + .5 * rnd(i + y * 9); turned(s, [[0, 0], [.05 * k, 0], [.075 * k, .06 * k], [.07 * k, .12 * k], [.04 * k, .15 * k], [.045 * k, .17 * k], [0, .165 * k]], plain(['#7a5138', '#8d7f6a', '#51606a', '#a0683f'][(i + n) % 4], { rough: .38, vertexColors: true, vary: .6 }), -1.85 + i * (n > 4 ? .24 : .3) + .04 * rnd(i), y + .017, -2.39, { n: 28 }); } }
    for (let i = 0; i < 34; i++) solid(s, new THREE.TorusGeometry(.022 + .016 * rnd(i), .005, 5, 12, 4.4), oak, -1.3 + 1.5 * rnd(i * 3), .012, -1.1 + 1.1 * rnd(i * 5), { r: [-1.57 + rnd(i) * .5, 0, rnd(i) * 6] });
    const dir = [1.35, -1.02, .62], light = indoors(s, 'cayley_interior', { from: [X, 1.7, -1.1], to: [X + 1.35 * 1.67, 0, -1.1 + .62 * 1.67], fill: .75 }); beam(s, [[X + .1, y0, z0], [X + .1, y0, z1], [X + .1, y1, z1], [X + .1, y1, z0]], dir, 2.6); const dust = motes(s, 46, [2, 1.6, 1.4], [-1.25, 1.05, -.6]);
    const who = group(s, -.1, 0, -.3), A = actor(); who.add(A.h.group);
    return { ...light, update({ f, lf, film }) { tick(f); poseAt(A, lf + 100, film.mouth(f), 0); fl.intensity = 4.3 + .45 * Math.sin(f * .33) + .25 * Math.sin(f * .71 + 1); dust(f / 30); } };
  },
};
export const build = () => ({
  sets, cast: {}, shots: [
    { name: 'yard', a: 0, b: 210, set: 'yard', cam: ({ t }) => ({ p: [lerp(-.5, .3, ss(t)), 1.8, lerp(8.9, 7.0, ss(t))], l: [-.05, 1.16, 0], fov: 38, blur: 9, focus: lerp(8.6, 6.65, ss(t)) }) },
    { name: 'workshop', a: 210, b: 330, set: 'workshop', cam: ({ t }) => ({ p: [lerp(.5, .1, ss(t)), 1.5, lerp(4.5, 4.0, ss(t))], l: [.02, 1.2, -1], fov: 40, blur: 8, focus: lerp(5.0, 4.5, ss(t)) }) }],
});
