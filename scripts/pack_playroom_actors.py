"""Rebuild P22 with the original studio and the P20 strip and review tools."""
import argparse
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

from pack_frost_actors import OUT, pack, review

CONTACT = Path('docs/2.5d/actors-p22/contact.webp')
WORDS = dict(toys_00='balloon', toys_01='doll', toys_02='kite', toys_04='block',
             toys_05='puzzle', toys_06='drum', clothes_00='hat', clothes_01='shirt',
             clothes_02='dress', clothes_04='socks', clothes_05='coat',
             clothes_06='trousers', clothes_07='skirt')


def publish(folder, words=WORDS, contact=CONTACT, *, originals=None):
    rows, paths = [], []
    for sprite, word in words.items():
        data, frames = pack(folder, word)
        print(sprite, word, len(data), [frame.getbbox() for frame in frames])
        assert 1000 < len(data) <= 60*1024
        assert len({frame.tobytes() for frame in frames}) == 4
        rows.append((sprite, word, frames))
        path = OUT/f"{sprite.split('_')[0]}-{word}.webp"
        (folder/path.name).write_bytes(data)
        paths.append(path)
    review(rows, originals).save(folder/contact.name, lossless=True, method=6)
    contact.parent.mkdir(parents=True, exist_ok=True)
    for path in [*paths, contact]:
        (folder/path.name).replace(path)
    print('Total WebP bytes', sum(p.stat().st_size for p in paths))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--blender', default='../tools/blender-4.5.18-windows-x64/blender.exe')
    with TemporaryDirectory(dir='.') as tmp:
        subprocess.run([parser.parse_args().blender, '-b', 'docs/2.5d/studio/Redbok-Studio.blend',
                        '--python-exit-code', '1', '-P', 'scripts/playroom_actors.py', '--',
                        str(Path(tmp).resolve())], check=True)
        publish(Path(tmp))
