"""Rebuild P25 with the garden studio and shared playroom packer."""
import argparse
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

from PIL import Image, ImageDraw
from pack_playroom_actors import publish
from shape_profiles import PROFILES

CONTACT = Path('docs/2.5d/actors-p25/contact.webp')
WORDS = dict(shapes_00='circle', shapes_01='square', shapes_02='triangle',
             shapes_03='rectangle', shapes_04='star', shapes_05='heart',
             time_01='watch', time_02='hourglass', time_03='calendar',
             time_04='morning', time_05='afternoon', time_06='evening', time_07='night')


def originals():
    # These six fallback textures are drawn at boot and have no source PNG.
    result = {}
    for sprite, word in WORDS.items():
        if word in PROFILES:
            color, path = PROFILES[word]
            image = Image.new('RGBA',(256,256))
            draw = ImageDraw.Draw(image)
            draw.polygon(path,fill='#'+color)
            draw.line(path+[path[0]],fill='#352443',width=10,joint='curve')
            result[sprite] = image
    return result


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--blender', default='../tools/blender-4.5.18-windows-x64/blender.exe')
    with TemporaryDirectory(dir='.') as tmp:
        subprocess.run([parser.parse_args().blender, '-b', 'docs/2.5d/studio/Redbok-Studio.blend',
                        '--python-exit-code', '1', '-P', 'scripts/classroom_actors.py', '--',
                        str(Path(tmp).resolve()), *WORDS.values()], check=True)
        publish(Path(tmp), WORDS, CONTACT, originals=originals())
