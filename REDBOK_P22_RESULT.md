# Redbok P22 — playroom and clothes

Base 5613160816793f6784d3e86c541002eb621ddcea (local APK 1.15, web not published). 31 Dec 2026.

13 procedural original Blender character strips, transparent 896x224 (4 × 224), total 518198 encoded bytes (one decoded RGBA copy 10436608 bytes). Complete toys and clothes lists, prior teddy bear, wind-up robot and shoes unchanged. Toy IDs 00 balloon, 01 doll, 02 kite, 04 block, 05 puzzle, 06 drum. Clothing IDs 00 hat, 01 shirt, 02 dress, 04 socks, 05 coat, 06 trousers, 07 skirt. See docs/2.5d/actors-p22/contact.webp. Source scripts/playroom_actors.py and scripts/pack_playroom_actors.py, reproducible from existing Blender studio. Revised hat brim and flared skirt after silhouette checks flagged hat/skirt then coat/skirt. Final contact sheet and actual skirt battle screenshot reviewed; distinct at map/answer size.

Character registry 103 entries, 68 compact vocabulary strips lazy-loaded, 13 eager, 22 guardians unchanged. No pixel art, word, question, HP, choice, difficulty, saves or gameplay changes. Test build changes Android version only.
- 5/5 Python tests, including connected silhouettes, four distinct views, margins, exact original optimized pixel images and >300 differing silhouette pixels at 58px.
- 206/206 Node tests and native Vite build. Git diff --check passed.
- Independent actual isolated Chrome 844x390: all 13 model map/battle/answer cards, exact original word, facing, plan, HP, choices, stable size and pixel toggle; no guardian requests/page errors. Blocked balloon: visible pixel fallback on map, battle and answer, one request per scene, no retry loop. Cold model/pixel 13 eager, zero compact in pixel, model initial forest four; delayed Presentation kite correct, Matching blocked block pixel and others 100px, Collection alpha .75. QA raw/qa-p22-map.cjs, raw/qa-p22-fallback.cjs, raw/qa-p22-static.cjs (local, ignored).
- Codex had stopped for approval at Chrome CLI, root completed independent rendering and checks without replay; physical Android child/recognition, GPU memory/FPS remain unverified. No external assets, no public push, no change master, no Pages deployment.
