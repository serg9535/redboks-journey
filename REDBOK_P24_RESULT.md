# Redbok English P24 — Bugs and Weather

Local worktree `feature/redbok-p24-20261231` based on verified P23 `7ca6063cf54aec90bf7f1fa5f883bd070ca406a0`. The candidate stays at 1.17 (code 18). Public master is 1.14 per the supplied baseline. No change to master, push, release, APK or deployment.

[Review the contact sheet](docs/2.5d/actors-p24/contact.webp) with the original pixels, four directions, 58 px map previews and 100 px cards. The 1,022,074-byte review file stays outside the game.

## Artwork

All eleven models were built from original clay forms in the project Blender studio. Each transparent 896 × 224 WebP contains four 224 × 224 views in front, left, back and right order. The bee flies with raised wings and a sloping striped belly. The sun has eight rounded rays and smiling eyes. A puff of air blows two curls and a leaf for wind.

| Sprite | Word | File in public/assets/characters-2.5d | Bytes |
| --- | --- | --- | ---: |
| bugs_01 | ladybug | bugs-ladybug.webp | 50,592 |
| bugs_02 | bee | bugs-bee.webp | 55,702 |
| bugs_03 | grasshopper | bugs-grasshopper.webp | 55,602 |
| bugs_04 | dragonfly | bugs-dragonfly.webp | 42,796 |
| bugs_05 | caterpillar | bugs-caterpillar.webp | 41,772 |
| bugs_06 | ant | bugs-ant.webp | 44,214 |
| weather_00 | sun | weather-sun.webp | 45,210 |
| weather_02 | rain | weather-rain.webp | 47,336 |
| weather_03 | wind | weather-wind.webp | 46,792 |
| weather_04 | rainbow | weather-rainbow.webp | 41,480 |
| weather_05 | lightning | weather-lightning.webp | 33,608 |

Bugs adds 290,678 bytes and Weather adds 214,426 bytes. The eleven strips total **505,104 encoded bytes** or 8,830,976 bytes for one decoded RGBA copy. The largest strip is 55,702 bytes, below the 60 KiB ceiling.

The registry now contains **91 lazy vocabulary sheets, 13 eager sheets and 22 separate guardians**, 126 entries in total. Lazy artwork grew from 80 sheets at 3,392,658 bytes to 91 at 3,897,762 bytes. The only runtime code change is in `src/ui/characterArt.js`. Butterfly (`bugs_00`, `trail-skipper`) and cloud (`weather_01`, `keepsake-cloud`) keep their original art. Vocabulary, questions, rules, geometry, HP, saves, pixel assets, guardians and loader code are unchanged. No external assets or music were added.

## Rebuild and verification

- `python -B scripts/pack_garden_actors.py` rendered the set with Blender 4.5.18, `docs/2.5d/studio/Redbok-Studio.blend`, `scripts/garden_actors.py` and the P23 shared packing pipeline. Blender warned about temporary directory access and completed all 44 renders.
- `python -B -m unittest discover -s tests -p "test_*.py" -v` passed 7/7. Each new view has one connected alpha mask at the existing cutoff, at least 7,395 opaque pixels and at least 8 pixels of clear margin. The smallest direction difference was 7,279 visible pixels for rainbow front and back (required >1,500).
- At 58 px the closest new pair was grasshopper and caterpillar at 433 differing silhouette pixels. Including the existing butterfly, cloud, forest bee, desert sun and desert wind, the closest pair was ladybug and cloud at 386 (required >300). The two bees differed by 585 pixels, the suns by 646 and the winds by 878. No thresholds changed.
- `npm test` passed 214/214, including both new island tours, Presentation, Matching, pixel fallback, map facing and all 91 compact entries in Canvas and WebGL fixtures.
- `npm run build -- --configLoader native` passed with the large JavaScript chunk warning. All 126 built character WebPs matched the sources byte for byte. `git diff --check` passed.
- Isolated headless Chrome 159.0.8154.113 ran the production build on localhost at 844 × 390 with temporary progress. Pixel boot requested 13 eager sheets. Both maps showed all 13 expected models at 58 px. All 13 Presentation cards retained the word and 220 px size across model/pixel/model swaps. All 11 new Listen battles preserved the plan, question, HP, choices, 250 px target and 100 px answer across swaps. Each new sheet loaded once. No guardian requests or page errors occurred. The local Playwright harness and screenshots are in ignored `raw/p24/`.

Physical Android performance, GPU memory and recognition by children remain unverified.

## Independent acceptance (31 Dec, 23:43 MSK)
Rebuilt all 11 models from the original Blender sources and verified every SHA-256 against the prior candidate. Reviewed contact sheet and live rainbow screenshot. Python 7/7, Node 214/214, Vite passed. Independent Chrome checked all 11 map/battle/answer cards, exact combat/geometry and pixel/model/pixel equivalence, no guardian requests/errors. Failed ladybug retained visible pixel on map and battle; cold pixel 13 eager / 0 compact, cold model 13 eager / 4 compact, delayed grasshopper presentation and matching fallback, collection silhouette passed. No physical Android performance test. Local candidate only; public master remains 1.14.