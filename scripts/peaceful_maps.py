"""Hand-painted primitives over deterministic turf. Run from game/ with Python, Pillow, numpy, Node."""
import json
import math
import random
import subprocess
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

S = 3
ROOT = Path('public/assets')
DOC = Path('docs/2.5d/peaceful-v01')
DOC.mkdir(exist_ok=True)
maps = json.loads(subprocess.check_output([
    'node', '--input-type=module', '-e',
    "import {MAPS} from './src/data/maps.js';console.log(JSON.stringify(MAPS))"
]))


def rect(x, y, w, h, color, radius=2):
    draw.rounded_rectangle((x*S, y*S, (x+w)*S, (y+h)*S), radius*S, fill='#'+color)


def oval(x, y, a, b, color):
    draw.ellipse(((x-a)*S, (y-b)*S, (x+a)*S, (y+b)*S), fill='#'+color)


def line(points, color, size=1):
    draw.line([(x*S, y*S) for x, y in points], '#'+color, round(size*S), joint='curve')


def triangle(x, y, w, h, color):
    draw.polygon([((x-w)*S, y*S), ((x+w)*S, y*S), (x*S, (y+h)*S)], '#'+color)


def cluster(x, y, r, warm=False):
    base, mid, light = ('45603c', '88a535', 'c5d84b') if warm else ('175549', '328353', '80c551')
    oval(x, y+3, r, r*.72, base)
    oval(x, y, r, r*.69, mid)
    for k in range(7):
        a = k*math.pi/3.5
        u, v = x+r*.6*math.cos(a), y+r*.47*math.sin(a)-3
        oval(u, v, r*.43, r*.33, mid if k < 4 else light)
        oval(u-1, v-r*.13, r*.29, r*.15, light)
    for k in range(6):
        oval(x+r*rng.uniform(-.67,.67), y-r*rng.uniform(.1,.66), 1.8, 1, 'f6ef88')


def bloom(x, y, radius, color):
    for k in range(6):
        a = k*math.pi/3
        oval(x+math.cos(a)*radius*.66, y+math.sin(a)*radius*.65, radius*.45, radius*.44, color)
    oval(x, y, radius*.45, radius*.45, 'b76124')
    oval(x-.3, y-.5, radius*.3, radius*.3, 'ffcd40')


def stone(x, y, r):
    oval(x, y+1, r, r*.7, '415762')
    oval(x, y-2, r*.95, r*.65, '85938e')
    oval(x-1, y-r*.45, r*.71, r*.38, 'bfc5a6')
    oval(x-r*.3, y-r*.6, r*.36, r*.14, 'ffebbf')


