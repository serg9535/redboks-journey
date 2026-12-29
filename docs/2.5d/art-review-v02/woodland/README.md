# Redbok — woodland arena art study
## Deliverables
* forest-arena.png: original opaque 960 × 640 Blender render, no baked characters, labels, UI or props belonging to game logic.
* Forest-Arena-v01.blend: editable environment, six collections; 626 named objects with reused meshes, separate terrain/canopy/distant woodland/properties/lighting.
* forest-comparison.png: 2024 × 780 comparison, same existing Redbok/Forest King/sword/sprout assets across both backgrounds, approximate in-game 960×640 positions and mock control layout; NOT a live screenshot. Individual composited studies also saved.
* scripts/art_review_v02/woodland/forest_arena.py: deterministic generator, CPU Cycles 24 samples; compare.py: compositing and current 30% night-tint mock.
## Style and rationale
Oblique orthographic camera with strong layered foreground/backdrop, large rounded clay volumes and subdued olive/sage palette. Open lit central arena makes saturated hero silhouettes, thought bubble/answers and proportions clear. Peripheral mushrooms, ferns, roots and rocks give context without busy detail under text. No game data were changed.
## Suggested implementation after approval
1. Add a single new background option for forest battles ONLY using the existing style selector; preserve exact pixel fallback, current fitSprite and positions. Profile current night tint (30%) on phone; decide whether reducing it to 15–20% is necessary for the new model art instead of changing game logic.
2. Keep WorldScene map grid/contact logic unchanged initially. Build a reusable ground tile palette with oblique visual perspective, transparent clay decorative overlays and separate top/bottom occlusion layers. Test on a tiny forest/village test section, preserving grid coordinates, navigation, signs and pathfinding. Only after clear route readability on 58px NPCs and pinching on a physical Android move to replacing map assets.
3. Save compact opaque WebP for battle backgrounds; keep editable .blend/master PNG separately. Reuse props across biomes but adapt palette/shape language. Do not copy the battle forest scene into WorldScene directly.
## Validation
Blender 4.5.18 CPU render completed and the saved scene was reopened from disk. Verified 960×640 output, orthographic camera, 626 editable scene objects, six collections, no external blend libraries. Both background and comparison visually inspected; natural wood, soft greenery and clear negative space looked consistent with new character art. Comparison is hand-composited: actual Phaser rendering, style-switch integration, physical Android performance and child playtest have not been tested. Source gameplay, public assets, main repo and remote untouched.
