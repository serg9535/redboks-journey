"""Rebuild desert and cave from the worktree root with Blender, Pillow and numpy."""
import argparse
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

from pack_frost_actors import OUT, pack, review

CONTACT = Path('docs/2.5d/actors-p21/contact.webp')
WORDS = {'desert': ('sand', 'scorpion', 'sun', 'rock', 'cactus', 'wind'),
         'cave': ('rock', 'bat', 'crystal', 'spider', 'troll', 'mole', 'worm')}


def publish(folder):
    rows, paths = [], []
    for biome, words in WORDS.items():
        for i, word in enumerate(words):
            sprite = f'{biome}_{i:02d}'
            model = f'{biome}_rock' if word == 'rock' else word
            data, frames = pack(folder, model)
            print(sprite, word, len(data), [frame.getbbox() for frame in frames])
            assert 1000 < len(data) <= 60*1024
            assert len({frame.tobytes() for frame in frames}) == 4
            rows.append((sprite, word, frames))
            path = OUT/f'{biome}-{word}.webp'
            (folder/path.name).write_bytes(data)
            paths.append(path)
    review(rows).save(folder/CONTACT.name, lossless=True, method=6)
    CONTACT.parent.mkdir(parents=True, exist_ok=True)
    for path in [*paths, CONTACT]:
        (folder/path.name).replace(path)
    print('Total WebP bytes', sum(p.stat().st_size for p in paths))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--blender', default='../tools/blender-4.5.18-windows-x64/blender.exe')
    with TemporaryDirectory(dir='.') as tmp:
        subprocess.run([parser.parse_args().blender, '-b', 'docs/2.5d/studio/Redbok-Studio.blend',
                        '--python-exit-code', '1', '-P', 'scripts/dune_actors.py', '--',
                        str(Path(tmp).resolve())], check=True)
        publish(Path(tmp))