def grass(w, h, key):
    # Warm shafts of light, cloudy large-scale variation and soft cast shadows.
    y, x = np.mgrid[0:h*S, 0:w*S].astype(np.float32)/S
    noise = np.random.default_rng(w+h)
    field = np.zeros_like(y)
    for size, strength in [(80, .16), (26, .08), (9, .044), (2, .024)]:
        texture = noise.normal(0, strength, (h//size, w//size)).astype(np.float32)
        field += np.asarray(Image.fromarray(texture).resize((w*S,h*S), Image.Resampling.BICUBIC))
    edge = np.minimum.reduce([x, w-x, y, h-y])
    field += .12*np.cos((x+.61*y)/71) + .36
    field -= .5*np.exp(-np.maximum(0, edge-45)/16)
    if key == 'meadow':
        low, high = [63,155,105], [226,237,101]
        field += .24*np.sin(y/65)**2
    else:
        low, high = [77,136,68], [213,218,87]
    pixels = np.array(low) + field[:,:,None]*(np.array(high)-low)
    if key == 'village':
        # Market ring and four branches to the corner portals.
        dx = np.maximum(0, np.abs(x-w/2)-120)
        dy = np.maximum(0, np.abs(y-h/2)-92)
        ring = np.sqrt(dx*dx+dy*dy)-59
        ring = np.where((dx==0)&(dy==0), -80, ring)
        branch = np.abs(np.abs(y-h/2)-(.41*np.abs(x-w/2)+65))
        path = np.minimum(np.abs(ring), np.hypot(np.maximum(0,148-np.abs(x-w/2)),branch))
        path = np.minimum(path, np.hypot(np.maximum(0,np.abs(y-310)-45),x-312))
        path = np.minimum(path, np.hypot(np.maximum(0,np.abs(x-336)-65),np.maximum(0,np.abs(y-215)-38)))
        path += 3*np.sin(x/17+y/32)+2*np.sin(y/11-x/26)
        blend = np.clip((42-path)/14 + field-.5, 0, 1)[:,:,None]
        pixels = pixels*(1-blend)+blend*([207,162,100]+field[:,:,None]*[47,40,52])
    elif key == 'garden':
        dist = np.hypot(np.maximum(np.abs(x-264)-120,0), np.maximum(np.abs(y-168)-65,0))-28
        blend = np.clip((13-dist)/15 + field-.5, 0, 1)[:,:,None]
        pixels = pixels*(1-blend)+blend*([192,123,71]+field[:,:,None]*[52,75,47])
    return Image.fromarray(pixels.clip(0,255).astype('uint8')).convert('RGBA')


def roof(x, y, w, blue=False):
    # Tiles with scalloped lower edges and an enamel ridge.
    shade, face, glint = ('264462','338399','79cfc2') if blue else ('83313a','dc5741','ff9c52')
    rect(x, y, w, 26, shade, 5)
    for j in (1, 0):
        for i in range(w//16):
            u, v = x+i*16, y+j*10
            rect(u, v, 15, 15, shade, 5)
            rect(u+1, v, 14, 12, face, 4)
            rect(u+3, v+1, 4, 8, glint, 2)
    rect(x-1, y-3, w+2, 6, shade)
    rect(x, y-3, w, 4, glint)


def cottage(x, y, blue):
    rect(x+4, y+5, 88, 39, '784330', 5)
    rect(x+9, y+10, 78, 30, 'ffda94', 4)
    for dx in (17,58):
        rect(x+dx, y+20, 20, 21, '794131', 4)
        rect(x+dx+3, y+21, 14, 17, 'ffb12c')
        rect(x+dx+3, y+24, 14, 9, 'fff3a4')
        line([(x+dx+10,y+20),(x+dx+10,y+38)],'aa5c36',2)
        rect(x+dx-2, y+37, 24, 4, 'bd7544')
    roof(x, y+1, 96, blue)


def vault():
    for row in (3,4,5):
        for col in range(5,9):
            if (col,row) in ((6,4),(7,4),(6,5)):
                continue
            x, y = col*48, row*48
            rect(x, y, 48, 48, '743638', 3)
            for i in range(2):
                for j in range(2):
                    u, v = x+24*i, y+24*j
                    rect(u+1,v,22,22,'bd7046',4)
                    rect(u+1,v,22,16,'f1b45c',4)
                    rect(u+3,v+1,14,3,'ffdf81')
    roof(240, 145, 192)
    roof(240, 241, 48)
    roof(336, 241, 96)
    for x in (264,408):
        rect(x-12, 201, 24, 30, '7c3630', 10)
        rect(x-8, 204, 16, 24, '284755', 7)
        line([(x-9,216),(x+9,216)], 'ffc66c', 3)
        line([(x,204),(x,228)], 'ffc66c', 3)
        rect(x-15,228,30,4,'ffe697')
    # Fixed jambs. Leave the entire doorway transparent for both KEY states.
    for x in (282,336):
        rect(x,241,6,47,'613733')
        rect(x+1,241,2,47,'ffcd78')


def village():
    for i in range(0, W, 96):
        cottage(i, 2 if i%192 else -4, i%192!=0)
    for x in (21,W-21):
        for y in range(53,H,33):
            cluster(x,y,25,rng.random()<.48)
            for j in range(4):
                bloom(x+rng.uniform(-16,16), y-rng.uniform(0,14), rng.uniform(2,5), rng.choice(['ff8b67','fff2cb']))
    for x in range(16,W,27):
        cluster(x,H-14,21,x%2)
    for x in range(80,W-60,144):
        line([(x,10),(x+34,25),(x+70,29),(x+104,25),(x+144,10)],'633535',2)
        for k in range(1,8):
            triangle(x+18*k, 10+19*math.sin(math.pi*k/8), 7, 12, ['fff0bc','fd684b','68e2cf'][k%3])
    vault()


def meadow():
    # A shallow stream on the outer blocked ring only.
    for inset, tint in [(48,'568856'),(43,'a2ca69'),(39,'ffdf88'),(35,'96e4ca'),(31,'59c8c0'),(21,'319db1')]:
        for x in (0,W-inset):
            rect(x,0,inset,H,tint,0)
        for y in (0,H-inset):
            rect(0,y,W,inset,tint,0)
    for i in range(240):
        x,y = rng.randrange(W),rng.randrange(H)
        if min(x,y,W-x,H-y)<30:
            oval(x,y, rng.uniform(2,9), rng.uniform(.5,1.3),'a5ebd6')
    for x,y in rim(15,34):
        x,y = x+rng.uniform(-3,3),y+rng.uniform(-3,3)
        if rng.random()<.28:
            cluster(x,y,10,True)
            continue
        stone(x,y,rng.uniform(5,11))
        if rng.random()<.45:
            for j in range(5):
                u=x+rng.uniform(-7,7)
                v=y-rng.uniform(8,19)
                line([(x,y),(u,v)], '38876b', 1.7)
                oval(u,v,2,4,rng.choice(['9365bc','c696f0','fff5cc']))
    for x,y in rim(83,16):
        if rng.random()<.26:
            continue
        oval(x+2,y+3,12,8,'19746e')
        oval(x,y,12,8,'78ba58')
        triangle(x+3,y-9,4,8,'39999d')
        bloom(x-3,y-4,5,'ffd3ea')


def rim(step,inset):
    for x in range(inset,W-inset+1,step):
        for y in (inset,H-inset):
            yield x,y
    for y in range(inset+step,H-inset,step):
        for x in (inset,W-inset):
            yield x,y


def garden():
    for y in (0,H-46):
        for x in range(0,W,24):
            rect(x,y,23,46,'884a35',6)
            rect(x+2,y+1,19,42,'d68847',5)
            rect(x+4,y+2,5,39,'f8bc6f',4)
        rect(0,y+23,W,13,'683639')
        rect(0,y+22,W,10,'bd713c')
        rect(0,y+21,W,3,'ffd686')
    for x in (0,W-44):
        for y in range(0,H,24):
            rect(x,y,44,24,'96512e',5)
            rect(x,y,44,18,'d48b4f',5)
            rect(x,y,44,5,'ffcd71',4)
    for x,y in rim(33,19):
        x,y=x+rng.randint(-5,5),y+rng.randint(-5,5)
        cluster(x,y,rng.randrange(12,21),rng.random()<.35)
        if rng.random()<.5:
            continue
        if rng.random()<.64:
            bloom(x,y-5,11,'ffbf22')
            oval(x,y-5,5,5,'7e3f2d')
        else:
            for d in (-8,8,0):
                oval(x+d,y,8,12,'ad4621')
                oval(x+d,y-2,7,10,'ff9025')
                oval(x+d-2,y-6,2,4,'ffdb56')
            line([(x,y-11),(x+2,y-16),(x+5,y-17)],'4c6a33',3)
    for tile in data['plotTiles']:
        x,y=center(tile)
        rect(x-27,y-24,54,55,'7b4534',8)
        rect(x-27,y-26,54,52,'f8bf6a',8)
        rect(x-24,y-23,48,47,'a66136',6)
        rect(x-20,y-20,40,40,'00000000',6)


def center(tile):
    return tile['col']*48+24,tile['row']*48+24


def study(img):
    global draw
    draw = ImageDraw.Draw(img, 'RGBA')
    def sprite(tile, file, size, frame=None):
        x,y=center(tile)
        icon=Image.open(ROOT/file).convert('RGBA')
        if frame:
            icon=icon.crop((0,0,frame,frame))
        icon.thumbnail((size,size),Image.Resampling.LANCZOS)
        draw.ellipse((x-17,y+14,x+17,y+24),fill='#30234555')
        img.paste(icon,(x-icon.width//2,y-icon.height//2),icon)
    for npc,tile in zip(data['npcs'],data['npcTiles']):
        name=npc['sprite'].removeprefix('npc_')
        if name == 'teacher':
            sprite(tile,'sprites/npc_teacher.png',58)
        else:
            sprite(tile,'characters-2.5d/'+name+'.webp',58,320)
    for tile in data.get('plotTiles',[]):
        x,y=center(tile)
        draw.rounded_rectangle((x-23,y-23,x+23,y+23),9,'#694127','#341e32',3)
        sprite(tile,'sprites/garden_seedling.png',38)
    for tile in data.get('pickTiles',[]):
        x,y=center(tile)
        for a,b in [(0,-16),(-9,-9),(9,-9),(-5,0),(5,0)]:
            draw.ellipse((x+a-7,y+b-7,x+a+7,y+b+7),['#e8553e','#6ec6ff','#ffca38'][['flower_red','flower_blue','flower_yellow'].index(tile['item'])],'#392140',2)
    for tile in data['portals']:
        x,y=center(tile)
        draw.ellipse((x-19,y-19,x+19,y+19),'#ffce4555','#ffcf33',4)
    for tile in data.get('doors',[]):
        x,y=center(tile)
        draw.rounded_rectangle((x-18,y-22,x+18,y+22),10,'#965934','#371c32',3)
        draw.rectangle((x+4,y-2,x+10,y+10),'#ffc842')
    sprite(data['playerStart'],'redbok-v02.webp',74,224)
    img.save(DOC/(key+'-study.png'))


for key in ('village','meadow','garden'):
    data=maps[key]
    W,H=len(data['layout'][0])*48,len(data['layout'])*48
    rng=random.Random(W+H)
    base=grass(W,H,key)
    draw=ImageDraw.Draw(base)
    for i in range(1700):
        x,y=rng.randrange(W),rng.randrange(H)
        if base.getpixel((x*S,y*S))[0]>185:
            if key=='village' and i%3==0:
                w=rng.randint(6,16)
                rect(x,y,w,6,'c6915d',3)
                rect(x,y-1,w,5,rng.choice(['eec78c','f7d8a2','e6b778']),3)
        else:
            color=rng.choice(['c0d95e','a8cc54','87b849'])
            if i%3==0:
                line([(x-2,y-3),(x,y),(x+2,y-rng.uniform(2,5))],color)
            else:
                oval(x,y,rng.uniform(.8,2.4),rng.uniform(.4,1.3),color)
            if i%10==0:
                oval(x+2,y,1.5,1,'fff4ac')
    if key=='garden':
        for j in range(10):
            x,y=93+j*22,345-j*6+10*math.sin(j*.5)
            oval(x,y+3,11,7,'7b7539')
            oval(x,y,11,7,'f0b976')
            oval(x-2,y-2,8,4,'ffda91')
    decor=Image.new('RGBA',base.size)
    draw=ImageDraw.Draw(decor)
    {'village':village,'meadow':meadow,'garden':garden}[key]()
    shadow=Image.new('RGBA',base.size,'#372635')
    shadow.putalpha(decor.getchannel('A').filter(ImageFilter.GaussianBlur(7*S)).point(lambda a:a*.47))
    base.alpha_composite(shadow,(3*S,8*S))
    size=W*S//2,H*S//2
    sheet=Image.new('RGBA',(size[0],size[1]*2))
    for j,layer in enumerate((base,decor)):
        sheet.paste(layer.resize(size,Image.Resampling.LANCZOS),(0,j*size[1]))
    target=ROOT/'map-2.5d'/(key+'.webp')
    sheet.save(target,quality=91,method=6)
    packed=Image.open(target).convert('RGBA')
    ground=packed.crop((0,0,*size))
    top=packed.crop((0,size[1],size[0],2*size[1]))
    for r,row in enumerate(data['layout']):
        for c,ch in enumerate(row):
            if ch=='.' or (key=='village' and (c,r)==(6,5)):
                assert top.getpixel((c*72+36,r*72+36))[3]==0, (key,c,r)
    ground.alpha_composite(top)
    study(ground.convert('RGB').resize((W,H),Image.Resampling.LANCZOS))
    print(key,size,target.stat().st_size)
