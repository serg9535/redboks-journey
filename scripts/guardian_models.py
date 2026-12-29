"""Rebuild P13 guardian sheets and print studies. Run python -B scripts/guardian_models.py."""
from math import cos, sin, pi
from pathlib import Path
import json

import numpy as np
from PIL import Image, ImageDraw, ImageFont

from island_actors import OUT, eye
from pet_models import Studio, INK
from trail_actors import smile

GOLD, HONEY, ROSE = 'ffbf32', 'df7629', 'f83d68'
CREAM, BLUSH = 'fff6bd', 'ff8588'
SIDES = (-1, 1)
SIZE = 320


def facet(studio, vertices, color):
    """Flat-shaded convex face in the same depth buffer as the clay beads."""
    n = len(studio.z)
    points = np.array(vertices) @ studio.view.T
    normal = np.cross(points[1]-points[0], points[2]-points[0])
    if abs(normal[2]) < 1e-7:
        return
    normal *= np.sign(normal[2])/np.linalg.norm(normal)
    points[:, :2] = (points[:, :2]*[1,-1]+50)*n/100-.5
    x0,y0 = np.maximum(0,points[:,:2].min(axis=0).astype(int))
    x1,y1 = np.minimum(n,points[:,:2].max(axis=0).astype(int)+1)
    box = np.s_[y0:y1,x0:x1]
    y,x = np.ogrid[box]
    shade = .8+.26*(normal @ [-.46,.68,.57])
    rgb = np.clip(np.array(tuple(bytes.fromhex(color)))*shade,0,255)
    a = points[0]
    for b,c in zip(points[1:],points[2:]):
        u,v = b-a,c-a
        det = u[0]*v[1]-u[1]*v[0]
        if abs(det) < 1e-8:
            continue
        p = ((x-a[0])*v[1]-(y-a[1])*v[0])/det
        q = ((y-a[1])*u[0]-(x-a[0])*u[1])/det
        z = a[2]+p*u[2]+q*v[2]
        keep = (p>=-1e-6) & (q>=-1e-6) & (p+q<=1.000001) & (z>studio.z[box])
        studio.z[box][keep] = z[keep]
        studio.rgba[box][keep,:3] = rgb
        studio.rgba[box][keep,3] = 255


def crown(studio, y, r):
    # Scalloped open circlet with a rolled rim, four finials and a cabochon.
    b = studio.bead
    def rim(i, radius, height):
        t = i*pi/16
        return radius*sin(t), y+height, radius*cos(t)
    for i in range(32):
        def tip(j):
            rise = (1-abs(sin(j*pi/8)))**1.4
            return rim(j,r+2+3*rise,7+8*rise)
        facet(studio,[rim(i,r,0),rim(i+1,r,0),tip(i+1),tip(i)],GOLD)
        if i%8 == 0:
            b(tip(i),(2,2,2),'ffda53')
    for offset,paint in [(0,HONEY),(1.6,'ffda54')]:
        for j in range(96):
            b(rim(j/3,r,offset),(1.7,1.5,1.7),paint)
    b((0,y+6,r+2),(5,5.6,2.4),HONEY)
    b((0,y+6,r+3),(4,4.7,2.6),ROSE)
    b((-1,y+7.6,r+5.4),(1.15,1.2,.6),'fff4ed')


def face(b,y,z,spacing=10):
    for k in SIDES:
        eye(b,k*spacing,y,z,4.45)
        b((k*(spacing+3),y-6.4,z-1.6),(4.1,2.35,2.2),BLUSH)
    smile(b,y-9.6,z+2,4.7)


