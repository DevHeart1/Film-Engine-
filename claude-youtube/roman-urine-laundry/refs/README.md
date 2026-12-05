# Reference images

The approved reference designs for *Why Ancient Romans Washed Their Clothes in Human Urine*, approved by Obasi Peace on 4 December 2026. Every frame a character, place or prop appears in is built from these. When a generation takes one as a reference, pass its job id: that is the full-quality original on Higgsfield.

These copies are JPEGs at quality 95, at the original size (2K), to keep the repository light. The PNG originals (165 MB together) stay on Higgsfield under their job ids. Each prompt, with its model, settings and any reference image, is in its file under `prompts/refs/`, written by `tools/refs.py`.

- **Characters:** a casting image (`CHAR_`) and a three-panel character sheet built from it (`SHEET_`). Use the sheet for continuity and the casting image for the full look.
- **Places:** `ENV_`, empty plates (except the battlefield) that later frames reproduce.
- **Props:** `PROP_`, multi-view sheets.

| File | What | Round | Model | Job id | Prompt |
| --- | --- | --- | --- | --- | --- |
| `CHAR_vespasian.jpg` | Vespasian, casting | 1 | `gpt_image_2_6` | `93da2780-82a9-4223-8a6c-d7cf3048ee99` | [`CHAR_vespasian.md`](../prompts/refs/CHAR_vespasian.md) |
| `CHAR_titus.jpg` | Titus, casting | 1 | `gpt_image_2_6` | `bd956b61-0192-4094-ad51-12984dcd7356` | [`CHAR_titus.md`](../prompts/refs/CHAR_titus.md) |
| `CHAR_fuller.jpg` | The fuller, casting | 1 | `gpt_image_2_6` | `07ea1985-4f2a-4488-9262-91ba5e204698` | [`CHAR_fuller.md`](../prompts/refs/CHAR_fuller.md) |
| `CHAR_woman.jpg` | The Roman woman, casting | 1 | `gpt_image_2_6` | `b0f7c368-a7d1-4c95-98e8-247dfff7474b` | [`CHAR_woman.md`](../prompts/refs/CHAR_woman.md) |
| `CHAR_customer.jpg` | The customer, casting | 1 | `gpt_image_2_6` | `49cc069e-92a1-4475-80e0-c2a100d97a0d` | [`CHAR_customer.md`](../prompts/refs/CHAR_customer.md) |
| `CHAR_citizen.jpg` | The citizen, casting | 1 | `nano_banana_pro` | `fa013ef8-4ea8-4fa2-a713-1f2b7d6ef81d` | [`CHAR_citizen.md`](../prompts/refs/CHAR_citizen.md) |
| `SHEET_vespasian.jpg` | Vespasian, character sheet | 2 | `gpt_image_2_6` | `a3baf37e-3ca0-4bc1-917f-8c33981c9ed0` | [`SHEET_vespasian.md`](../prompts/refs/SHEET_vespasian.md) |
| `SHEET_titus.jpg` | Titus, character sheet | 2 | `gpt_image_2_6` | `10f4b7f3-3c7b-4f74-a4b5-bb7b1365e1d4` | [`SHEET_titus.md`](../prompts/refs/SHEET_titus.md) |
| `SHEET_fuller.jpg` | The fuller, character sheet | 2 | `gpt_image_2_6` | `27a9da51-ea9f-4446-9807-001dc3d1f4e6` | [`SHEET_fuller.md`](../prompts/refs/SHEET_fuller.md) |
| `SHEET_woman.jpg` | The Roman woman, character sheet | 2 | `gpt_image_2_6` | `25442e6f-6791-4b83-a82f-44202302a5fc` | [`SHEET_woman.md`](../prompts/refs/SHEET_woman.md) |
| `SHEET_customer.jpg` | The customer, character sheet | 2 | `gpt_image_2_6` | `77494436-8b19-454d-9678-178b35a3201b` | [`SHEET_customer.md`](../prompts/refs/SHEET_customer.md) |
| `SHEET_citizen.jpg` | The citizen, character sheet | 2 | `gpt_image_2_6` | `61134610-4296-41d8-8852-d83d91466198` | [`SHEET_citizen.md`](../prompts/refs/SHEET_citizen.md) |
| `ENV_fullonica_treading_room.jpg` | The fullonica: treading room | 1 | `gpt_image_2_6` | `c6e3c0dc-016e-4a7e-bcc8-9949111a57e9` | [`ENV_fullonica_treading_room.md`](../prompts/refs/ENV_fullonica_treading_room.md) |
| `ENV_fullonica_street_front.jpg` | The fullonica: street front | 1 | `gpt_image_2_6` | `3d5636bf-b656-4cd9-951d-4d40ed6d3591` | [`ENV_fullonica_street_front.md`](../prompts/refs/ENV_fullonica_street_front.md) |
| `ENV_street_with_jars.jpg` | Street with collection jars | 1 | `gpt_image_2_6` | `d195ba75-c15c-43bf-a5cb-b97cf2e5c9d2` | [`ENV_street_with_jars.md`](../prompts/refs/ENV_street_with_jars.md) |
| `ENV_public_latrine.jpg` | Public latrine | 1 | `gpt_image_2_6` | `08292ce5-4ab2-481f-b5a2-f038a4a8c12d` | [`ENV_public_latrine.md`](../prompts/refs/ENV_public_latrine.md) |
| `ENV_imperial_chamber.jpg` | Emperor's chamber, day | 1 | `gpt_image_2_6` | `1347680c-fb15-462a-99a8-0dba808a0f36` | [`ENV_imperial_chamber.md`](../prompts/refs/ENV_imperial_chamber.md) |
| `ENV_imperial_chamber_night.jpg` | Emperor's chamber, night | 2 | `gpt_image_2_6` | `89ecdd70-e23d-47d7-ad3a-78573aab623d` | [`ENV_imperial_chamber_night.md`](../prompts/refs/ENV_imperial_chamber_night.md) |
| `ENV_treasury.jpg` | Treasury strongroom | 2 | `gpt_image_2_6` | `f00dd207-271e-4bb9-84c4-fa710b522d6a` | [`ENV_treasury.md`](../prompts/refs/ENV_treasury.md) |
| `ENV_battlefield.jpg` | Battlefield, AD 69 | 2 | `gpt_image_2_6` | `029e1916-cc82-4ed0-8a00-1d9d8f172eaa` | [`ENV_battlefield.md`](../prompts/refs/ENV_battlefield.md) |
| `ENV_dry_cleaner.jpg` | Modern dry cleaner | 2 | `gpt_image_2_6` | `3ababdce-c452-4351-ac58-81e8e0d5bb48` | [`ENV_dry_cleaner.md`](../prompts/refs/ENV_dry_cleaner.md) |
| `ENV_paris_urinal.jpg` | Paris urinal, c. 1870 | 2 | `gpt_image_2_6` | `691933b1-74ec-4867-8c0b-c3297a717a0b` | [`ENV_paris_urinal.md`](../prompts/refs/ENV_paris_urinal.md) |
| `ENV_italy_urinal.jpg` | Rome urinal, c. 1900 | 2 | `gpt_image_2_6` | `c0f1a933-f536-4a0f-8ad4-2b6f1c181d77` | [`ENV_italy_urinal.md`](../prompts/refs/ENV_italy_urinal.md) |
| `PROP_collection_jar.jpg` | Collection jar | 1 | `nano_banana_pro` | `1813b80b-46e1-4539-9b8c-530c1ba78f6b` | [`PROP_collection_jar.md`](../prompts/refs/PROP_collection_jar.md) |
| `PROP_denarius.jpg` | Denarius of Vespasian | 2 | `gpt_image_2_6` | `e22da53a-956f-4af9-adc7-579773b091a7` | [`PROP_denarius.md`](../prompts/refs/PROP_denarius.md) |
| `PROP_revenue_box.jpg` | Revenue box | 2 | `gpt_image_2_6` | `48f9dbc3-d3de-4460-98da-a7f03855470b` | [`PROP_revenue_box.md`](../prompts/refs/PROP_revenue_box.md) |
| `PROP_toga.jpg` | The customer's toga | 2 | `gpt_image_2_6` | `86e0af46-cdca-437b-aa4c-e9edd4f8c77b` | [`PROP_toga.md`](../prompts/refs/PROP_toga.md) |

