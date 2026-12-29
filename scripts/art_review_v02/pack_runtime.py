# Use exactly the approved V02 background and model renders. Preserve source files.
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
ART = ROOT / 'docs/2.5d/art-review-v02'
ASSETS = ROOT / 'public/assets'
SIZE = 320
VOCAB = {'sprout':'forest_00', 'mushroom':'forest_01', 'leaf':'forest_04'}
PROPS = ['sword','crystal-wand','breeze-charm','berry-charm','fx-crystal','fx-wind','fx-berry']

def output(im, path, quality=91):
    path.parent.mkdir(parents=True,exist_ok=True)
    im.save(path,format='WEBP',quality=quality,method=4,alpha_quality=100)
    print(path.name,im.size,path.stat().st_size)

def checked(path):
    im=Image.open(path).convert('RGBA')
    assert im.size==(512,512) and im.getchannel('A').getextrema()==(0,255), path
    return im

for name,key in VOCAB.items():
    sheet=Image.new('RGBA',(SIZE*4,SIZE))
    for i,pose in enumerate(('front','left','back','right')):
        im=checked(ART/'vocabulary'/key/(pose+'.png'))
        sheet.paste(im.resize((SIZE,SIZE),Image.Resampling.LANCZOS),(i*SIZE,0))
    output(sheet,ASSETS/'characters-2.5d'/(name+'.webp'))
for name in PROPS:
    im=checked(ART/'props'/name/'front.png')
    output(im.resize((SIZE,SIZE),Image.Resampling.LANCZOS),ASSETS/'props-2.5d'/(name+'.webp'))
arena=Image.open(ART/'woodland/forest-arena-v02.png').convert('RGB')
assert arena.size==(960,640)
output(arena,ASSETS/'arena-2.5d/forest-v02.webp',94)