def desert(studio):
    b = studio.bead
    for k in SIDES:
        b((k*18,-34,1),(10,10,12),'a96139')
        b((k*18,-37,4),(10.3,6.6,12.4),'c17a48')
        b((k*30,-8,0),(13,17,12),'549b55',-k*16)
        b((k*32,-5,2),(11,16,11),'82c951',-k*16)
        for j in (-1,1):
            b((k*33,-1,j*10+2),(1.2,2.7,1.1),CREAM,-k*31)
            b((k*29,-7,j*10+2),(1,1.8,1.4),CREAM,30)
    # Plump barrel cactus with raised vertical ribs.
    b((0,-3,0),(22,35,20),'609f4e')
    for j in range(10):
        a = j*pi/5
        b((14*sin(a),-3,13*cos(a)),(9.2,32,8.5),
          ['a3d858','89c952','78b84b'][j%3])
        for h in (-20,14):
            b((21*sin(a),h,20*cos(a)),(1.05,2.3,1.2),CREAM,-30)
    face(b,-6,19.5,10)
    crown(studio,26,17)


def cave(studio):
    b = studio.bead
    def prism(x,z,r,low,high,peak,lean,palette):
        def ring(i,y):
            t = i*pi/3
            return x+r*sin(t),y,z+r*.78*cos(t)
        for j in range(6):
            l,m = ring(j,low),ring(j+1,low)
            u,v = ring(j,high),ring(j+1,high)
            facet(studio,[l,m,v,u],palette[j%2])
            facet(studio,[u,v,(x+lean,peak,z)],palette[2+j%2])
            facet(studio,[m,l,(x,low-12,z)],palette[1])
    for k in SIDES:
        b((k*20,-31,0),(16,11,14),'79658f',k*13)
        b((k*22,-33,3),(12,8.5,13),'9683ad')
    prism(-24,-4,19,-22,21,39,7,('80a7fb','6682d6','c1deff','a5baff'))
    prism(25,-5,19,-24,14,34,4,('a781ed','b586f3','dbb7ff','f1d5ff'))
    prism(0,7,23,-25,19,44,-2,('6bc2ee','92e7fd','d3ffff','b4f7ff'))
    # Bright reflection along the bevel.
    facet(studio,[(1,19,25.1),(12,19,19.9),(-1,40,10.6)],'faffff')
    for k in SIDES:
        eye(b,k*10,-6,20.7,4.55)
        b((k*13,-13,19.4),(4.4,2.4,2.2),BLUSH)
    smile(b,-16,24.8,4.7)


def winter(studio):
    b = studio.bead
    blue,ice = '269ed1','77def5'
    b((0,-21,0),(29,23,26),'e2f5ff')
    for k in SIDES:
        b((k*29,-17,0),(9,12,10),blue,-k*32)
        b((k*32,-18,1),(8,9,10),ice)
        b((k*27,-20,7),(4.5,5,4.5),blue)
    for y,z in [(-20,26),(-31,23)]:
        b((0,y,z),(3.8,3.8,2.6),'354565')
    b((0,11,0),(23,22,22),'f7fbff')
    face(b,10,20,10)
    # Knitted muffler with a folded end and contrasting stripes.
    b((0,-7,0),(28,7,26),blue)
    b((0,-5,0),(27,5.7,26.8),ice)
    b((15,-18,22),(6,12,4),blue,9)
    b((14,-8,22),(7,6,6),ice)
    b((16,-24,25),(5.5,1.45,1.2),ice,9)
    for x in range(13,22,3):
        b((x,-29,22),(1.25,3,1.6),ice,10)
    crown(studio,27,17)


def armour(studio, center, radii, color, sides=8):
    """Extruded plate with bevelled edges. Local front faces the camera at yaw zero."""
    x,y,z = center
    w,h,d = radii
    def point(j, depth, scale):
        a = (2*j+1)*pi/sides
        return (x+w*scale*sin(a)/cos(pi/sides), y+h*scale*cos(a)/cos(pi/sides), z+d*depth)
    rings = [(-1,.8),(-.6,1),(.6,1),(1,.81)]
    for j in range(sides):
        for low,high in zip(rings,rings[1:]):
            facet(studio,[point(j,*low),point(j+1,*low),point(j+1,*high),point(j,*high)],color)
    for end in (rings[0],rings[-1]):
        facet(studio,[point(j,*end) for j in range(sides)],color)


