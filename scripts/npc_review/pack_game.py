# Pack reviewed transparent stills, not source Blender scenes, for the game.
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / 'docs/2.5d/npc-review-v01'
OUT = ROOT / 'public/assets/characters-2.5d'
SIZE = 320
POSES = ['front', 'left', 'back', 'right', 'poses/idle', 'poses/listening', 'poses/happy']
CHARACTERS = ['elder', 'merchant', 'rabbit', 'bee', 'butterfly', 'melon', 'forest']

def pack(key):
    count = 4 if key == 'forest' else 7
    frames = [Image.open(SRC / key / (pose + '.png')).convert('RGBA') for pose in POSES[:count]]
    assert all(im.size == (512, 512) and im.getbbox() for im in frames)
    boxes = [im.getchannel('A').getbbox() for im in frames]
    # One square crop for all frames of a character: stable size and foot anchor.
    cx = 256
    left = min(b[0] for b in boxes)
    right = max(b[2] for b in boxes)
    top = min(b[1] for b in boxes)
    bottom = max(b[3] for b in boxes)
    span = max(right-cx, cx-left)*2
    side = max(span,bottom-top)+12
    x = cx-side//2
    y = (top+bottom-side)//2
    atlas = Image.new('RGBA',(SIZE*4,SIZE*(2 if count>4 else 1)))
    for i,im in enumerate(frames):
        frame = im.crop((x,y,x+side,y+side)).resize((SIZE,SIZE),Image.Resampling.LANCZOS)
        assert frame.getchannel('A').getbbox() is not None
        atlas.paste(frame,((i%4)*SIZE,(i//4)*SIZE))
    OUT.mkdir(parents=True,exist_ok=True)
    atlas.save(OUT/(key+'.webp'),format='WEBP',quality=90,method=6,alpha_quality=100)
    print(key, atlas.size, (OUT/(key+'.webp')).stat().st_size)

if __name__ == '__main__':
    for character in CHARACTERS: pack(character)
