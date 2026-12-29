# Redbok — Art review 02 / Forest vocabulary
Concept art only; no change to gameplay or pixel fallback.

| Existing sprite key | Word | Visual character |
|---|---|---|
| forest_00 | sprout | Round pea-green seedling, two crown leaves with embossed veins, mittens |
| forest_01 | mushroom | Soft red cap with pale sculpted spots, vanilla stem and paws |
| forest_04 | leaf | One upright leaf and two side lobes with distinct embossed veins, green bun |

Each folder contains the editable compressed .blend source and four orthographic 512 x 512 RGBA PNGs: front.png, left.png, back.png, right.png. comparison.png places the project pixel reference beside the four directions, model at 58 px on light/dark map backgrounds and model at 250 px battle size. Sprout and Leaf have related colours but deliberately different two-leaf / three-leaf silhouettes. Faces are friendly, with a lightly determined brow. These are models for the existing vocabulary IDs; do not change words, sprite keys, learning progression, or replace original pixel art.

Reproduce with local Blender 4.5.18: -b --python-exit-code 1 -P scripts/art_review_v02/vocabulary/build_vocabulary.py. Contact sheet: python scripts/art_review_v02/props/review_sheets.py.

Verification: all 3 .blend scenes saved, reopened and rendered (41, 31, 46 separately editable parts respectively); no external linked library and all mesh/curve parts have a material. All 12 distinct 512x512 RGBA PNGs validated with alpha extrema exactly 0 and 255; minimum transparent bounding margin 18 px across the final four directions. The visual comparison was inspected at full scale, including silhouettes, feet, cap and leaf veins; map/battle layout uses nominal full-square fit rather than cropping. No mobile gameplay or physical-device validation because these remain review assets only.
