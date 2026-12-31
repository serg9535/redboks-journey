# P16 · Guardian sheets on demand · 31 December 2026

Based on Redbok 1.10 at `06b20c86a6007904f37091419a287d2d706b4d5b`. [Boot](src/scenes/BootScene.js) still queues every original boss sprite and all 26 other character models. It now queues **zero of the 22 guardian sheets**, including the forest exception `forest.webp`. No asset or version changed.

## What changed

[World](src/scenes/WorldScene.js) and [Battle](src/scenes/BattleScene.js) reserve their guardian key during preload. Only an actual guardian in model mode initiates a request, at spawn, battle creation or a later style switch. The pixel sprite appears immediately. [Normal painting](src/ui/characterArt.js) selects the current pose on the next update, preserving the existing scale, centre, input and tween rules. The four frames remain 320 × 320. The forest original is 512 × 520 and keeps its original aspect ratio in pixel mode.

[Guardian loading](src/ui/guardianSheets.js) uses an independent Image like the hero style loader. Each game shares a single pending request per key across World and Battle. Scene loader resets and optional arena loads cannot interrupt it. Completion only registers a correctly sized sheet with linear filtering. A result arriving in pixel mode is dropped. A sheet already in use can stay warm through toggles or a same-biome return until the last owner leaves.

Shutdown and destruction release ownership. A same-step restart can claim the existing request or texture before cleanup. Paused and sleeping owners still count. On a different guardian preload or at the end of the game step, unused requests are detached and cancelled and only textures registered by this cache are removed. A stale completion cannot paint a previous scene or replace a new request. An error, wrong dimensions or registration failure leaves the pixel original visible. Retry occurs on the next observed pixel-to-model switch or new scene, without polling the network each frame.

## Counts and memory estimate

The baseline counts come from the P15 boot loop and the exact shipped assets. P16 counts come from [Node scene tests](tests/guardianSheets.test.js) that record loader calls and Image URL assignments, read the requested files and track registered textures. These count application requests, independent of HTTP caching. They do not measure browser transfers.

| Scenario | Guardian sheet requests | Peak registered sheets | Base RGBA equivalent |
| --- | ---: | ---: | ---: |
| P15 boot, either style, all successful | 22 | 22 | 34.375 MiB |
| P16 cold boot, either style | 0 | 0 | 0 MiB |
| P16 pixel-only tour of 22 maps and boss battles | 0 | 0 | 0 MiB |
| P16 model map without a guardian and ordinary fight, cold | 0 | 0 | 0 MiB |
| Model guardian, map to battle, same biome | 1 | 1 | 1.5625 MiB |
| Model tour of all 22 map/battle pairs, then forest again | 23 | 1 | 1.5625 MiB |
| Paused forest map plus simultaneous desert boss battle | 2 | 2 | 3.125 MiB |

One 1280 × 320 × 4 sheet represents 1,638,400 bytes. The 22 WebPs total 1,344,924 encoded bytes and 36,044,800 base RGBA bytes. The 22 selected pixel files total 2,110,198 encoded bytes and remain in boot. Packaging still includes all optional sheets for offline use.

The bound follows from the two guardian consumers in this build, one World and one Battle. With a single active biome the cache holds at most one sheet. Both live scenes can require two different keys. After the last owner leaves, the tests observed zero registered sheets. Any new guardian consumer must participate in ownership before using this cache. Browser cache, cancelled transfers, in-flight decoding, garbage collection, GPU allocation and other textures are outside this estimate.

## Verification

- `npm test` passed all 181 tests with zero skips, including eight new checks. The simulated Canvas and WebGL tours used Phaser 3.90.0 Texture, TextureSource, Frame and sprite-sheet parsing with stubbed rendering and controlled image events. Both tours verified original IDs, positions, fitted sizes, plans, current HP, questions and enabled choices. The simulated WebGL handles were released on exit.
- A pending robots request survived 31 toggles, a battle handoff and a battle restart with one request. Other cases covered rapid changes with late callbacks, a paused owner, shared keys, a foreign replacement, shutdown, game destruction, failed loads and retries. The synthetic storage recorded zero writes or removals in the exercised paths. These tests drive the model flag directly, leaving normal preference saves and journey saves outside the measurement.
- `npm run build -- --configLoader native` succeeded with Vite 8.2.0. The existing large-chunk warning remains at 1,518.85 kB for the JS bundle. All 22 guardian sheets, 22 selected originals and 26 other character sheets in `dist` matched `public` byte for byte.

## Remaining checks

Independent headless Chrome verification with a synthetic profile is pending. Check actual requests, cached keys, visible turns and fallback in both renderers, including throttled loads and a failed WebP. On Android, measure memory and frame times over repeated biome changes and assess the first pixel-to-model swap. No browser, real device, APK, commit, push or deployment was used for this candidate.

## Independent Dot release review

31 Dec 14:12 MSK: 181 Node tests and native Vite passed. Real isolated Chrome WebGL 844x390 tested 22 map and boss battle pairs, then forest revisit; cold model boot 0 requests, pixel encounters 0, 23 requests over 23 model encounters, peak 1 registered guardian, end 0. Existing sprite fallback, HP, question, plans, choices, and display size preserved. Separate actual WebGL and Canvas runs demonstrated pixel cold boot 0, failed forest load stays visible with pixel art without repeat request, next toggle retries successfully, delayed abandoned desert request cannot register stale texture after entering winter, cleanup ends at 0. Actual device GPU memory/FPS not measured. No personal browser profile used.