## The photograph (3.4)

| File | What | Source | Licence |
| --- | --- | --- | --- |
| `PHOTO_pompeii_fullonica_stephanus.jpg` | The basins and treading stalls of a Pompeii fullonica, filed on Commons under the fullonica of Stephanus (I.6.7) and matching other photos of its stalls there; photographed 18 July 2011, 3072x2048, unaltered | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:80045_Pompeii,_Metropolitan_City_of_Naples,_Italy_-_panoramio_(13).jpg), by L-BBE (originally on Panoramio) | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0): credit "Photo: L-BBE, CC BY 3.0, via Wikimedia Commons" in the video's description |

The only real photograph in the film. Chosen by Claude on 5 December 2026, with the author's leave to decide ("you can proceed to how you want to do it"), from about forty photos of the site on Commons: it shows a treading stall with its round tub, the low stall walls and the basins in front, and its licence asks only for credit (most of the others are CC BY-SA, whose share-alike terms would follow the photo into the painted reconstruction K4, which copies its viewpoint). Higgsfield media id, for references: `fa7d53d2-d165-4794-baa3-9866864f161b`.

## Her panorama of the fullonica

| File | What | Source |
| --- | --- | --- |
| `ENV_fullonica_360.png` | The fullonica all the way round, 2172x724, equirectangular: 360 degrees across and 120 down (60 above and below eye level). The street door, the amphorae and the brazier under its wicker frame, the treading stalls, the drying cloths, the roof opening, the cascade and its basins, the fuller's earth, the shelves and the far door | Obasi Peace's, sent on 5 December 2026 |

Filmed by `../film/pano_360.py`: a camera turning a full circle in the room, upscaled 4x first by `../tools/upscale.py`.