def robots(studio):
    b = studio.bead
    navy,blue,sky = '14254b','1462d9','169dff'
    steel,silver,aqua = '60749f','d6e5ff','12ffff'
    # Twin stacks belong to one shoulder. Keep them on that side in all views.
    for x,y in [(25,40),(35,36)]:
        for dy,r,paint in [(-11,5,navy),(-6,4.4,'ff9c12'),(-1,4.8,steel)]:
            for j in range(12):
                def pipe(i, h):
                    a = i*pi/6
                    return (x+r*sin(a),y+dy+h,-4+r*cos(a))
                facet(studio,[pipe(j,-3),pipe(j+1,-3),pipe(j+1,2),pipe(j,2)],paint)
        b((x,y+1,-4),(5,1.3,5),silver)
        b((x,y+1.6,-4),(3.55,1.25,3.55),navy)
    armour(studio,(0,-7,-1),(16,14,12),navy)
    armour(studio,(0,7,0),(23,19,14),blue)
    armour(studio,(0,7,-13),(16,14,5),navy)
    for y in range(2,15,4):
        armour(studio,(0,y,-18),(10,1,1.2),steel)
    for k in SIDES:
        # Heavy boots with gold toe caps and articulated knees.
        b((13*k,-24,0),(9,13,10),navy)
        armour(studio,(14*k,-34,3),(12,5.5,14),steel)
        armour(studio,(14*k,-31,3),(11,6,13),blue)
        armour(studio,(14*k,-30,15),(7,3,4),GOLD)
        b((14*k,-23,6),(8.2,9,7),blue)
        armour(studio,(14*k,-24,11),(5,5,3),silver)
        b((31*k,2,0),(7,17,8),navy)
        b((32*k,2,0),(8.2,6,9),steel)
        armour(studio,(34*k,-12,3),(11,10,10),sky)
        armour(studio,(34*k,-18,4),(10,8,10),navy)
        armour(studio,(34*k,-11,11),(11,3,4),silver)
        armour(studio,(34*k,-16,13),(7,4,3),blue)
        b((34*k,-16,16),(4,1.5,1),GOLD)
        for j in (-1,0,1):
            b((34*k+5*j,-23+abs(j),10),(2.8,5.2,4),silver)
        b((k*25,-19,7),(4.5,5.2,6),steel)
        b((k*19,20,0),(13,11,11),blue)
        b((k*14,9,14),(6,3,2),aqua)
        b((k*12,15,14),(4,9,3),silver,-k*50)
        b((k*14,16,16.5),(1.6,1.6,1.6),steel)
        for y in (0,4):
            b((14*k,y,14),(3,1.3,1.1),GOLD)
    # Dome on the left, enamel hazard stripes on the right.
    b((-32,20,2),(13,13,14),blue)
    b((-33,22,4),(12,11,13),sky)
    for x in (-40,-26):
        b((x,21,14),(2,2,2),silver)
    armour(studio,(33,19,1),(11,10,12),sky)
    armour(studio,(33,19,13),(10,6,2),navy)
    for x in (24,32):
        facet(studio,[(x,14,15.2),(x+4,14,15.2),(x+10,24,15.2),(x+6,24,15.2)],GOLD)
    for k in SIDES:
        b((33+8*k,19-4*k,15),(1.3,1.3,1.3),silver)
    # Hexagonal power cell, inset visor and helmet grille.
    for r,z,c in [(10,15,silver),(8,17,navy),(6.7,19,aqua)]:
        armour(studio,(0,5,z),(r*.87,r,2.4),c,6)
    b((-2,7,21.5),(1,3,.6),'e9ffff',-32)
    for j in range(3):
        armour(studio,(0,-10-j*3,11),(4-j*.7,1,1),GOLD)
    armour(studio,(0,26,1),(13,11,11),sky)
    armour(studio,(0,25,11),(11,6.6,4),navy)
    for k in SIDES:
        b((k*12,26,7),(3.3,6,6),silver)
        b((k*5,25,15),(2.5,3.25,1.7),'ffc12f',-k*16)
        b((k*5-.6,26,16.5),(.85,1,.5),CREAM)
    armour(studio,(0,18,14),(8,3,3),sky)
    armour(studio,(0,32,12),(5,5,4),blue)
    for y in (31,34):
        b((0,y,16),(2.9,.8,.6),navy)


