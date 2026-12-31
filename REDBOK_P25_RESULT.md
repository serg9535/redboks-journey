# Redbok English P25 — Shapes and Time

Local candidate **1.18 (code 19)** on `feature/redbok-p25-20261231`, based on verified P24 `0ec46747cbb6311132e667e2f6a0de3677bf1576`. The version already matched in Gradle. Public master stays at 1.14 per the supplied baseline. No push, APK, deployment or master change.

[Review all 52 frames, originals, 58 px map views and 100 px cards](docs/2.5d/actors-p25/contact.webp). The 1,071,042-byte contact sheet stays outside the game. Its shape references use the Canvas paths redrawn for print. The time references use the original PNGs.

## Artwork

The six shape toys follow the colors and geometry of `src/ui/shapeTextures.js`. Each has a raised face and a smaller matching shape on its reverse. The wristwatch has a violet strap, buckle, pin holes and winding crown. The existing `time_00` still uses `keepsake-clock`. The hourglass has a narrow stream of sand and enamel inlays on the back of its caps. Two rings hold the calendar above its grid and folded corner.

The four landscapes show a rising sun between green hills, a high sun above a meadow, a sinking orange sun reflected in a violet lake, and a sleeping crescent with stars. Each landscape keeps the sky and horizon visible from behind. No answer text appears in the models. All artwork uses local Blender geometry and studio materials. No external assets or music were added.

| Sprite | Word | WebP in public/assets/characters-2.5d | Bytes |
| --- | --- | --- | ---: |
| shapes_00 | circle | shapes-circle.webp | 40,222 |
| shapes_01 | square | shapes-square.webp | 25,260 |
| shapes_02 | triangle | shapes-triangle.webp | 34,918 |
| shapes_03 | rectangle | shapes-rectangle.webp | 22,582 |
| shapes_04 | star | shapes-star.webp | 40,082 |
| shapes_05 | heart | shapes-heart.webp | 36,254 |
| time_01 | watch | time-watch.webp | 34,714 |
| time_02 | hourglass | time-hourglass.webp | 45,380 |
| time_03 | calendar | time-calendar.webp | 38,716 |
| time_04 | morning | time-morning.webp | 43,162 |
| time_05 | afternoon | time-afternoon.webp | 45,656 |
| time_06 | evening | time-evening.webp | 36,610 |
| time_07 | night | time-night.webp | 46,370 |

Each transparent 896 × 224 WebP contains four 224 px frames in front, left, back and right order. Shapes adds 199,318 bytes and Time adds 290,608 bytes. The 13 strips total **489,926 bytes** or 10,436,608 bytes for one decoded RGBA copy. Lazy artwork grew from 91 sheets at 3,897,762 bytes to 104 at 4,387,688 bytes. The registry totals **139 entries** with 104 lazy vocabulary sheets, 13 eager sheets and 22 guardians.

The only runtime edit is the registry in `src/ui/characterArt.js`. Vocabulary, questions, rules, geometry, HP, saves, pixel art, guardians and loader code are unchanged.

## Rebuild and verification

- Run `python -B scripts/pack_classroom_actors.py` from the worktree root. Blender 4.5.18 LTS uses `docs/2.5d/studio/Redbok-Studio.blend`, `scripts/classroom_actors.py` and `scripts/shape_profiles.py`. The shared playroom packer and review helper now accept optional reference images for Canvas sprites. Strip packing is unchanged. Blender reported a temporary directory warning and rendered all 52 views. After the first direction check, the hourglass was rendered and packed again with revised rear caps and the contact sheet regenerated.
- `python -B -m unittest discover -s tests -p "test_*.py" -v` passed 8/8. All 52 new views have a single connected mask at alpha >127, at least 11,257 opaque pixels and at least 8 pixels of clear margin. The smallest direction difference was 4,327 pixels for hourglass front and back (required >1,500). The test pins the eight original Time PNGs by decoded RGBA digest because they ship directly.
- At 58 px, the closest pair among the 13 additions, existing clock and both existing suns was rectangle and evening at 395 differing silhouette pixels (required >300). Watch and clock differed by 775. Morning and evening were the closest landscape pair at 456. Each landscape differed from the weather sun by at least 676. All existing thresholds are unchanged.
- `npm test` passed 218/218, including both new map tours, Presentation, Matching, fallback, facing and all 104 compact entries in Canvas and WebGL fixtures.
- `npm run build -- --configLoader native` passed with the large JavaScript chunk warning. All 139 built character WebPs matched the sources byte for byte.
- Isolated headless Chrome 159.0.8154.113 ran the production build at 844 × 390 on localhost with temporary progress. Pixel boot loaded 13 eager sheets. Both maps showed all 14 expected models at 58 px. After centering and fitting the longest dimension to 128 px, front silhouettes overlapped the actual Canvas originals by 94.7–99.0% intersection over union. All 14 Presentation cards retained their word and 220 px size across model/pixel/model swaps. All 13 new Listen battles preserved the plan, question, HP, choices, 250 px target and 100 px answer. Each new strip loaded once. No guardian requests or page errors occurred. The local harness, logs and screenshots are in ignored `raw/p25/`.

Physical Android performance, GPU memory and recognition by children remain unverified.

## Independent acceptance (1 Jan, 00:14 MSK)
Rebuilt all 13 models from the original Blender sources; exact SHA-256 matched each prior candidate. Reviewed contact sheet and live night battle. Python 8/8, Node 218/218, Vite passed. Independent Chrome checked all 13 map/battle/answer cards, exact combat/geometry and pixel/model/pixel equivalence, no guardian requests/errors. Failed circle retained visible pixel on map and battle; cold pixel 13 eager / 0 compact, cold model 13 eager / 4 compact, delayed triangle presentation and matching rectangle failure, collection silhouette passed. No physical Android performance test. Local candidate only; public master remains 1.14. Controller has 12% five-hour remaining; no new Codex job started.