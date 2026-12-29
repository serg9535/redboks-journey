"""Directional vocabulary figures. Run python -B scripts/trail_actors.py."""
from math import sin, cos, pi
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from island_actors import OUT, SIZE, eye
from pet_models import Studio, INK, WHITE
from trail_studio import SKY, GOLD, TEAL, BLUE, RED, PEACH, MILK, WOOD, PINK

NAVY, CHERRY, MINT = '204064', 'df2a42', '77e8c2'


def strand(ball, start, end, radius, color):
    for j in range(13):
        ball(tuple(a+(b-a)*j/12 for a,b in zip(start,end)), (radius,)*3, color)


def smile(ball, y, z, width, color=INK):
    for j in range(19):
        u = j/9-1
        ball((width*u, y+3.4*u*u, z-.8*u*u), (1.3,1.3,1.3), color)


def apple(ball):
    # A two-lobed apple with a dimple, curved stalk and a folded leaf.
    for d in (-1,1):
        ball((d*12,-2,0), (26,31,30), CHERRY, -d*14)
        ball((d*10,-22,0), (18,16,22), CHERRY, -d*15)
    ball((0,-9,0), (31,26,32), 'ee3042')
    for j in range(17):
        t = j/16
        ball((7*t*t,21+22*t,0), (3,3,3), WOOD)
    ball((-10,36,0), (17,7,8), '78c636', -23)
    ball((-10,36,7), (15,1,1), 'cbe657', -23)
    ball((-23,15,20), (4,8,2.4), 'ffafa4', -26)
    for d in (-1,1):
        ball((d*12,-5,29),(6.1,7.6,3),WHITE)
        eye(ball,d*12,-5,31,4.9)
        ball((d*20,-13,27),(5,2.5,2),'ff9478')
    smile(ball,-16,31,6)


def lamp(ball):
    brass = 'ee9c3d'
    ball((0,-36,0),(29,8,25),NAVY)
    ball((0,-33,0),(27,7,23),TEAL)
    ball((0,-28,0),(14,7,13),brass)
    ball((0,-13,0),(5,23,5),NAVY)
    ball((0,3,0),(13,14,13),'fff294')
    ball((0,38,0),(5,6,5),brass)
    for j in range(27):
        t = j/26
        r = 19+14*t
        ball((0,36-27*t,0),(r,5,r*.84),'ff8042')
    for h,r,c in [(36,21,GOLD),(9,35,GOLD),(7,34,MILK)]:
        ball((0,h,0),(r,3,r*.87),c)
    for d in (-1,1):
        eye(ball,11*d,22,20.8,4)
        ball((d*18,16,21),(4,2,2),PINK)
    smile(ball,15,26,5)
    strand(ball,(22,8,7),(22,-14,7),1.25,WOOD)
    ball((22,-15,7),(4,5,4),GOLD)
    ball((12,-27,8),(5,3.8,5),RED)


def plane(ball):
    # Twin turboprop with main wing, tailplane, fin, and a tricycle undercarriage.
    ball((0,0,-6),(14,15,38),BLUE)
    ball((0,0,13),(17,17,26),MILK)
    ball((0,-6,16),(16,11,22),GOLD)
    ball((0,7,22),(16,11,16),NAVY)
    ball((0,9,23),(15,10,14),SKY)
    ball((0,16,-32),(4,17,9),CHERRY)
    ball((0,24,-33),(4.5,3,8),MILK)
    ball((0,6,-34),(24,3,8),BLUE)
    ball((0,-1,2),(47,4,12),BLUE)
    for d in (-1,1):
        ball((d*42,1,2),(6,4,9),GOLD)
        ball((d*25,-4,8),(8,9,17),CHERRY)
        ball((d*25,-4,23),(7,7,4),MILK)
        ball((d*25,-4,27),(2.3,13,2.4),NAVY,d*23)
        ball((d*25,-4,29),(4,4,4),GOLD)
        for z in (-17,-7,3):
            ball((d*13,6,z),(2,3.2,3),NAVY)
        eye(ball,d*6,9,34.8,3.1)
        ball((d*15,-14,1),(2,9,2),NAVY)
        ball((d*15,-23,1),(4,6,6),INK)
        ball((d*18,-23,1),(2,3,3),MILK)
    ball((0,-17,25),(2,8,2),NAVY)
    ball((0,-24,25),(3,5,5),INK)
    smile(ball,-5,38,6)


def windup(ball):
    # Brass key, enamel drum body, domed visor and two small pincers.
    ball((0,-15,0),(20,19,15),TEAL)
    ball((0,-15,12),(15,12,6),MILK)
    for d in (-1,1):
        ball((d*12,-32,0),(7,10,7),NAVY)
        ball((d*13,-39,3),(11,6,13),TEAL)
        ball((d*13,-42,3),(11,3,13),NAVY)
        ball((d*22,-10,0),(8,8,9),GOLD)
        strand(ball,(d*23,-10,0),(d*31,-20,4),4,NAVY)
        ball((d*32,-21,5),(8,7,7),CHERRY)
        for t in (-1,1):
            ball((d*32+5*t,-27,6),(3.2,6,5),CHERRY,16*t)
        ball((d*5,-14,18),(3,3,2),RED if d>0 else TEAL)
        ball((d*30,14,0),(6,10,9),GOLD)
        ball((d*33,14,0),(5,6,6),RED)
    ball((0,13,0),(30,21,21),TEAL)
    ball((0,13,9),(28,18,16),MINT)
    ball((0,13,12),(26,16,16),NAVY)
    for d in (-1,1):
        eye(ball,d*10,15,26,4.4,'fff4ac')
        ball((d*16,9,24),(4,2,2),PINK)
    smile(ball,7,27,5,MINT)
    ball((0,33,0),(3,7,3),WOOD)
    for d in (-1,1):
        for j in range(23):
            a = 2*pi*j/23
            ball((d*6+5*cos(a),40+5*sin(a),0),(2,2,2.6),GOLD)


