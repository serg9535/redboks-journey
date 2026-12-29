"""Print studies only. python -B scripts/arena_studies.py [batch number]"""
import json
import subprocess
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from arena_studio import ASSETS, BATCHES, OUT, RESAMPLE

DOC = Path('docs/2.5d/arenas-p11')
RAW = Path('raw/p11')
DATA = json.loads(subprocess.check_output(['node','--input-type=module','-e',"""
import { BIOMES } from './src/data/vocab.js';
import { CHARACTER_MODELS } from './src/ui/characterArt.js';
console.log(JSON.stringify({biomes:BIOMES,models:CHARACTER_MODELS}));
"""]))
MOTION = json.loads(Path('src/data/redbokMotion.json').read_text(encoding='utf8'))
INK, CREAM = '#2d1e3e', '#fff6e0'


def font(n):
    return ImageFont.truetype('arialbd.ttf',n)


def fit(img,w):
    return img.resize(tuple(round(i*w/max(img.size)) for i in img.size),RESAMPLE)


def sprite(entry):
    key = entry['sprite']
    if key in DATA['models']:
        strip = Image.open(ASSETS/'characters-2.5d'/(DATA['models'][key]+'.webp'))
        return strip.crop((0,0,strip.height,strip.height)).convert('RGBA')
    if 'quantity' in entry or 'shape' in entry:
        # Stand-ins for the canvas-only number and circle textures.
        img = Image.new('RGBA',(256,256))
        d = ImageDraw.Draw(img)
        if 'quantity' in entry:
            n = entry['quantity']
            d.rounded_rectangle((16,12,240,244),35,'#fff1ce','#352443',10)
            d.text((128,91),str(n),'#9c4772',font(110),anchor='mm')
            for i in range(n):
                x,y = 48+i%5*40,176+i//5*38
                d.ellipse((x-12,y-12,x+12,y+12),'#4b9ba3')
        else:
            assert entry['shape']=='circle'
            d.ellipse((38,38,218,218),'#f6bb51','#352443',10)
        return img
    return Image.open(ASSETS/'sprites'/(key+'.png')).convert('RGBA')


def study(key):
    file = OUT/('forest-v02.webp' if key=='forest' else key+'-v01.webp')
    img = Image.open(file).convert('RGB')
    assert img.size == (960,640)
    img = Image.blend(img,Image.new('RGB',img.size,'#1b1530'),.18)
    d = ImageDraw.Draw(img,'RGBA')

    def paste(art,x,y):
        img.paste(art,(round(x-art.width/2),round(y-art.height/2)),art)

    def panel(x,y,w,h,caption):
        d.rounded_rectangle((x-w/2,y-h/2,x+w/2,y+h/2),16,CREAM,INK,4)
        d.text((x,y),caption,INK,font(23),anchor='mm')

    words = DATA['biomes'][key]['words']
    models = [e for e in words if e['sprite'] in DATA['models']]
    target = next((e for e in models if DATA['models'][e['sprite']].startswith('keepsake-')),
                  models[0] if models else words[0])
    for x,w,h in [(250,170,40),(700,220,50)]:
        d.ellipse((x-w/2,385-h/2,x+w/2,385+h/2),(0,0,0,77))
    size = MOTION['size']
    hero = Image.open(ASSETS/'redbok-v02.webp').crop((0,0,size,size)).convert('RGBA')
    hero = fit(hero,200*MOTION['field']/MOTION['baseField'])
    paste(hero,250,385-(MOTION['floor']-.5)*hero.height)
    sword = Image.open(ASSETS/'props-2.5d/sword.webp').convert('RGBA')
    paste(fit(sword,72).rotate(-15,expand=True),330,338)
    paste(fit(sprite(target),250),700,270)
    for x,y,c in [(250,425,'#e8553e'),(700,92,'#ffc93c')]:
        for dx in (-27,0,27):
            d.ellipse((x+dx-10,y-10,x+dx+10,y+10),c,INK,3)
    panel(480,39,520,50,'Choose the word')
    d.rounded_rectangle((290,80,610,94),7,'#93cb65',INK,2)
    choices = [e['word'] for e in words if e!=target][:3]
    choices.insert(1,target['word'])
    for j,word in enumerate(choices):
        panel(132+232*j,576,210,60,word)
    # Cyan outlines mark alternatives, not extra controls in the game.
    guide = (21,132,161,146)
    d.ellipse((398,118,562,282),outline=guide,width=3)
    for x in (240,400,560,720):
        d.rounded_rectangle((x-65,486,x+65,616),18,outline=guide,width=3)
    for y in (150,234,318,402):
        d.rounded_rectangle((20,y-36,92,y+36),12,outline=guide,width=3)
    img.save(RAW/(key+'.png'))
    return img.resize((519,346),RESAMPLE)


def compose(n):
    page = Image.new('RGB',(1086,1544),'#20192e')
    d = ImageDraw.Draw(page)
    for i,key in enumerate([f.__name__ for f in BATCHES[n-1]]+['forest']):
        x,y = 16+(i%2)*535,10+(i//2)*384
        label = 'forest / v02 reference' if key=='forest' else key
        d.text((x,y),label.upper(),'#ffe9b8',font(15))
        d.text((x+519,y),'519 x 346   /   FIT   /   layout study','#b6bdd5',font(14),anchor='ra')
        page.paste(study(key),(x,y+23))
    page.save(DOC/f'batch-{n}.webp',quality=92,method=6)
    Image.open(DOC/f'batch-{n}.webp').save(RAW/f'batch-{n}.png')


if __name__ == '__main__':
    RAW.mkdir(parents=True,exist_ok=True)
    DOC.mkdir(parents=True,exist_ok=True)
    for number in sys.argv[1:] or range(1,len(BATCHES)+1):
        compose(int(number))
