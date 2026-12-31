# P18 · Ocean and food vocabulary · 31 December 2026

Base P17 `a97743674f5937556a77aee10efb4b167a4b5be5`. The two biomes have six words each. The unchanged crab (`ocean_01`, `crab.webp`) and apple (`food_00`, `trail-apple.webp`) keep their previous models.

The only runtime edit is [the visual registry](src/ui/characterArt.js). The scene loader, all 22 on-demand guardians, vocabulary, original art, map generation, movement, collision, battle and card logic, learning, saves, rewards and version remain unchanged.

## Art review

The [comparison sheet](docs/2.5d/actors-p18/contact.webp) shows the original PNG, four decoded views, all four 58 px map images and a 100 px answer image on a 130 px card. Open at 100% for the small sizes. The backgrounds are sample colors.

I reviewed the ten original sprites and compared the finished models at both sizes. The shark and fish turn slightly in front view to show their tails. The white belly, swept fin and little teeth distinguish the shark from the fish with its yellow lamp. The jellyfish has a blue bell and pink tips. The purple octopus has eight curling arms. The coral keeps its branching crown, cuffs and gold star. Smaller brows and smiling mouths soften the ocean expressions.

The food silhouettes keep the banana's curve, the egg's red ornament, the milk carton's folded top and little glass, the cake's cream swirls and cherry, and the carrot's leafy sides. At map scale the glass and the markings on the carton are secondary details. The folded blue roof and white body carry the milk silhouette.

| Sprite ID | Word | WebP under public/assets/characters-2.5d | Bytes |
| --- | --- | --- | ---: |
| ocean_00 | shark | ocean-shark.webp | 41,120 |
| ocean_02 | jellyfish | ocean-jellyfish.webp | 51,606 |
| ocean_03 | octopus | ocean-octopus.webp | 41,364 |
| ocean_04 | coral | ocean-coral.webp | 56,992 |
| ocean_05 | fish | ocean-fish.webp | 48,354 |
| food_01 | banana | food-banana.webp | 35,868 |
| food_02 | egg | food-egg.webp | 30,192 |
| food_03 | milk | food-milk.webp | 36,378 |
| food_04 | cake | food-cake.webp | 45,556 |
| food_05 | carrot | food-carrot.webp | 45,014 |
| **Total** | | | **432,444** |

## Reproduction

Run from the root of this worktree with the existing dependencies.

```sh
python -B scripts/tide_actors.py
python -B tests/test_tide_actors.py
npm test
npm run build -- --configLoader native
```

The [CPU generator](scripts/tide_actors.py) uses the existing pet studio, island eyes, trail strands, keepsake panels, meadow curves and comparison layout. Directions come from rotating each model in the studio. The script encodes each strip once and decodes that WebP for review. It checks all strips before replacing files from a temporary directory. The source PNGs appear only in the comparison column. No external artwork or audio is used.

## Texture budget

Each transparent WebP has four 224 × 224 frames in front, left, back, right order. One base RGBA copy costs 896 × 224 × 4 = 802,816 bytes per strip. Ocean adds 239,436 encoded bytes and food adds 193,008. Each biome adds 4,014,080 base RGBA bytes.

| Scope | Sheets | Encoded bytes | Base RGBA bytes | MiB |
| --- | ---: | ---: | ---: | ---: |
| P18 addition | 10 | 432,444 | 8,028,160 | 7.65625 |
| P17 and P18 additions together | 19 | 820,584 | 15,253,504 | 14.546875 |
| Ordinary characters at P17 boot | 35 | 2,055,172 | 45,105,152 | 43.015625 |
| Ordinary characters at P18 boot | 45 | 2,487,616 | 53,133,312 | 50.671875 |

Both boot styles queue the same 45 ordinary sheets. These estimates use the full image dimensions, including the unused eighth frame slot on each of six earlier 1280 × 640 NPC sheets. They exclude other assets, extra CPU or GPU copies, caches, mipmaps, temporary buffers and allocator overhead. The comparison sheet stays outside the game.

## Checks

- Python 3.14.6, NumPy 2.5.5, Pillow 13.0.0 and libwebp 1.6.0 rendered all ten strips. [Independent decode tests](tests/test_tide_actors.py) passed for all 40 frames, including a transparent margin, partial and opaque alpha, a single connected silhouette above alpha 127, pairwise visual differences and the position of the face in each orientation. The twelve optimized originals matched their PNGs after alpha premultiplication. The largest new strip is 56,992 bytes, below 100 KiB.
- Node passed 185 of 185 tests with zero skipped. [Island tests](tests/islandActors.test.js) check exact IDs, English words, order, model keys, directions, scaling, picture choices and missing sheets or frames. [Scene tests](tests/guardianSheets.test.js) use real headers and Phaser frame parsing with simulated rendering. Both cold boots and ordinary encounters made zero guardian sheet requests. Style switches kept the test map placement (264, 312) at size 58, the battle placement (700, 270) at size 250, the question, choices, plan and HP. The answer image kept size 100. Canvas and WebGL stub tests covered all 22 guardians.
- All 57 previous mappings, frame counts and frame sizes matched P17. Vite 8.2.0 built with the native config loader. Its large-chunk warning remains for the 1,519.43 kB JavaScript bundle. All 67 character sheets and the twelve selected pixel sprites matched their public files byte for byte in dist.

## Handoff

The release owner handles independent Chrome QA, the combined P17/P18 release and APK. Check turns, style switches, answer pictures and a failed WebP in Chrome. Check recognition with a child at normal play size and measure frame times and memory during repeated transitions on physical Android. No browser, device or child session was run here. No commit, push, deployment or APK was made.

## Independent Dot release review

31 Dec 16:51 MSK: reproduced ten sheets, Python decode suite, 185 Node tests and native Vite passed. Real isolated Chrome 844x390 Listen mode: ten individual map turns, battles and answer cards preserved stable geometry, original IDs, exact English words, plan, HP and choices through model and pixel switches. Zero guardian requests and page errors. Intentional blocked ocean-shark WebP: pixel fallback remained visible on map, battle and answer card without retry loop. Contact sheet and actual battle images reviewed. Physical Android test pending.