def skipper(ball):
    # Forewings and smaller hindwings, clubbed antennae, six jointed legs.
    for d in (-1,1):
        for x,y,z,w,h,angle,c in [(26,14,-4,16,29,39,'ff8c33'),(23,-15,-7,15,18,-34,GOLD)]:
            ball((d*x,y,z),(w,h,4),NAVY,-d*angle)
            for side in (-1,1):
                ball((d*x,y,z+side*2),(w-4,h-4,3),c,-d*angle)
                ball((d*(x+3),y+3, z+side*5),(5,6,1.4),NAVY)
                ball((d*(x+3),y+3, z+side*6),(3,3,1),SKY)
        for x,y in [(26,28),(34,29),(39,22),(31,-21),(25,-26)]:
            ball((x*d,y,-.6 if y>0 else -3.4),(2,2,1.4),MILK)
        for j in range(3):
            a,b,c = (d*7,1-j*5,6),(d*(13+j),-3-j*7,10),(d*(14+j*2),-9-j*8,15)
            strand(ball,a,b,1.5,INK)
            strand(ball,b,c,1.45,INK)
        strand(ball,(d*5,21,10),(d*14,37,8),1.35,INK)
        ball((d*15,39,8),(3,4,3),NAVY)
    ball((0,-18,2),(7,18,7),NAVY)
    for y in (-25,-18):
        ball((0,y,2),(7,2,7),TEAL)
    ball((0,-4,5),(10,13,9),TEAL)
    ball((0,13,10),(15,15,14),NAVY)
    ball((0,11,16),(14,12,11),PEACH)
    for d in (-1,1):
        eye(ball,d*6,13,25,3.6)
        ball((d*10,8,23),(3,2,2),PINK)
    smile(ball,7,26,3.6)


MODELS = [
    (apple, 'apple', '#ffe6ad'),
    (lamp, 'lamp', '#ffe9d4'),
    (plane, 'plane', '#def2ef'),
    (windup, 'robot', '#ffeaf1'),
    (skipper, 'butterfly', '#f4fab5'),
]


def render(models=MODELS, tag='p10', prefix='trail', draw=None):
    doc = Path('docs/2.5d/actors-'+tag)
    doc.mkdir(exist_ok=True, parents=True)
    Path('raw').mkdir(exist_ok=True)
    page = Image.new('RGB',(1160,85+205*len(models)),'#fff9ef')
    d = ImageDraw.Draw(page)
    font = ImageFont.truetype('arialbd.ttf',21)
    for i, caption in enumerate(['Front','Left','Back','Right','Map / 58 px']):
        d.text((154+i*199,25),caption,'#49395c',font)
    hero = Image.open('public/assets/redbok-v02.webp').crop((0,0,224,224)).resize((74,74))
    for j,(model,word,tint) in enumerate(models):
        strip = Image.new('RGBA',(4*SIZE,SIZE))
        for i, yaw in enumerate([0,-62,180,62]):
            studio = Studio(yaw)

            def bead(pos, radii, color, roll=0):
                studio.bead([v*.95 for v in pos],[v*.95 for v in radii],color,roll)
            if draw:
                draw(model,studio)
            else:
                model(bead)
            strip.paste(studio.finish(SIZE),(i*SIZE,0))
        file = OUT/(prefix+'-'+model.__name__+'.webp')
        strip.save(file,quality=95,method=6)
        decoded = Image.open(file).convert('RGBA')
        y = 61+j*205
        d.text((21,y+86),word,'#49395c',font)
        for i in range(4):
            art = decoded.crop((i*SIZE,0,(i+1)*SIZE,SIZE))
            l,t,r,b = art.getbbox()
            assert min(l,t,SIZE-r,SIZE-b)>=2, (word,i,art.getbbox())
            tile = art.resize((194,194),Image.Resampling.LANCZOS)
            page.paste(tile,(125+199*i,y),tile)
            if i<2:
                v = y+9+i*88
                d.rounded_rectangle((948,v,1126,v+81),14,fill=tint if i==0 else '#55506a')
                page.paste(hero,(958,v+4),hero)
                small = art.resize((58,58),Image.Resampling.LANCZOS)
                page.paste(small,(1050,v+13),small)
        print(file,file.stat().st_size)
    page.save(doc/'contact.webp',quality=95,method=6)
    Image.open(doc/'contact.webp').save('raw/'+tag+'.png')


if __name__ == '__main__':
    render()
