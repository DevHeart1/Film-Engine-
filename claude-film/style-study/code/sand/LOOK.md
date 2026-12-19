# Sand on a Light Table

Light through sand on backlit glass; everything is drawn as sand thickness, never colour.

## What makes it read
1. One warm lamp; light = transfer(optical depth): white-gold, amber, umber, black. A faint cool room light tints the thick top.
2. Value is thickness: palm-spread sky, thick at the top, wiped near-clear at the horizon; skyline, parapet and figure dense.
3. Subtractive drawing: fingertip lines clear sand (soft shoulders, pushed ridge, end pile) and break off; windows and star are fingertip holes.
4. Dark marks are trickled sand (birds, lashes, line).
5. Grain at every scale: discrete grains (lone grains darker than packed sand), clumps, edge strays, palm arcs.
6. Figures sit in a soft pocket of thinned sand, not an outline.
7. Grains are locked to their object: held sand never changes.

## Frame rates
Woman and birds on twos (faint smear of the last position); scarf tail, laundry, plant, steam, window wipes and light on ones.

## Palette
Lamp #fff6e2, gold #fdcb78, amber #f0a248, umber #57290d, black #0e0603; dusk violet in the thick top sand.

## How it's built
Canvas 2D, CPU. Shapes are poured (source-over) or wiped (destination-out) into an alpha density canvas; an id canvas records each pixel's object. The develop pass reads density and that object's grain cell (2048² Worley texture), turns them into a Poisson grain count, then optical depth, softens slightly like a lens, applies transfer and lamp, and adds halation. Static sand is cached per camera. The close-up is redrawn larger, so grains keep their screen size.

## Production
Reusable: primitives (lay, finger, broken, trickle, dab, spray), develop pass and lamp. New scene = layout geometry plus a density per material (about ½ day); new character = polygon rig plus finger lines (about 1 day). Cost: about 120 ms/frame in page, 0.35–0.6 s with PNG transfer, so 8–14 render-min per film-min on one worker and a 5-min film in about 15–25 min on 3 workers. Transitions: sweep one scene's sand into the next.

## Risks / more time
Mid-tone grain gets busy in big flat areas (next: grain size per material). Anti-aliased id edges borrow a neighbour's grain frame (deterministic, 1 px). Cloth grain follows an anchor, not the cloth surface. With more time: sweep transitions between shots, a stronger face key in close-ups.
