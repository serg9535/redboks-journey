# P15 · Directional art for all 22 guardians · 2026-12-31

P15 adds seven clay figures to isolated P14 baseline `4c5ecf39a4ecc7145b9996d2ebb82a89dd1718de`. The [contact sheet](docs/2.5d/guardians-p15/contact.webp) compares the original sprites with the new figures. The second column uses the 260 px battle size on each arena background. The last column shows 82 px map frames in front, left, back and right order, read across each row.

| Original ID | Identifying details | WebP bytes |
| --- | --- | ---: |
| `boss_feelings` | Raised hands, pastel curls and four sparkles | 64,044 |
| `boss_body` | Waving teddy doctor, head mirror and stethoscope | 60,166 |
| `boss_numbers` | Crowned owl, ermine cape and five rows of abacus beads | 78,624 |
| `boss_weather` | Purple cloud, peaked brows, sun, lightning and drops | 66,328 |
| `boss_bugs` | Stag beetle, leaf mantle, ruby and spotted wing cases | 64,814 |
| `boss_time` | Smiling clock with a brass bezel and rear winding key | 67,862 |
| `boss_shapes` | Square face, blue triangular shoulders and gold star | 65,390 |

## Reproduce

From this worktree root, use the [P15 source](scripts/guardian_models_p15.py) with the existing [P13 studio helpers](scripts/guardian_models.py) and [P14 rounded boxes](scripts/guardian_models_p14.py). This run used Python 3.14.6, NumPy 2.5.5, Pillow 13.0.0 and Arial Bold for review labels. No external generation service or installation is required in this workspace.

```powershell
python -B scripts/guardian_models_p15.py
npm test
npm run build -- --configLoader native
```

The script stages all seven sheets and the contact sheet under `raw/p15/`, decodes and checks them, then replaces each destination with a completed file. The game loads only the 1280 × 320 transparent WebPs in `public/assets/characters-2.5d/`. Each has four 320 px square frames at the P13 camera angles of 0°, −62°, 180° and 62°. The seven sheets total 467,228 bytes. Their base decoded RGBA data adds 10.94 MiB before any runtime overhead.

## Verification

- The full Python render exited successfully. Each of the 28 new frames had transparent and opaque pixels and at least five pixels of clear margin. Every sheet stayed below 100 KiB. I inspected the final decoded contact sheet at the map and battle sizes. Small details such as the doctor's pens and individual beads are easiest to see in battle.
- All 173 Node tests passed with no skips. [Guardian tests](tests/guardianArt.test.js) check the exact 22 IDs, the existing `forest` exception, frame selection, missing textures and frames, and size and position through turns and toggles. The scene tests use empty synthetic storage, check the configured phase sequence and reduced HP, and observe no save writes.
- [The model mapping](src/ui/characterArt.js) is the only runtime source change. Pixel originals, boss plans, learning logic, rewards, saves, the renderer and version files are unchanged from P14.
- Vite 8.2.0 built successfully with the native config loader. The default loader hit `EPERM` while writing a temporary config through the shared `node_modules` junction. The build still warns about the 1,517.20 kB JavaScript chunk. I decoded all 22 guardian sheets, checked four distinct alpha masks per sheet, and compared the built copies of all 22 sheets and 22 selected pixel assets byte for byte with their sources. No empty files were found in `dist/assets/`.

## Release checks still open

The contact sheet uses static composites. The independent browser run with a synthetic profile and physical Android checks remain separate. Verify map turns and battle toggles in Chrome, then check readability and texture memory on a target phone during the combined release. No APK, version change, publication, commit or push was made here.

## Independent Dot release review

31 Dec 13:43 MSK: reproduced the seven sheets from source; 173 Node tests and native Vite build passed. Independently verified all seven real map and battle scenes in headless Chrome 844x390, with pixel fallback, identical battle plan, question, HP, choices, and bounds; no page or asset errors. Contact sheet and actual battle images inspected. Physical Android test is pending.
