"""Rebuild P23 with the original studio and playroom strip and contact sheet tools."""
import argparse
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

from pack_playroom_actors import publish

CONTACT = Path('docs/2.5d/actors-p23/contact.webp')
WORDS = dict(transport_00='car', transport_01='bus', transport_02='train',
             transport_03='bike', transport_04='boat', transport_06='stop', transport_07='go',
             robots_01='shield', robots_02='wing', robots_03='antenna',
             robots_04='rocket', robots_05='laser')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--blender', default='../tools/blender-4.5.18-windows-x64/blender.exe')
    with TemporaryDirectory(dir='.') as tmp:
        subprocess.run([parser.parse_args().blender, '-b', 'docs/2.5d/studio/Redbok-Studio.blend',
                        '--python-exit-code', '1', '-P', 'scripts/mobility_actors.py', '--',
                        str(Path(tmp).resolve()), *WORDS.values()], check=True)
        publish(Path(tmp), WORDS, CONTACT)
