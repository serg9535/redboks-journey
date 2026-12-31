"""Run from the worktree root with Python, Pillow, numpy and Blender 4.5 LTS."""
import argparse
from io import BytesIO
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

import numpy as np
from PIL import Image
from island_actors import OUT, SIZE
from meadow_actors import review

CONTACT = Path('docs/2.5d/actors-p20/contact.webp')
WORDS = dict(winter_00='snowman', winter_01='penguin', winter_02='snowflake',
             winter_03='bear', winter_04='ice', winter_05='fox',
             home_00='ball', home_01='cup', home_02='bed', home_05='chair')


def pack(folder, name):
    frames = []
    for i in range(4):
        with Image.open(folder/f'{name}-{i}.png') as source:
            x,y,r,b = source.getbbox()
            assert min(x,y,source.width-r,source.height-b) >= 2, (name,i,source.getbbox())
            frames.append(source.crop((x,y,r,b)))
    # Fit the whole turn at one scale, then add the island actors' cocoa edge.
    ratio = 398/max(max(f.size) for f in frames)
    strip = Image.new('RGBA',(SIZE*4,SIZE))
    for i,f in enumerate(frames):
        art = Image.new('RGBA',(SIZE*2,SIZE*2))
        thumb = f.resize(tuple(round(d*ratio) for d in f.size),Image.Resampling.LANCZOS)
        art.paste(thumb,(SIZE-thumb.width//2,SIZE-thumb.height//2))
        edge = Image.new('RGBA',art.size,'#633843')
        # Separable 9x9 maximum filter. The clear margin exceeds the radius.
        alpha = np.asarray(art.getchannel('A'))
        for axis in (0,1):
            alpha = np.maximum.reduce([np.roll(alpha,i,axis) for i in range(-4,5)])
        edge.putalpha(Image.fromarray(alpha))
        edge.alpha_composite(art)
        strip.paste(edge.resize((SIZE,SIZE),Image.Resampling.LANCZOS),(i*SIZE,0))
    data = BytesIO()
    strip.save(data,'WEBP',method=6,quality=95)
    data.seek(0)
    decoded = Image.open(data).convert('RGBA')
    return data.getvalue(), [decoded.crop((i*SIZE,0,(i+1)*SIZE,SIZE)) for i in range(4)]


def build(folder, blender):
    subprocess.run([blender,'-b','docs/2.5d/studio/Redbok-Studio.blend','--python-exit-code','1',
                    '-P','scripts/frost_actors.py','--',str(folder.resolve())],check=True)
    rows, paths = [], []
    for sprite,name in WORDS.items():
        data,frames = pack(folder,name)
        print(sprite,name,len(data),[f.getbbox() for f in frames])
        assert 1000 < len(data) <= 60*1024
        assert len({f.tobytes() for f in frames}) == 4
        rows.append((sprite,name,frames))
        path = OUT/f"{sprite.split('_')[0]}-{name}.webp"
        (folder/path.name).write_bytes(data)
        paths.append(path)
    review(rows).save(folder/CONTACT.name,lossless=True,method=6)
    CONTACT.parent.mkdir(parents=True,exist_ok=True)
    for path in [*paths,CONTACT]:
        (folder/path.name).replace(path)
    print('Total WebP bytes',sum(p.stat().st_size for p in paths))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--blender',default='../tools/blender-4.5.18-windows-x64/blender.exe')
    with TemporaryDirectory(dir='.') as tmp:
        build(Path(tmp),parser.parse_args().blender)
