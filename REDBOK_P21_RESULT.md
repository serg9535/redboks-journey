# P21 — Desert and cave vocabulary

31 December 2026 · `feature/redbok-p21-20261231` · base `12265a88150d14f594f1ca5d9e1d02e4f49a6ea2`

[Review all 13 originals](docs/2.5d/actors-p21/contact.webp) at 100% for the pixel reference, four clay views, 58 px map samples and 100 px answer image. This documentation sheet is 1,164 × 2,324 px (1,251,198 bytes). Only the review sheet has labels.

## Assets

Each file under `public/assets/characters-2.5d/` is a transparent 896 × 224 WebP strip. The four 224 × 224 orthographic frames are front, left, back and right.

| Pixel ID | Word | Filename | Bytes |
| --- | --- | --- | ---: |
| desert_00 | sand | desert-sand.webp | 29,592 |
| desert_01 | scorpion | desert-scorpion.webp | 52,518 |
| desert_02 | sun | desert-sun.webp | 45,136 |
| desert_03 | rock | desert-rock.webp | 38,562 |
| desert_04 | cactus | desert-cactus.webp | 43,998 |
| desert_05 | wind | desert-wind.webp | 54,892 |
| cave_00 | rock | cave-rock.webp | 30,934 |
| cave_01 | bat | cave-bat.webp | 36,954 |
| cave_02 | crystal | cave-crystal.webp | 41,788 |
| cave_03 | spider | cave-spider.webp | 53,138 |
| cave_04 | troll | cave-troll.webp | 46,984 |
| cave_05 | mole | cave-mole.webp | 45,972 |
| cave_06 | worm | cave-worm.webp | 38,904 |
| **Total** | | | **559,372** |

The sand has two curved crests and a rippled apron. The desert rock is tall, banded sandstone and the cave rock is a lower gray boulder. Wind uses three blue curls with leaves. The sun has twelve radial rays. The blue cave bat has swept wings and its own key, separate from the purple forest bat. The green troll with orange hair is an ordinary vocabulary encounter.

## Source and tests

| File | Change |
| --- | --- |
| `scripts/dune_actors.py` | Thirteen original procedural Blender models and view settings |
| `scripts/frost_actors.py` | Allow custom camera settings on the existing turntable, retaining P20 defaults |
| `scripts/pack_dune_actors.py` | Run Blender, reuse the P20 strip packer and meadow contact sheet, publish after validation |
| `src/ui/characterArt.js` | Register all 13 pixel IDs in CHARACTER_MODELS and their names in ISLAND_MODELS |
| `tests/characterArt.test.js` | Assert 90 unique registry entries |
| `tests/islandActors.test.js` | Check exact IDs, words, order, directions, sizes, style toggles and missing textures |
| `tests/guardianSheets.test.js` | Expect only cave rock in the ordinary fight, zero guardian loads and no further loads in pixel mode |
| `tests/vocabularySheets.test.js` | Check counts, byte totals, cold desert and cave maps, battle reuse, Collection and stale callbacks |
| `tests/test_frost_actors.py` | Extend independent pixel and WebP checks to P21 and compare silhouettes at 58 px |
| `REDBOK_P21_RESULT.md` | This report |

The registry is the only runtime edit. P19 lazy loading, guardian handling, pixel originals, vocabulary, HP, choices, difficulty, layout, saves, learning logic and version are unchanged.

## Reproduction

Run in the worktree root with the existing studio, Blender 4.5.18 LTS, Pillow 13.0.0 and NumPy 2.5.5. The packer accepts `--blender PATH` to override the sibling tools installation. The original sprites are used only for the comparison column. No external assets are used.

```sh
python -B scripts/pack_dune_actors.py
python -B -m unittest discover -s tests -p "test_*.py" -v
npm test
npm run build -- --configLoader native
git diff --check
```

## Verified results

- The Blender packer completed all 52 frames at 448 px before packing. Blender reported a temporary directory fallback. Twelve strips matched their first full render by SHA-256. The worm changed after I adjusted its right view to show more of the tail.
- Python passed 4/4 tests. Each new strip decoded to RGBA with a single connected silhouette per frame and at least 8 px of clear margin. Every pair of views within a strip differed at 7,616 or more visible pixels at the test threshold. The 58 px front masks differed at 438 or more pixels across all pairs, including the forest bat. I inspected all rows on the review sheet and checked the revised worm again.
- Node 24.17.0 passed 202/202 tests with none skipped. Both boot styles registered 13 eager sheets (1,116,926 encoded bytes, 27,443,200 base RGBA bytes), zero compact sheets and zero guardians. Canvas and WebGL fixtures requested and retained 55 compact sheets totaling 2,365,554 bytes, including the previous 42 at 1,806,182 bytes. The 13 new strips add 10,436,608 bytes for a single fully decoded RGBA copy.
- Cold desert and cave fixtures loaded six and seven sheets respectively, once per placed word, and reused them in battle. The first model Collection page shared three Matching requests within 24 total. Pixel-only Collection made zero requests. The ordinary cave encounter requested only the cave rock. Missing sheets preserved the 58 px map image, 250 px battle target and 100 px answer image.
- Vite 8.2.0 built 108 modules with the native config loader. All 13 built strips matched the source files byte for byte. The 1,522.84 kB minified JavaScript chunk still exceeds Vite’s 500 kB warning threshold. Git whitespace check passed.

## Scope

All thirteen requested words are covered. Scene checks used Node renderer fixtures. Live browser behavior, recognition by children and physical Android performance were not tested here. No APK, deployment, push or change to main.

## Independent release review
Root reproduced all 13 strips using Blender/packer, all SHA-256 values exactly matched the candidate. Contact sheet and actual crystal battle screenshot reviewed. Python 4/4, Node 202/202 and Vite native build passed. Real isolated Chrome 844x390: all 13 map/battle/answer cards, four-view facing, exact original word/ID/plan/HP/choices/card dimensions preserved across style toggles; cave dark=true and sight radius 1 without torch throughout seven cave scenarios. Distinct desert/cave rock and forest/cave bat keys preserved. Intentional blocked desert-sand: exactly one request per scene, pixel fallback on map, battle and answer, no retry loop. Both cold styles still only 13 eager, pixel zero compact, model first forest four compact; delayed Presentation and static Matching/Collection scenarios passed, no page/guardian errors. No device performance measured. Controller reports wait; no further job launched.