# Redbok 2.5D art review v02 | 2026-12-29

Review-only, not integrated in the game. Existing gameplay/pixel fallback remains unchanged. Base a8f4bf6; by review completion the approved game had moved forward to f004b6b (APK 1.2, proportional battle weapons). Integrate by copying the approved art and rebasing new scoped changes on current master, do not overwrite BattleScene or native version changes.

- Woodland arena: woodland/forest-comparison.png compares original pixel style with V01, woodland/forest-palette-comparison.png compares V01 and sunnier V02. Recommend V02, start with Forest battle in 2.5D only; preserve existing pixel background, then prototype map layers without changing collision/pathfinding.
- Props/FX: props/comparison.png. Four held fantasy props and three compact effects. Match the already implemented visual size limits: hero 200, held 72–76, projectiles 34–44.
- Vocabulary: vocabulary/comparison.png. Sprout forest_00, Mushroom forest_01 and Leaf forest_04; four directions. Keep vocabulary/gameplay IDs unchanged.

12 editable scenes reopened, 19 transparent prop/character renders and two arena renders checked. Concept sheets are visual mockups, not runtime screenshots. See each directory's README and corresponding build scripts. User review needed before runtime integration; physical Android not tested.
