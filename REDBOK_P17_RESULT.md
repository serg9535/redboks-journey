# P17 · Forest and farm vocabulary · 31 December 2026

Redbok 1.11, based on `6e4b34c87d870b60943c9b1eda85483e76a44193`. All seven forest words and all six farm words now have directional art. The [comparison sheet](docs/2.5d/actors-p17/contact.webp) shows each source PNG, the four decoded views, all four 58 px map views and the 100 px front image in a 130 px answer card. Open at 100% to review the small sizes. Map backgrounds are representative swatches.

## Identity and size

| Source ID | Word | Sheet under public/assets/characters-2.5d | Encoded bytes |
| --- | --- | --- | ---: |
| forest_02 | bat | forest-bat.webp | 33,546 |
| forest_03 | tree | forest-tree.webp | 49,304 |
| forest_05 | bee | forest-bee.webp | 50,890 |
| forest_06 | berry | forest-berry.webp | 47,330 |
| farm_00 | cat | farm-cat.webp | 45,674 |
| farm_01 | dog | farm-dog.webp | 39,906 |
| farm_03 | pig | farm-pig.webp | 39,276 |
| farm_04 | duck | farm-duck.webp | 41,584 |
| farm_05 | horse | farm-horse.webp | 40,630 |
| **Total** | | | **388,140** |

The forest adds 181,070 encoded bytes and the farm adds 207,070. Each transparent 896 × 224 WebP contains four 224 × 224 frames in front, left, back, right order. The base RGBA estimate is 896 × 224 × 4 = 802,816 bytes per sheet, or **7,225,344 bytes (6.890625 MiB)** for all nine. This counts one decoded copy of each sheet. Browser caching, GPU copies, temporary buffers and allocator overhead are outside the calculation. The comparison sheet stays under docs and is excluded from the build.

Only [the visual registry](src/ui/characterArt.js) changed in runtime code. Both boot styles now queue 35 ordinary sheets, up from 26, and zero guardian sheets. All 22 guardians retain on-demand loading. The original sprite IDs still identify encounters, questions and saves. No changes to vocabulary, rules, rewards, health, save code, other art, audio or version.

## Reproduction and visual review

Run from the repository root with the existing dependencies.

```sh
python -B scripts/meadow_actors.py
npm test
npm run build -- --configLoader native
```

[The CPU script](scripts/meadow_actors.py) uses the existing pet studio, island eye and frame helpers, and trail details. The local run used Python 3.14.6, NumPy 2.5.5, Pillow 13.0.0 and libwebp 1.6.0. It stages the validated bytes before replacing individual files. It needs no external images, services or accounts.

I compared the sprites and the decoded sheet at map and card scale. The bat's swept wings remain visible from the side. The tree has a tall trunk and root feet, while the low berry bush carries red fruit around the crown and sides. The golden striped bee stays distinct from the dark NPC bee. The farm models use a near-level camera to keep hooves aligned. The cat has pointed ears and whiskers, the dog has floppy ears and a tongue, and the pig has a raised snout and curled tail. The duck's broad bill and the horse's long muzzle, mane and hooves carry their silhouettes in profile.

## Checks completed

- Python rendered all nine sheets. Each decoded to RGBA with four distinct frames. All 36 frames had at least five transparent pixels of clearance on every side and a single connected silhouette at alpha above 127. The largest sheet is 50,890 bytes, below 100 KiB. The nine optimized pixel originals matched their source PNGs after premultiplying alpha.
- Node passed **183 of 183 tests**, zero skipped. [Island tests](tests/islandActors.test.js) check IDs, English words, dimensions, alpha, directions, scaling, picture choices and missing sheets or frames. [Scene tests](tests/guardianSheets.test.js) use real asset headers and Phaser frame parsing with simulated rendering. They checked map placement at (264, 312) with size 58, battle placement at (700, 270) with size 250, and unchanged questions, choices, plans and HP through style switches. Picture choices retained size 100. Ordinary forest and farm encounters made zero guardian requests. The existing Canvas and WebGL stub tours covered all 22 guardians.
- Vite 8.2.0 built successfully with the native config loader. The existing large-chunk warning remains for the 1,519.16 kB JS bundle. All 57 character sheets and the nine selected original sprites matched public byte for byte in dist. Compared with the base commit, all 48 prior mappings, frame counts and frame sizes were unchanged.

## Pending

Independent Chrome review, APK and publication remain with the release owner. Check map turns, answer cards and a failed sheet in Chrome. On a physical Android phone, review recognition with a six-year-old at normal scale and measure memory and frame times during repeated map and battle transitions. No browser, phone or child session was run here. No APK, commit, push or deployment was made.

## Independent Dot review

31 Dec 16:21 MSK: independently reproduced all nine sheets; 183 Node tests and native Vite passed. Real isolated Chrome 844x390 in Listen mode: all nine map encounters turn to the player, exact original sprite ID, English word, map position, max fit size, battle question, HP, plan, options and card size preserved through model/pixel toggles. All nine answer cards use the new art; zero guardian requests or page errors. Intentional blocked forest-bat WebP test: normal bounded loader retries, visible pixel fallback on map, battle and answer card, no extra retry loop. Contact sheet and actual battle images reviewed. Android device testing pending.