def ocean(studio):
    b = studio.bead
    plum,lilac = 'a05ac5','ca8ae7'
    # Eight arms, the two outside tips curl up around the dome.
    for k in SIDES:
        for x,y,z in [(12,-28,-19),(23,-29,9),(9,-30,21)]:
            b((k*x,y,z),(8.3,11,9),plum,-k*12)
            b((k*x,y-1,z+2),(7.7,10,8),lilac,-k*12)
            b((k*x,y-3,z+9),(3.8,4,1.9),'8e52ac')
            b((k*x,y-3,z+10),(2.8,3,1.8),'ffe1ea')
        for j in range(32):
            a = -pi*.85+j*.106
            r = 8-j*.105
            b((k*(29+10*cos(a)),-20+10*sin(a),-2+j*.25),(r,r,r),plum)
        for x,y in [(33,-27),(38,-19)]:
            b((k*x,y,10),(2.8,3,1.8),'ffcee9')
    b((0,0,0),(32,30,27),lilac)
    b((0,-3,15),(24,21,15),'e9aff1')
    for k in SIDES:
        for x,y,z in [(22,14,15),(26,8,14),(28,13,9)]:
            b((k*x,y,z),(2,2,2),'f7c4f6')
    face(b,-6,28,11)
    crown(studio,25,18)


def farm(studio):
    b = studio.bead
    wheat,straw,denim = 'f7b94f','ffdb8d','4082be'
    for k in SIDES:
        b((k*12,-33,1),(8,12,10),'355d92')
        b((k*12,-36,3),(8.3,7,10),denim)
        b((k*28,-9,0),(13,8,8),wheat,k*7)
        for j in (-1,0,1):
            b((k*38,-8+j*4,1),(6,2.1,2.8),straw,k*j*13)
        b((k*34,-8,0),(2.4,8,8.3),'c36a42')
    b((0,-18,0),(21,17,15),denim)
    for k in SIDES:
        b((k*12,-11,11),(3.7,11,3.8),'76bdea',-k*14)
        b((k*11,-15,14),(2.3,2.3,1.5),GOLD)
    armour(studio,(0,-22,14),(6.3,6,1.5),wheat)
    for j in (-1,0,1):
        b((j*3,-18,15.7),(.7,1,.6),CREAM)
    b((0,6,0),(25,22,22),straw)
    face(b,4,20.5,10)
    # Rolled straw brim, woven hatband and a single ear of grain.
    b((0,23,0),(38,4,29),'bb7840')
    b((0,24,0),(37,3.8,28),wheat)
    b((0,31,0),(22,13,19),wheat)
    b((0,29,0),(22.5,5,20),'c9584b')
    b((0,31,0),(22,2,19.7),'ef7861')
    for j in range(3):
        b((16+j*2,30+3*j,14-j*2),(2.4,4,2),CREAM,-34)


MODELS = [desert, cave, winter, robots, ocean, farm]


ASSETS = Path('public/assets')
DOC = Path('docs/2.5d/guardians-p13')
RAW = Path('raw/p13')


def render(model):
    strip = Image.new('RGBA',(SIZE*4,SIZE))
    for i,yaw in enumerate((0,-62,180,62)):
        studio = Studio(yaw)
        model(studio)
        strip.paste(studio.finish(SIZE),(i*SIZE,0))
    path = OUT/('guardian-'+model.__name__+'.webp')
    strip.save(path, quality=91, method=6)
    decoded = Image.open(path).convert('RGBA')
    frames = [decoded.crop((i*SIZE,0,(i+1)*SIZE,SIZE)) for i in range(4)]
    for i,art in enumerate(frames):
        l,t,r,b = art.getbbox()
        assert min(l,t,SIZE-r,SIZE-b)>=2, (path,i,art.getbbox())
    assert len({art.getchannel('A').tobytes() for art in frames})==4
    print(path,path.stat().st_size)
    return frames


