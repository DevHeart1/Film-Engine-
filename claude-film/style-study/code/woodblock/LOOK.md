# Woodblock Print in Motion (ukiyo-e / shin-hanga crossed with a modern linocut)

## Rules
1. **A key block everywhere.** Every shape has a carved indigo-black line (#1b1a2e), about 3–5 px on silhouettes and finer on the face. Lines swell, taper, end in a chisel slant and carry nicks.
2. **Eight flat inks**: key, Prussian blue, rose, vermilion, ochre, warm grey, green, red-brown. The only gradients are the sky bokashi and the shadow at the foot of the wall.
3. **Grain you can see.** Each plank has wide flat-sawn rings, baren coils, uneven inking and goma-zuri speckle. The grain reads at 480 px and survives H.264 at CRF 20.
4. **White-line carving.** The hair is a solid key mass cut with gouge strokes. Brick mortar is cut out of the plank and prints as paper. Horizontal lines are cut into the indigo sky, and the cloud bands have hard keyed edges and an inner line.
5. **Visible registration.** Each colour block sits 2.4–3.6 px off the key, leaving paper slivers on one side and dark overprints on the other. The offsets never move.
6. **Washi.** Warm #efe6d2 paper with kozo fibres and an unprinted margin (`MARGIN`, 0 for full bleed). No text or seals.

## Frame rates
- **On twos:** her animation, steam, cloth, plant, birds, wind.
- **On ones:** light (clouds, star, windows switching on as vermilion then ochre).
- Held drawings are pixel-identical; `tools/holds.js` checks this.
- Grain is locked to each part, so nothing boils.

## Build
- Canvas 2D with no dependencies.
- Two seamless density planks (2048×1024 and 1024²).
- Each block is a knockout at the key, then a patterned ink multiplied at its own offset.
- Static layers (sky, far city, near city, roof, parapet) are cached per framing.
- Keylines are width-varying polygons parameterised by rest-pose arc length.

## Production
- **New scene:** layout polygons plus a block map, about half a day.
- **New character:** about one day.
- **Render:** a frame draws in about 62 ms; end to end with PNG encoding it is 391 ms. One film minute takes about 9.4 minutes on one worker.

## Risks / next
- Every frame prints the identical impression. A slow drift in inking per shot would add life.
- The grain figure is procedural.
- The cloth folds are procedural.
