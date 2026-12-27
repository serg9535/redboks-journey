"""Create smaller lossless WebP copies, preserving originals and exact RGBA pixels.

Run from game/: python scripts/optimize_assets.py
The generated manifest makes BootScene use a copy only when it is smaller.
"""
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / 'public' / 'assets'


def main():
    manifest = {}
    before = after = count = 0
    for folder in ('backgrounds', 'sprites'):
        for source in sorted((ASSETS / folder).glob('*.png')):
            target = ASSETS / 'optimized' / folder / (source.stem + '.webp')
            target.parent.mkdir(parents=True, exist_ok=True)
            with Image.open(source) as original:
                pixels = original.convert('RGBA')
                pixels.save(target, 'WEBP', lossless=True, exact=True, method=4)
                with Image.open(target) as encoded:
                    if encoded.size != pixels.size or encoded.convert('RGBA').tobytes() != pixels.tobytes():
                        raise RuntimeError(f'Pixel verification failed: {source.name}')
            size = source.stat().st_size
            before += size
            if target.stat().st_size < size:
                manifest[f'{folder}/{source.stem}'] = f'assets/optimized/{folder}/{target.name}'
                after += target.stat().st_size
                count += 1
            else:
                # Only this script's freshly generated candidate is removed.
                target.unlink()
                after += size
    output = ROOT / 'src' / 'data' / 'optimizedAssets.json'
    output.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(json.dumps({'verified_lossless_files': count, 'before_bytes': before, 'after_bytes': after,
                      'saved_bytes': before - after, 'reduction_percent': round((before - after) * 100 / before, 1)}))


if __name__ == '__main__':
    main()
