"""Integrate transparent ImageGen atlases; preserve originals under raw/expansion.

Run from game/: python scripts/slice_expansion.py [biome ...]
"""
import json
import shutil
import sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
manifest = json.loads((ROOT / 'scripts/expansion_art.json').read_text(encoding='utf-8'))
for key in sys.argv[1:] or manifest:
    spec = manifest[key]
    source = Path(spec['source'])
    raw = ROOT / 'raw/expansion' / f'{key}.png'
    raw.parent.mkdir(parents=True, exist_ok=True)
    if source.exists():
        shutil.copy2(source, raw)
    atlas = Image.open(raw).convert('RGBA')
    cols, rows = spec['columns'], spec['rows']
    y_edges = spec.get('y_edges', [round(r * atlas.height / rows) for r in range(rows + 1)])
    for i in range(cols * rows):
        name = spec['keys'][i] if 'keys' in spec else f'{key}_{i:02}'
        if name is None:
            continue
        c, r = i % cols, i // cols
        tile = atlas.crop((round(c * atlas.width / cols), y_edges[r],
                           round((c + 1) * atlas.width / cols), y_edges[r + 1]))
        if spec.get('kind') == 'background':
            tile.resize((512, 512), Image.Resampling.NEAREST).save(
                ROOT / 'public/assets/backgrounds' / f'background_{name}.png')
            continue
        box = tile.getchannel('A').getbbox()
        if not box:
            raise ValueError(f'Empty sprite: {key} {i}')
        tile = tile.crop(box)
        tile.thumbnail((240, 240), Image.Resampling.LANCZOS)
        output = Image.new('RGBA', (256, 256))
        output.alpha_composite(tile, ((256 - tile.width) // 2, (256 - tile.height) // 2))
        output.save(ROOT / 'public/assets/sprites' / f'{name}.png')
    print(f'{key}: {sum(name is not None for name in spec.get("keys", range(cols * rows)))} textures')
