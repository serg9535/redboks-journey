# P20 · Winter and home vocabulary

31 December 2026 · `feature/redbok-p20-20261231` · P19 base `440204cfb828d2803b7aba0aab955041e2ac6505`

[Contact sheet](docs/2.5d/actors-p20/contact.webp) · 1,164 × 1,802 px · 1,064,014 bytes, documentation only. View at 100% to compare the original pixels with the four decoded orthographic views, 58 px map samples and 100 px answer image. Labels appear only on the review page.

## Shipped files

Each file under `public/assets/characters-2.5d/` is one transparent 896 × 224 WebP containing four 224 px frames in front, left, back, right order.

| Sprite | Word | Filename | Bytes |
| --- | --- | --- | ---: |
| winter_00 | snowman | winter-snowman.webp | 43,986 |
| winter_01 | penguin | winter-penguin.webp | 42,032 |
| winter_02 | snowflake | winter-snowflake.webp | 57,748 |
| winter_03 | bear | winter-bear.webp | 41,874 |
| winter_04 | ice | winter-ice.webp | 39,408 |
| winter_05 | fox | winter-fox.webp | 45,080 |
| home_00 | ball | home-ball.webp | 44,536 |
| home_01 | cup | home-cup.webp | 42,806 |
| home_02 | bed | home-bed.webp | 41,866 |
| home_05 | chair | home-chair.webp | 36,156 |
| **Total** | | | **435,492** |

Both biomes now cover six words each. `home_03` keeps `trail-lamp.webp` and `home_04` keeps `keepsake-book.webp`. No existing assets changed. The polar bear keeps the word **bear**. I gave the fox orange fur, pointed ears and a white-tipped tail to distinguish it from the white, round-eared bear. Six forked arms define the snowflake. A tinted shell, bubbles and reflective streaks give the ice cube its translucent appearance.

## Other files

| Path | Change | Bytes |
| --- | --- | ---: |
| `src/ui/characterArt.js` | Added ten mappings to CHARACTER_MODELS and ISLAND_MODELS | 6,674 |
| `scripts/frost_actors.py` | New procedural Blender geometry and turntable | 11,328 |
| `scripts/pack_frost_actors.py` | New render driver, strip packer and contact sheet | 3,174 |
| `tests/characterArt.test.js` | Exact registry size of 77 | 3,232 |
| `tests/islandActors.test.js` | Exact IDs, words, order, directions, sizes, toggles and missing art | 7,842 |
| `tests/vocabularySheets.test.js` | Exact counts and bytes, winter and home cold maps, battle reuse | 20,508 |
| `tests/test_frost_actors.py` | New independent pixel, WebP, alpha, silhouette, turn and spoke checks | 3,209 |
| `REDBOK_P20_RESULT.md` | This report | |

The registry is the only runtime edit. P19 loading, Boot, guardian loading, pixel fallback, vocabulary, lessons, choices, HP, movement, layout, saves and app version are unchanged.

## Reproduction and verification

Run from the worktree root. The packer defaults to the sibling tools installation of Blender 4.5.18 LTS and accepts `--blender PATH`. It uses the project's Redbok-Studio.blend, build_redbok helpers, CPU Cycles at 448 px, Pillow 13.0.0, NumPy 2.5.5 and meadow_actors.review. Geometry and materials are procedural. The packer uses the original PNGs only in the comparison column.

```sh
python -B scripts/pack_frost_actors.py
python -B -m unittest discover -s tests -p "test_*.py" -v
npm test
npm run build -- --configLoader native
git diff --check
```

- Blender and packing succeeded. The six winter strips and chair had identical hashes across both full runs. The ball, cup and bed were refined between runs.
- Python passed 3/3 tests including the existing tide suite. All 40 new frames decoded with connected silhouettes and at least 8 px clear margin. Every pair of views differed by more than 1,500 visible pixels at the test threshold. The front and rear snowflake each had six arm crossings at 58 px.
- Node 24.17.0 passed 200/200 tests, zero skipped. Both boot styles registered 13 eager sheets, 1,116,926 encoded bytes and 27,443,200 base RGBA bytes, with zero vocabulary or guardian requests. Canvas and WebGL fixtures requested and retained 42 compact sheets, 1,806,182 bytes including the prior 32 at 1,370,690 bytes. Each new biome loaded six placed words once and reused them in battle. Pixel-only collection issued zero requests.
- Vite 8.2.0 built 108 modules successfully. All ten dist files matched the public files byte for byte. Vite warned about the 1,522.50 kB minified JS chunk exceeding 500 kB. Git whitespace check passed.

## Limits

I reviewed all ten rows on sample backgrounds. The bed's small smile and the ice bubbles are secondary details at 58 px. Node scene tests use renderer fixtures. Actual map, battle, answer and failure-path browser checks are reserved for the independent root review. Recognition with children and physical Android performance remain untested. Loading all ten adds an estimated 8,028,160 bytes for one decoded RGBA copy. Device memory and frame times were not measured. No APK, push or deployment.

## Independent release review
Root reproduced all 10 sheets using Blender and the new packer; sizes and SHA-256 values matched existing outputs exactly, contact sheet and actual snowflake battle reviewed. Python 3/3 tests and Node 200/200 passed, Vite native build passed. Real isolated Chrome 844x390: all 10 map/battle/answer cards, four-view facing, exact original word/ID/plan/HP/choices/card dimensions preserved across style toggles. New snowman asset blocked intentionally: exactly one request per scene, pixel fallback on map, battle and answer, no retry loop. Both cold styles still only 13 eager, pixel zero compact, model first forest four compact; delayed Presentation and static Matching/Collection scenarios passed, no page/guardian errors. No device performance measured.