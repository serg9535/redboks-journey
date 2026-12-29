# Redbok · Character studies 01

Local art review on Android/web baseline `013c1af`. Open [the contact sheet](contact.png) or a character comparison below. No changes to the game, sprite catalogue or earlier Blender scenes.

| Character | Source sprite | Editable scene | Review |
| --- | --- | --- | --- |
| Старейшина Мосс | [npc_elder](../../../public/assets/sprites/npc_elder.png) | [Elder](elder/Elder-v01.blend) | [Stone horns, moss crown and moustache](elder/comparison.png) |
| Торговец Пузырь | [npc_merchant](../../../public/assets/sprites/npc_merchant.png) | [Merchant](merchant/Merchant-v01.blend) | [Blue enamel, red bands and a shop star on the back](merchant/comparison.png) |
| Кролик Клевер | [npc_rabbit](../../../public/assets/sprites/npc_rabbit.png) | [Rabbit](rabbit/Rabbit-v01.blend) | [Cupped rose ears, forked smile and puff tail](rabbit/comparison.png) |
| Пчёлка Жужа | [npc_bee](../../../public/assets/sprites/npc_bee.png) | [Bee](bee/Bee-v01.blend) | [Honey feelers, cream mask and veined wings](bee/comparison.png) |
| Бабочка Искра | [npc_butterfly](../../../public/assets/sprites/npc_butterfly.png) | [Butterfly](butterfly/Butterfly-v01.blend) | [Aqua body and double-sided mosaic wings](butterfly/comparison.png) |
| Огородник Дыня | [npc_melon](../../../public/assets/sprites/npc_melon.png) | [Melon](melon/Melon-v01.blend) | [Tomato, striped melon, cucumber arms and cabbage feet](melon/comparison.png) |
| Лесной Король | [boss_forest](../../../public/assets/sprites/boss_forest.png) | [Forest](forest/Forest-v01.blend) | [Boss concept with oak grain, amber eyes and a mushroom grove](forest/comparison.png) |

Each listed folder contains an editable Blender scene, four 512 × 512 RGBA PNGs and a comparison. The original sprite appears first. Left and right describe the direction the character faces **on screen**. The map strips fit the whole image into the default 58 px NPC or 78 px boss box from [WorldScene.js](../../../src/scenes/WorldScene.js) and [theme.js](../../../src/ui/theme.js). The last stamp on each strip shows the front silhouette. View at 100% to judge size. English titles are working labels. The Russian names are from [npcs.js](../../../src/data/npcs.js) and [bosses.js](../../../src/data/bosses.js).

## Expressions

Open the separate pose files for [Elder](elder/poses/Elder-poses-v01.blend), [Merchant](merchant/poses/Merchant-poses-v01.blend), [Rabbit](rabbit/poses/Rabbit-poses-v01.blend), [Bee](bee/poses/Bee-poses-v01.blend), [Butterfly](butterfly/poses/Butterfly-poses-v01.blend) or [Melon](melon/poses/Melon-poses-v01.blend). Scrub to frame 1 for idle, 2 for listening and 3 for happy. Each frame has a corresponding PNG in the same folder. The three key poses use object rotations and visibility changes. They are intended as separate stills. Forest King has a turnaround only.

## Rebuild or check

Run in PowerShell from the worktree root with the project's portable Blender 4.5.18 and Python with Pillow. Pick a fresh output directory for each build. Use the character folder name as the key.

```powershell
$blender = '../tools/blender-4.5.18-windows-x64/blender.exe'
$key = 'elder'
$out = "raw/rebuild-01/$key"
& $blender -b --factory-startup --python-exit-code 1 -P scripts/npc_review/build.py -- $key --output $out
python scripts/npc_review/check.py $out $key
if ($key -ne 'forest') {
    & $blender -b --factory-startup --python-exit-code 1 -P scripts/npc_review/poses.py -- $key --source $out --output "$out/poses"
}
python scripts/npc_review/check.py raw/rebuild-01
```

Repeat with `merchant`, `rabbit`, `bee`, `butterfly`, `melon` and `forest` to populate the full sheet. For a read-only scene check use the following command. It also checks the pose file when present.

```powershell
& $blender -b --factory-startup --python-exit-code 1 -P scripts/npc_review/build.py -- $key --output "docs/2.5d/npc-review-v01/$key" --check-only
```

## Art and verification

All geometry was made here from the project's sprite designs. Side and rear details are interpretations. The [scripts](../../../scripts/npc_review/) use the original Redbok mesh and pigment helpers, Teacher Leaf's orthographic camera (2.25 units, 8°) and three area lights. Standard colour management, soft ambient fill and matte surfaces keep the colours close to the hero. There is no floor or baked map shadow. Rotate the named root around Z to turn the character. The front faces −Y.

The builder saves, reopens and checks the scene, its component parents, camera, lights and render settings before rendering the four directions from that file. The Pillow check measures nonzero alpha bounds, requires a clear margin of at least 10 px, compares heights and opposite-view coverage, and checks for duplicate views. The sheet command checks the comparisons and writes `contact.png`. Sheet typography uses local Windows fonts.

On 29 December 2026 all **13 saved scenes** reopened successfully in Blender background mode, including the six pose files with their expression switches. All **28 directional and 18 pose renders** were inspected at full size. The smallest transparent margin measured 11 px. The largest within-character height difference across directions was 34 px for Butterfly. The wings and feet project differently under the elevated camera. The light and dark previews show the effect at map scale. Fine details such as toe grooves, pollen and leaf veins are primarily visible in close-ups.

Design approved on 29 December 2026. Runtime integration lives in the optional 2.5D style: seven characters on the map, portraits in dialogue and Forest King in battle. Pixel sprites are unchanged; the original Blender files remain the editable source. Six characters use still expressions (idle, listening, happy). Use scripts/npc_review/pack_game.py for the seven WebP sheets. Mobile-sized Chrome verified styles, portrait expressions, map directions, battle health, and no page errors. Physical Android play and child recognition remain unverified.
