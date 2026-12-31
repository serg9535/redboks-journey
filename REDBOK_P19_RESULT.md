# P19 — Load compact vocabulary models on demand

31 December 2026 · Base `549f5e1efbc1695f5468c7a9ad394d936e5ca8a3`

[BootScene](src/scenes/BootScene.js) queues **13 ordinary character sheets instead of 45** in either style. All 32 compact four-direction strips now load on demand, including the 19 P17/P18 additions. All original sprites remain available from Boot. The 13 eager sheets cover six NPCs, three earlier forest characters, the teacher and three pets. The [P16 guardian loader](src/ui/guardianSheets.js) and its 22 sheets are unchanged.

## Cold boot

Counts cover character sheets through Boot, before World places its first actor. Each row represents a fresh game. The baseline uses BootScene and characterArt read directly from the base commit. The candidate runs Boot preload and create with the transition to World stubbed. Both use the shipped file headers and Phaser sheet parsing for successful registrations.

| Build and style | Ordinary requests | Ordinary registered | Compact requests / registered | Guardian requests / registered | Ordinary encoded bytes | Ordinary base RGBA bytes | MiB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Base pixel | 45 | 45 | 32 / 32 | 0 / 0 | 2,487,616 | 53,133,312 | 50.671875 |
| Base model | 45 | 45 | 32 / 32 | 0 / 0 | 2,487,616 | 53,133,312 | 50.671875 |
| P19 pixel | 13 | 13 | 0 / 0 | 0 / 0 | 1,116,926 | 27,443,200 | 26.171875 |
| P19 model | 13 | 13 | 0 / 0 | 0 / 0 | 1,116,926 | 27,443,200 | 26.171875 |

Compact counts are included in ordinary counts. Each strip represents 896 × 224 × 4 = 802,816 bytes for one decoded RGBA copy. P19 defers 1,370,690 encoded bytes and **25,690,112 base RGBA bytes (24.5 MiB)**. The eager estimate includes the full six 1280 × 640 NPC sheets, four 1280 × 320 sheets and three 640 × 160 pet sheets.

These are application requests recorded at `load.spritesheet` and `Image.src` in Node fixtures. HTTP caching, transfers, decode time, device memory, GPU copies, mipmaps, temporary buffers and frame times were not measured. The table excludes original sprites and other game assets.

## Demand and retention

Each scenario below starts with zero compact sheets. Counts are cumulative within a scenario and exclude the 13 eager sheets.

| Scenario | Compact requests | Compact registered at end |
| --- | ---: | ---: |
| Pixel-only tour of all five Collection pages | 0 | 0 |
| Model ocean map with six placed words, then ordinary shark battle | 6 | 6 |
| Three Matching pictures shared with the first Collection page | 11 | 11 |
| All 32 words through map, Listen battle, answer cards and toggles | 32 | 32 |
| Presentation advances from shark to jellyfish before either finishes | 2 | 1 |
| One word with network, dimension and parser failures, then another failed retry and a fresh battle | 5 | 1 |

**No eviction of successfully registered compact sheets.** A paused World can coexist with overlays, hidden cards and tween targets. I chose to retain textures for the game lifetime because I could not verify safe eviction across all such references. Touring the full collection can bring the ordinary total back to 45 sheets and 50.671875 MiB base RGBA. A model map can begin requests immediately after Boot, including for placed words outside the camera. All optional files remain packaged for offline play.

## Rendering and lifecycle

- [Character art](src/ui/characterArt.js) keeps the original sprite ID and returns the pixel picture immediately when a model is unavailable. [Vocabulary loading](src/ui/vocabularySheets.js) shares an independent Image per pending key per game, validates dimensions and applies linear filtering. A failed key stays suppressed in that scene until an observed style change or a new scene requests it.
- A completion checks current users before registering. Abandoned downloads may finish in transit. A new scene can adopt the same in-flight request. Obsolete results and completions in pixel mode are discarded. Image destruction, scene shutdown and game destruction remove bindings.
- Static pictures refresh on scene postupdate after a load or style change. A paused or sleeping scene refreshes when it runs again. Rebinding replaces the previous word and pose. A texture swap rescales the same image using the current fitted size. Numeric scale tweens finish before swapping. Presentation stops the previous pop on rapid navigation and Memory computes emphasis from the current frame dimensions.
- Audited World placement and turns, Dialogue, Battle monsters, summons and answer cards, Presentation, both Matching layouts, Collection, Inventory, Whack, Rhythm, Fruits, Logic, Memory, Mail, Talk, Workshop, Chest and Shop. The battle bubble requests art when a word round assigns its picture. Existing direct pixel or story art paths stay as before, including Whack and Fruits target panels, Workshop counting apples, Phrase, Time, StoryBook, WordQuest and Mail parcels. No other runtime code looks up compact sheet keys directly.
- No edits to art, learning rules, saves, HP, choices, version or packaging configuration.

## Verification

- `npm test` passed **198/198**, zero skipped. [Scene checks](tests/vocabularySheets.test.js) use [synthetic images and renderers](tests/helpers/characterSheets.mjs) with real Phaser 3.90 Texture, TextureSource, frame parsing, size and tween code. Canvas and WebGL stubs both exercised all 32 words and the existing 22-guardian tour. Map, battle and answer images kept sizes 58, 250 and 100. Questions, original IDs, enabled choices, plans and HP stayed stable. Presentation produced only the two expected lesson saves during two explicit page displays.
- Covered rapid answer reuse, Whack and Rhythm, hidden transforms, current direction, delayed scale tweens, Memory, Collection silhouettes, a paused Matching selection, pixel completion, late callbacks, restart, shutdown and teardown. Each simulated failure stayed on pixels for 60 updates without another request.
- `tests/test_tide_actors.py` passed using the bundled Python with `-I -B`. No dependencies were installed. `npm run build -- --configLoader native` passed with Vite 8.2.0. The existing large-chunk warning remains for the 1,522.21 kB JS bundle. All 67 sheets and 67 selected originals in dist matched public byte for byte.
- Independent Chrome checks and release remain with the release owner. Check cold request boundaries, delayed and blocked loads across transitions, static cards, visible turns and scale changes. Android memory, FPS and first-swap appearance still need device verification. No browser, APK, commit, push or deployment was run here.

## Independent release verification
Real isolated headless Chrome 844x390: cold pixel requested exactly 13 eager strips and zero optional/guardians; cold model requested the same 13 plus four forest vocabulary strips placed by World. Delayed Presentation shark was abandoned and never registered; jellyfish appeared at 220px after current pop. Matching three cards preserved 100px size and failed octopus stayed on pixels with one request. Collection bat silhouette remained alpha .75 and fitted size 72. All ten P18 map/battle/answer cards loaded successfully, direction frame 3, pixel/model toggles preserved exact combat and card size; no page errors or guardian requests. Independent Node 198 checks and Vite passed. Physical device performance remains unmeasured.