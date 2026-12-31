# Redbok English P23 — Transport and Robots

31 December 2026 · Local feature worktree based on P22 `7618df287749479cb295695f533e929dde847a49` (1.16 candidate). Public master remains at 1.14 per the supplied baseline. No release, version change, APK, deployment or push.

[Review the contact sheet](docs/2.5d/actors-p23/contact.webp) for the original pixel sprites, all four views, 58 px map previews and 100 px cards. The sheet is 1,125,242 bytes and stays outside the game.

## Artwork

All twelve original Blender models use the project studio. Each transparent 896 × 224 WebP contains 224 × 224 front, left, back and right views, in that order. The red octagon carries a white bar and the green disc carries an upward arrow. Neither sign contains letters. The space rocket has a smiling porthole. The laser is a fantasy light beam from a purple marble to a sparkle. No external assets or music were added.

| Sprite | Word | WebP in public/assets/characters-2.5d | Bytes |
| --- | --- | --- | ---: |
| transport_00 | car | transport-car.webp | 42,128 |
| transport_01 | bus | transport-bus.webp | 45,424 |
| transport_02 | train | transport-train.webp | 53,920 |
| transport_03 | bike | transport-bike.webp | 60,582 |
| transport_04 | boat | transport-boat.webp | 42,834 |
| transport_06 | stop | transport-stop.webp | 35,694 |
| transport_07 | go | transport-go.webp | 36,712 |
| robots_01 | shield | robots-shield.webp | 41,284 |
| robots_02 | wing | robots-wing.webp | 43,084 |
| robots_03 | antenna | robots-antenna.webp | 34,548 |
| robots_04 | rocket | robots-rocket.webp | 36,966 |
| robots_05 | laser | robots-laser.webp | 35,730 |

Transport adds 317,294 bytes and Robots adds 191,612 bytes. **Total added artwork is 508,906 encoded bytes**, or 9,633,792 bytes for one decoded RGBA copy of all twelve. The 80 lazy vocabulary sheets total 3,392,658 bytes, up from 68 sheets at 2,883,752 bytes. The registry has 115 entries including 13 eager sheets and 22 separate guardians.

The only runtime edit is the art registry in `src/ui/characterArt.js`. The plane (`transport_05`, `trail-plane`) and robot (`robots_00`, `robot`) retain their original sheets. No changes to vocabulary data, questions, HP, rules, geometry, saves, pixel assets, guardian art or the loader.

## Rebuild and verification

- `python -B scripts/pack_mobility_actors.py` rendered the final set with Blender 4.5.18, `docs/2.5d/studio/Redbok-Studio.blend`, `scripts/mobility_actors.py` and the shared playroom packer. The packer accepts a word list and contact path while retaining its P22 defaults.
- `python -B -m unittest discover -s tests -p "test_*.py" -v` passed 6/6. All 48 frames passed the existing alpha, connected mask, margin and direction tests. The smallest direction difference was 2,316 visible pixels (required >1,500). The smallest of 66 front silhouette differences at 58 px was 314 pixels for stop and shield (required >300). Car/bus scored 511, car/train 535 and bus/train 848. Adjusted vehicle angles, sign backs and bike spokes to meet the original thresholds and 60 KiB ceiling.
- `npm test` passed 210/210. Coverage includes map facing, missing-art fallback, model/pixel swaps, battle state, lessons and lazy loading. The first Collection page now requests 29 compact sheets including the five new Robots entries, each once.
- `npm run build -- --configLoader native` succeeded. Vite reported the large main chunk warning. All 115 character WebPs in `dist` matched the source files byte for byte. `git diff --check` passed.
- Isolated headless Chrome 159.0.8154.113 at 844 × 390 ran the production build on localhost using Playwright and temporary test progress. Pixel boot requested 13 eager sheets. Both maps loaded all 14 models at 58 px. All 14 Presentation cards showed the expected words and textures through model/pixel/model swaps at 220 px. Listen battles for train and rocket retained the plan, question, HP, choices, 250 px target and 100 px answer across swaps. The twelve new sheets each loaded once. No guardian sheet requests or page errors occurred. The local browser harness and screenshots are in ignored `raw/p23/`.
- Browser coverage sampled two battles. The full vocabulary battle checks used Node fixtures. Physical Android performance, GPU memory and recognition by children remain unverified.

## Independent acceptance (31 Dec, 23:14 MSK)
Rebuilt all 12 models with the original Blender sources; exact reported byte lengths (508,906 total) reproduced. Original delegated files were inaccessible for SHA comparison, so the regenerated files were used. Reviewed contact sheet and live train screenshot. Python 6/6, Node 210/210, Vite passed. Independent Chrome checked all 12 map/battle/answer cards, exact combat/geometry and pixel/model/pixel equivalence, no guardian requests/errors. Failed car retained visible pixel on map and battle; cold pixel 13 eager / 0 compact, cold model 13 eager / 4 compact, delayed train presentation and matching fallback, collection silhouette passed. No physical Android performance test. Local candidate only; public master remains 1.14.