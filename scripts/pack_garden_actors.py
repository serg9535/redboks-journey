"""Rebuild P24 with the original studio and playroom strip and contact sheet tools."""
import argparse
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

from pack_playroom_actors import publish

CONTACT = Path('docs/2.5d/actors-p24/contact.webp')
WORDS = dict(bugs_01='ladybug', bugs_02='bee', bugs_03='grasshopper',
             bugs_04='dragonfly', bugs_05='caterpillar', bugs_06='ant',
             weather_00='sun', weather_02='rain', weather_03='wind',
             weather_04='rainbow', weather_05='lightning')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--blender', default='../tools/blender-4.5.18-windows-x64/blender.exe')
    with TemporaryDirectory(dir='.') as tmp:
        subprocess.run([parser.parse_args().blender, '-b', 'docs/2.5d/studio/Redbok-Studio.blend',
                        '--python-exit-code', '1', '-P', 'scripts/garden_actors.py', '--',
                        str(Path(tmp).resolve()), *WORDS.values()], check=True)
        publish(Path(tmp), WORDS, CONTACT)
