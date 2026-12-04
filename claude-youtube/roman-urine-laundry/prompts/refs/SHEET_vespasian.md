# Vespasian: character sheet

Round 2 character sheet, from the author's template. Appears in: 1.5, 6.1–7.5b.

Models: `gpt_image_2_6` (resolution 2k, quality high), 16:9. Written by `../../tools/refs.py`.

Reference image: the approved casting image, job `93da2780-82a9-4223-8a6c-d7cf3048ee99`.

## Prompt

```text
Create a three-panel character reference sheet based strictly on the uploaded reference image, painted in exactly the same style as the reference: a semi-realistic digital painting with a painterly cinematic finish, for an illustrated history documentary set in Rome in the 1st century AD. The character: VESPASIAN, the Roman emperor, about 60, in his white toga with a purple border. The uploaded image is the single source of truth for identity, age, facial structure, hairstyle, body proportions, skin tone, clothing design, fabric, colors, and accessories. Do not redesign or reinterpret.

LAYOUT — Horizontal landscape composition, read left to right, arranged as three vertical panel areas of equal height and equal width. All three panel areas must have exactly the same width, each occupying one third of the total image width. The first two panels are full-body views, and the third is a face / upper-body close-up. The three panel areas must form one continuous, seamless composition with no visible divider lines, borders, frames, gutters, gaps, spacing, or changes in the background between panels.

PANEL 1 — FULL-BODY FRONT VIEW (HEAD OMITTED)
Standing straight in a neutral pose, arms naturally at the sides, facing directly toward the camera. The outfit is fully visible from the neckline down to the footwear. First establish the figure at exactly the same full-body scale and framing as in Panel 2, then omit only the head area above the neckline, leaving normal empty space where the head would have been. No decapitation effect, no wound, no severed neck, no surrealism, and no anatomical damage — a clean character-design presentation in which the head information has been intentionally removed. Never enlarge, zoom, reframe, shift, or re-crop the body to compensate for the missing head.

PANEL 2 — FULL-BODY REAR VIEW
The exact same character seen from directly behind, in the same neutral pose, arms at the sides. Clearly show the back silhouette, the hairstyle from behind, the garment construction and seams, the lower-body garment, and the footwear, exactly as in the reference.

PANELS 1 & 2 — SCALE-LOCKED
Painted consecutively as if from a tripod that never moved: identical viewpoint, camera height, camera distance, subject scale, and lighting. Identical on-screen shoulder width, torso length, leg length, shoe size, shoulders-to-floor distance, and side margins. Both figures share one identical horizontal ground baseline and one identical horizontal shoulder line, and each figure occupies the same percentage of the panel height. No zoom, crop, vertical shift, or difference in body size between them. Near-orthographic, technical feel with minimal perspective distortion.

PANEL 3 — FACE / UPPER-BODY CLOSE-UP
Head-and-shoulders portrait of the exact same character, cropped from the upper chest upward. Turn the head slightly to the subject's right, creating a subtle three-quarter angle while keeping the face mostly toward the camera. The subject's left cheek and left side of the face must be visibly more exposed than the right side, with the nose pointing slightly toward the subject's right rather than straight at the camera. Keep both eyes clearly visible and maintain direct eye contact with the camera. Do not use a perfectly frontal, symmetrical face angle. Maintain a serious neutral expression. Keep the entire head, hairstyle, chin, and hair outline fully inside the frame with a small amount of space above the hair. Preserve the exact identity, age, facial structure, hairstyle, skin texture, wrinkles, and natural asymmetry of the reference.

CONSISTENCY
Identical character identity, age, skin tone, hairstyle, body proportions, wardrobe (every garment, its cut, and all accessories exactly as in the reference), fabrics, colors, lighting, and color grading across all three panels. This is a technical visual reference / costume documentation sheet, not a creative reinterpretation.

BACKGROUND
Neutral mid-grey (#808080) seamless background extending continuously across the entire image without any interruption or panel separation. Identical background color and brightness across all three panel areas.

LIGHTING & RENDER
Clean soft even lighting, large diffused key light from the upper left with gentle fill, soft natural shadows, no harsh highlights, true skin tones, neutral color balance. The same painted finish as the reference image: Cinematic illustrated history: a semi-realistic digital painting with a painterly cinematic finish, between illustration and matte painting, neither a photograph nor a cartoon. Visible but controlled brushwork, soft painterly edges, rich tactile texture. Realistic proportions and anatomy, restrained, believable expressions. The whole figure in focus and readable. Not a photograph, not 3D, not a cartoon.

NEGATIVE
No text, labels, typography, logos, measurements, props, furniture, environmental objects, decorative graphic design, divider lines, borders, frames, gutters, panel gaps, or visible seams between panels. No unequal panel widths, and no panel wider or narrower than the others. No rim light, colored lighting, harsh spotlight, or theatrical lighting. No modern objects.
```

## Takes

Round 2, 4 December 2026, 2 credits each at 2K. Candidates only: approved images go to `refs/`.

- **Round 2**, `gpt_image_2_6`, job `a3baf37e-3ca0-4bc1-917f-8c33981c9ed0`: True to the casting image: bald crown, heavy jowls, white toga with a purple border over a striped tunic, red calcei. A slight knowing smile in panel 3. **Approved** by Obasi Peace, 4 December 2026: `refs/SHEET_vespasian.jpg`.
