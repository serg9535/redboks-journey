# Redbok 2.5D art review v02 | 2026-12-29

Approved by Sergey on 29 December 2026: sunny V02 and all new models. Integrated on top of f004b6b (proportional weapons); existing gameplay, IDs and pixel fallback remain unchanged. V01 is retained as a review reference only. Runtime WebP assets are packed by scripts/art_review_v02/pack_runtime.py.

- Woodland arena: woodland/forest-comparison.png compares original pixel style with V01, woodland/forest-palette-comparison.png compares V01 and sunnier V02. Recommend V02, start with Forest battle in 2.5D only; preserve existing pixel background, then prototype map layers without changing collision/pathfinding.
- Props/FX: props/comparison.png. Four held fantasy props and three compact effects. Match the already implemented visual size limits: hero 200, held 72–76, projectiles 34–44.
- Vocabulary: vocabulary/comparison.png. Sprout forest_00, Mushroom forest_01 and Leaf forest_04; four directions. Keep vocabulary/gameplay IDs unchanged.

12 editable scenes reopened, 19 transparent prop/character renders and two arena renders checked. Concept sheets are visual mockups, not runtime screenshots. See each directory's README and corresponding build scripts. 62 Node tests and mobile-size Chrome passed: matched V02/pixel Forest King battle, normal sprout encounter, all arsenal rounds, word cards/collection, unchanged HP/timer, and production assets. Physical Android play is still unverified.
