# Redbok — Art review 02 / held props and small magical effects
Concept art only; no runtime assets, combat state, savegames, or published game modified.

## Review
- comparison.png: current pixel forms, new soft-clay sculpts, actual-size hero/held/FX layout, and enlarged effects.
- reference.png: original pixel contact sheet.
- sword/sword.blend + front.png: rounded moonstone leaf toy, berry grip, honey guard, ornamental leaf veins. Pixel identity: item_sword, effect uses same prop.
- crystal-wand/crystal-wand.blend + front.png: amethyst handle and mint crystal bloom, purely fantasy ornament. Pixel identity: item_crystal_gun. Keep existing vocabulary/identifiers until design is approved; the wand proposal is a visual-only reinterpretation.
- breeze-charm/breeze-charm.blend + front.png: red/gold handle, fern cradle, blue cloud; wind visual. Pixel identity: item_blower.
- berry-charm/berry-charm.blend + front.png: bark-shaped twig, rounded berries and leaves. Pixel identity: item_berry_gun.
- fx-crystal, fx-wind and fx-berry: editable .blend and transparent front.png in each folder, mapped as visual concepts to fx_crystal, fx_wind, fx_berry. No mechanism, combat logic, collision or projectile behaviour is represented.
- item_tornado_gun/fx_tornado and all non-forest items remain unchanged; not reviewed here.

Suggested placement follows the separate tested battle sizing rule: hero nominal 200 px, held item 72 px (hero) / 76 px (boss), small effects 34 px / large wind 44 px. The contact sheet deliberately uses the full render square, like existing fitSprite, rather than enlarging after alpha cropping. If later packing runtime cells, trim consistently with ~10% transparent safety margin and recheck held-item readability, orientation and anchors in both visual modes. Weapon timing and hit logic should not change.

## Reproduce from repository worktree
Run local portable Blender 4.5.18 with:
- -b --python-exit-code 1 -P scripts/art_review_v02/props/build_props.py
- -b --python-exit-code 1 -P scripts/art_review_v02/props/build_fx.py

Then run python scripts/art_review_v02/props/review_sheets.py. The script also makes the vocabulary comparison. Source references are existing user-project sprites and approved hero renders. All newly sculpted parts use the same local studio/Clay utilities as the approved NPC models.

## Verification
All 7 compressed editable .blend files were saved, reopened before rendering, checked for linked external libraries (none), camera/materials and transparent scene settings. 7 distinct PNG renders exactly 512 x 512 RGBA, alpha extrema 0 and 255, minimum transparent bounding margin 62 px. Enlarged and actual-size comparisons visually inspected; no clipping observed. Render logs in this folder are local verification evidence. No physical mobile/game integration tested because this is an approval-only art review.