def paste(page, art, x, y, size):
    tile = art.resize((size,size),Image.Resampling.LANCZOS)
    page.paste(tile,(round(x-size/2),round(y-size/2)),tile)


def arena(key, front, size, hero, motion, phases):
    # Static study at the resting positions in BattleScene, before the bob tween.
    img = Image.open(ASSETS/'arena-2.5d'/(key+'-v01.webp')).convert('RGB')
    img = Image.blend(img,Image.new('RGB',img.size,'#1b1530'),.18)
    d = ImageDraw.Draw(img,'RGBA')
    for x,w,h in [(250,170,40),(700,220,50)]:
        d.ellipse((x-w/2,385-h/2,x+w/2,385+h/2),(0,0,0,77))
    size_hero = round(200*motion['field']/motion['baseField'])
    paste(img,hero,250,385-(motion['floor']-.5)*size_hero,size_hero)
    sword = Image.open(ASSETS/'props-2.5d/sword.webp').convert('RGBA')
    sword = sword.resize((72,72),Image.Resampling.LANCZOS).rotate(-15,expand=True)
    img.paste(sword,(330-sword.width//2,338-sword.height//2),sword)
    paste(img,front,700,270,size)
    for x,y,r in [(480,200,80),(590,240,14),(625,262,9)]:
        d.ellipse((x-r,y-r,x+r,y+r),'#fff6e0','#352443',4 if r==80 else 0)
    d.text((480,200),'?','#da4254',ImageFont.truetype('arialbd.ttf',72),anchor='mm')
    for x,y,c,count in [(250,425,'#e8553e',4),(700,420,'#ffc93c',phases)]:
        for i in range(count):
            u = x+30*i-15*(count-1)
            d.ellipse((u-14,y-14,u+14,y+14),c,'#352443',3)
            d.ellipse((u-8,y-8,u,y),(255,255,255,115))
    img.save(RAW/(key+'.png'))
    return img.crop((95,85,899,459))


def build():
    import subprocess
    bosses,plans,default = json.loads(subprocess.check_output(['node','--input-type=module','-e',
        "import { BOSSES, BIOME_BOSS_PLANS, BOSS_PHASES } from './src/data/bosses.js';"
        "console.log(JSON.stringify([BOSSES,BIOME_BOSS_PLANS,BOSS_PHASES]))"]))
    motion = json.loads(Path('src/data/redbokMotion.json').read_text(encoding='utf8'))
    n = motion['size']
    hero = Image.open(ASSETS/'redbok-v02.webp').crop((0,0,n,n)).convert('RGBA')
    DOC.mkdir(exist_ok=True,parents=True)
    RAW.mkdir(exist_ok=True,parents=True)
    page = Image.new('RGB',(1260,62+len(MODELS)*211),'#fff8eb')
    d = ImageDraw.Draw(page)
    for i,title in enumerate(['Original','Front','Left','Back','Right','Map']):
        d.text((104+210*i,30),title,'#403557',ImageFont.truetype('arialbd.ttf',21),anchor='mm')
    battles = Image.new('RGB',(804,374*len(MODELS)))
    for i,model in enumerate(MODELS):
        key = model.__name__
        boss = bosses[key]
        original = Image.open(ASSETS/'sprites'/(boss['sprite']+'.png')).convert('RGBA')
        frames = render(model)
        y = 162+211*i
        for j,art in enumerate([original,*frames]):
            paste(page,art,104+j*210,y,198)
        for j,bg in enumerate(('#d5e5ce','#554768')):
            v = y-49+99*j
            d.rounded_rectangle((1053,v-48,1251,v+48),14,bg)
            paste(page,hero,1102,v,round(62*motion['field']/motion['baseField']))
            paste(page,frames[j],1197,v,boss['mapSize'])
        phases = len(plans.get(key,default))
        battles.paste(arena(key,frames[0],boss['battleSize'],hero,motion,phases),(0,374*i))
    for name,img in [('contact',page),('arenas',battles)]:
        img.save(DOC/(name+'.webp'),quality=92,method=6)
        Image.open(DOC/(name+'.webp')).save(RAW/(name+'.png'))


if __name__ == '__main__':
    build()
