"""Forest and farm vocabulary. From the project root: python -B scripts/meadow_actors.py"""
from io import BytesIO
from math import cos, sin, pi
from pathlib import Path
from tempfile import TemporaryDirectory

from PIL import Image, ImageDraw, ImageFont
from island_actors import OUT, SIZE, eye
from pet_models import INK, PINK, WHITE, Studio
from trail_actors import strand, smile

SIDES = (-1, 1)
BARK, OAK, MOSS, LEAF, BUD = '95502e', 'b9753c', '42832c', '78b82c', 'b6d733'
BERRY, ROSE, GOLD = 'df2042', 'ff6580', 'ffb619'


def curve(b, start, bend, end, r, color, tip=None):
    """Taper a clay coil along a quadratic arc, e.g. a curled tail or an ear."""
    for i in range(41):
        t = i/40
        p = tuple(a*(1-t)**2 + 2*c*t*(1-t) + d*t*t for a,c,d in zip(start,bend,end))
        b(p, (r+(tip-r)*t if tip is not None else r,)*3, color)


def challenge(b, x, y, z, r):
    # The forest sprites have determined brows and a little open mouth.
    for k in SIDES:
        b((k*x,y,z-1), (r*1.28,r*1.45,r*.69), WHITE)
        eye(b,k*(x-.35),y,z,r)
        b((k*x,y+r*1.22,z+.8), (r*1.36,r*.34,r*.43), INK,k*25)
        b((k*x*1.55,y-r*1.32,z-1.6), (r*.85,r*.45,r*.52), PINK)
    b((0,y-r*2,z+r*.48),(r*1.18,r*.9,r*.55),INK)
    b((0,y-r*2.35,z+r*.84),(r*.82,r*.42,r*.27),ROSE)


def bat(b):
    violet, plum, membrane = '884ab0', '49245e', 'b14a99'
    for k in SIDES:
        # A continuous arched wing with three concave bays and raised fingers.
        for left,right,low,high in [(12,24,-15,-19),(24,36,-19,-10),(36,47,-10,11)]:
            for j in range(41):
                t = j/40
                x = left+(right-left)*t
                top = 14-.023*(x-35)**2
                bottom = low+(high-low)*t+5*sin(pi*t)
                b((k*x,(top+bottom)/2,-5-(x-12)*.42+.9*sin(pi*t)),
                  (1.3,max(.8,(top-bottom)/2),1.45),membrane)
        curve(b,(k*13,1,-5),(k*28,22,-12),(k*47,11,-20),2.6,plum,1)
        for x,y in [(24,-19),(36,-10)]:
            curve(b,(k*28,12,-10),(k*(x-1),1,-11),(k*x,y,-4-(x-12)*.42),1.65,plum,.95)
        b((k*28,13,-12),(3,3,3),violet)
        b((k*10,-24,0),(6,4,7),plum)
        curve(b,(k*11,12,0),(k*15,20,0),(k*20,34,0),10,violet,1.3)
        curve(b,(k*12,15,5),(k*16,22,5),(k*19,30,2),6,membrane,.8)
    b((0,-5,0),(21,21,18),violet)
    for k in SIDES:
        b((k*18,-12,7),(5,7,5),'673082',-k*34)
        b((k*3,15,3),(3,4,3),violet,-k*34)
    challenge(b,8,-3,16,4.2)
    for k in SIDES:
        curve(b,(k*3.3,-9.6,20),(k*3,-11,20),(k*3,-12.5,20),1.15,WHITE,.25)


def leaflet(b, x, y, z, tilt, color=BUD):
    b((x,y,z),(4.4,8,3.8),color,tilt)
    b((x,y,z+3.45),(.62,5.7,.6),MOSS,tilt)


def tree(b):
    b((0,-14,0),(22,26,19),BARK)
    b((0,-10,2),(21,23,19),OAK)
    for k in SIDES:
        b((k*14,-33,0),(9,12,11),BARK,k*24)
        b((k*17,-40,3),(11,5,12),OAK)
        for j in (-1,0,1):
            b((k*17+j*5,-41,11),(3.3,4,5),BARK)
        b((k*24,-16,0),(13,7,8),BARK,k*26)
        b((k*32,-13,k*4),(9,10,10),OAK)
        for j in (-1,0,1):
            b((k*(32+j*4),-12,k*4+7),(3.5,5,4),BARK)
        b((k*17,4,-2),(7,19,8),BARK,-k*45)
        b((k*12,-29,14),(1,6,1.5),BARK,k*14)
        b((k*11,-15,-15),(1.6,13,2),OAK,k*8)
        b((k*16,-22,13),(3,5,3),LEAF,-k*36)
    for r,c in [(7,OAK),(5,BARK),(3,'784127')]:
        b((-3,-12,-18),(r,r*1.4,2-r*.14),c,14)
    challenge(b,9,-12,20,4.7)
    b((0,19,0),(34,22,29),MOSS)
    for j in range(9):
        a = 2*pi*j/9
        b((26*sin(a),14+3*cos(a*3),21*cos(a)),(13,13,13),
          '67a62a' if j%2 else LEAF)
    for x,y,z,r in [(-17,26,-4,15),(10,28,-7,17),(-6,31,9,15),
                    (13,24,14,14),(-16,23,14,13)]:
        b((x,y,z),(r,r,r),'93c62b')
    for x,y,z,a in [(-27,13,23,44),(13,12,31,-31),(-6,22,32,55),(36,19,6,-55)]:
        leaflet(b,x,y,z,a)


def bee(b):
    cocoa, honey = '42252a','ffca24'
    for k in SIDES:
        # Paired wings and three pairs of legs.
        for x,y,z,w,h,angle in [(32,3,-8,10,21,42),(31,-11,-10,8,13,70)]:
            b((k*x,y,z),(w,h,5),'67bfea',-k*angle)
            b((k*x,y+1,z+2),(w-1,h-1,4),'c3f6ff',-k*angle)
            b((k*x,y,z+5),(1,h-4,1.1),'88d0ed',-k*angle)
        for x,y,z in [(24,-11,11),(19,-24,-5),(18,-39,3)]:
            strand(b,(k*10,-17,0),(k*x,y,z),2.7,cocoa)
            b((k*x,y,z),(5,5,5),cocoa)
        b((k*24,-10,13),(6,6,6),cocoa)
        b((k*18,-39,5),(6,4,6),cocoa)
    b((0,-17,-3),(22,21,21),cocoa)
    for y,r in [(-12,23),(-26,21)]:
        b((0,y,-3),(r,7,r),GOLD)
    for i in range(12):
        a = i*pi/6
        b((19*sin(a),-5,19*cos(a)),(6,5,6),'ffd574')
    b((0,11,4),(25,21,22),honey)
    for k in SIDES:
        curve(b,(k*7,28,8),(k*7,44,8),(k*16,42,8),2,cocoa)
        b((k*16,42,8),(4,4,4),cocoa)
    challenge(b,10,10,24,5)


def berry(b):
    b((0,-5,0),(35,30,31),MOSS)
    for k in SIDES:
        b((k*17,-34,0),(11,7,13),BARK)
        b((k*33,-16,1),(8,9,9),OAK)
    for j in range(10):
        a = j*pi/5
        b((27*sin(a),8,24*cos(a)),(10,11,10),'589b2c')
        b((26*sin(a),-18,23*cos(a)),(10,13,10),LEAF)
    b((0,-7,12),(29,23,21),'8cbd25')
    challenge(b,12,-9,31,5.4)
    for j in range(6):
        a = j*pi/3
        b((16*sin(a),20,15*cos(a)),(13,12,13),LEAF)
    for k in SIDES:
        leaflet(b,k*9,31,11,-k*51)
        leaflet(b,k*11,21,24,-k*60)
        leaflet(b,k*31,-6,16,-k*21,LEAF)
    leaflet(b,0,34,7,-12)
    for x,y,z in [(-22,17,24),(22,17,24),(-36,-18,9),(36,-18,9),
                  (0,15,-32),(-20,-8,-24),(20,-8,-24)]:
        b((x,y,z),(8.7,9,8.7),BERRY)
        b((x-3,y+3,z+7),(2.1,2.4,1.35),'ffac9f',-35)


def paws(b, coat, feet, width, length, height=-36):
    for k in SIDES:
        for d in SIDES:
            z = -6+d*length
            b((k*width,height+9,z),(7.5,13,8),coat,k*5)
            b((k*width,height,z+2),(8,6,9),feet)


def bright(b, x, y, z, r=5.1):
    for k in SIDES:
        eye(b,k*x,y,z,r)
        b((k*x*1.52,y-r*1.43,z-2.7),(r*.87,r*.46,r*.51),PINK)


def cat(b):
    fur, ginger = 'ff9d22','e65b1c'
    paws(b,fur,fur,12,15)
    b((0,-18,-6),(21,19,24),fur)
    b((0,-22,10),(13,14,9),'ffd479')
    # A high hooked tail, flame forelock, pink triangular ears and whiskers.
    curve(b,(8,-19,-22),(37,-22,-29),(34,8,-25),5,fur)
    curve(b,(34,8,-25),(32,22,-23),(25,16,-22),5,ginger,4)
    for k in SIDES:
        curve(b,(k*18,19,8),(k*22,29,8),(k*27,40,8),12,fur,1.3)
        curve(b,(k*19,21,15),(k*23,28,14),(k*26,36,10),7.2,ROSE,.65)
    b((0,6,10),(30,25,24),fur)
    curve(b,(0,29,11),(-3,38,10),(7,43,9),7,ginger,1.1)
    for k in SIDES:
        for j in SIDES:
            b((k*28,5+j*3,14),(2.6,1.65,7),ginger,-k*12)
            curve(b,(k*18,-1+j*2,29),(k*29,-1+j*4,24),
                  (k*35,-3+j*6,15),1,'793621',.65)
    bright(b,12,7,32,5.6)
    b((0,-4,33),(6,5,2.5),INK)
    b((0,-6,35),(4,2.5,1.2),ROSE)
    for k in SIDES:
        b((k*4,-.5,33),(5,3.8,3),'ffdd95')
    b((0,2,36),(2.8,1.8,1.6),INK)


def dog(b):
    coat, coffee = 'e99b5b','a95031'
    paws(b,coat,coat,14,16)
    b((0,-18,-7),(24,21,25),coat)
    b((0,-21,10),(17,16,12),WHITE)
    curve(b,(8,-20,-26),(30,-20,-36),(35,1,-29),5,coat,2.6)
    b((0,6,9),(30,27,25),coat)
    for k in SIDES:
        b((k*23,22,6),(11,9,11),coffee,-k*24)
        b((k*30,11,6),(11,19,12),coffee,k*14)
        b((k*30,13,15),(7,14,4),'c37241',k*14)
    bright(b,13,9,31,5.6)
    b((0,-6,28),(17,13,11),WHITE)
    b((0,-8,38),(8,7.5,3.1),INK)
    b((0,-12,40),(5,6,2.6),ROSE)
    b((0,-10,42),(1,3,1),BERRY)
    for k in SIDES:
        b((k*5,-3,38),(7,5,4),WHITE)
    b((0,1,42),(5.4,3.7,3.3),INK)
    b((-1.4,2.5,45),(1.6,.8,.55),'a27574')


def pig(b):
    rose, blush, hoof = 'ffb3cb','fb7292','b64863'
    paws(b,rose,'e57391',15,16,-36)
    b((0,-12,-6),(29,25,29),rose)
    b((0,5,11),(30,26,24),rose)
    for k in SIDES:
        b((k*18,26,9),(10,13,8),rose,-k*26)
        b((k*19,27,14),(6.6,9,5),blush,-k*26)
        b((k*27,23,12),(5,10,7),rose,k*32)
    bright(b,13,6,32,5)
    b((0,-8,34),(4.5,4,2),INK)
    b((0,-4,36),(12,8.5,7),blush)
    for k in SIDES:
        b((k*4.4,-3.5,42.4),(1.85,3,1.2),hoof,-k*12)
    # A corkscrew offset from the rump so it reads in profile too.
    curve(b,(5,-11,-33),(20,-6,-37),(18,3,-37),2.5,blush)
    for i in range(60):
        a = i*.106
        r = 9-6*i/59
        b((9+r*cos(a),3+r*sin(a),-37-i*.065),(2.6,)*3,blush)


def duck(b):
    sun, orange = 'ffdf37','ff8914'
    b((0,-17,-5),(24,20,28),sun)
    b((0,-23,4),(20,14,22),'fff29f')
    curve(b,(0,-15,-24),(0,-13,-34),(0,-5,-39),10,sun,2)
    for k in SIDES:
        b((k*21,-14,-5),(9,14,21),'ffb61b',k*26)
        for j in range(3):
            b((k*(25-j*2),-12-j*4,-9-j*3),(6,5,16-j),sun,k*21)
        b((k*12,-34,1),(4,8,4),orange)
        b((k*13,-41,6),(10,4,11),orange)
        for j in (-1,0,1):
            b((k*13+j*5,-41,12),(4.2,4,7-abs(j)),orange)
        b((k*5,36,7),(4.5,10-k*2,4.5),GOLD,-k*34)
        b((k*5,36,9),(3.8,9-k*2,4),sun,-k*34)
    b((0,10,8),(26,24,23),sun)
    bright(b,12,11,28,5.1)
    b((0,-3,32),(10,4,9),'ef591c')
    b((0,-1,33),(12,2.1,10),'89291b')
    b((0,2,34),(14,3.8,11),orange)
    b((0,4,29),(8,3,8),orange)
    for k in SIDES:
        b((k*3.5,5.4,39),(1.1,1,1.6),'b8531a')


def horse(b):
    chestnut, mane, hoof = 'aa6041','542938','402436'
    # High withers, long cannon bones, four dark hooves and a flowing tail.
    b((0,-12,-7),(20,17,26),chestnut)
    b((0,-10,-20),(19,18,15),chestnut)
    for k in SIDES:
        for z in (-22,10):
            b((k*12,-18,z),(8,13,9),chestnut)
            b((k*12,-30,z),(5.6,13,6),chestnut)
            b((k*12,-41,z+1),(7,5,8),hoof)
    for j in range(3):
        curve(b,(0,0,-28),(29+j*4,1,-40),(22+j*4,-29-j*3,-36),5+j,mane,3)
    curve(b,(0,-9,6),(0,5,13),(0,16,14),16,chestnut,13)
    for j in range(5):
        b((0,2+j*6,-8+j*2),(9,9,11),mane)
    for k in SIDES:
        curve(b,(k*13,29,11),(k*18,38,10),(k*20,48,9),7,chestnut,1)
        curve(b,(k*14,31,16),(k*17,38,14),(k*19,44,12),4,'ed927b',.6)
    b((0,15,16),(22,21,19),chestnut)
    curve(b,(-5,31,19),(-4,43,16),(10,47,13),7,mane,1.5)
    b((0,32,25),(12,6.5,6),mane,38)
    bright(b,11,15,32,4.6)
    b((0,8,30),(12,16,9),chestnut)
    b((0,-2,36),(16,11,10),'df9969')
    for k in SIDES:
        b((k*7,1,44),(2,2.8,2),mane,k*25)
    smile(b,-7,45,5)


FARM = [('farm_00',cat,.96), ('farm_01',dog,.98), ('farm_03',pig,1),
        ('farm_04',duck,.97), ('farm_05',horse,.89)]

FOREST = [('forest_02',bat,.94), ('forest_03',tree,.94),
          ('forest_05',bee,.93), ('forest_06',berry,.97)]


def sheet(model, scale, farm=False):
    strip = Image.new('RGBA',(4*SIZE,SIZE))
    for i,yaw in enumerate((0,-62,180,62)):
        studio = Studio(yaw)
        if farm:
            # Near-level camera keeps the four hooves on one line in front view.
            a = 12*pi/180
            studio.view = [[1,0,0],[0,cos(a),-sin(a)],[0,sin(a),cos(a)]] @ studio.view

        def bead(pos, radii, color, roll=0):
            studio.bead([v*scale for v in pos],[v*scale for v in radii],color,roll)

        model(bead)
        strip.paste(studio.finish(SIZE),(i*SIZE,0))
    buffer = BytesIO()
    strip.save(buffer,'WEBP',quality=95,method=6)
    data = buffer.getvalue()
    decoded = Image.open(BytesIO(data)).convert('RGBA')
    frames = [decoded.crop((i*SIZE,0,(i+1)*SIZE,SIZE)) for i in range(4)]
    assert len(data) < 100*1024 and decoded.size == (896,224)
    assert len({frame.tobytes() for frame in frames}) == 4
    for i,frame in enumerate(frames):
        l,t,r,b = frame.getbbox()
        assert min(l,t,SIZE-r,SIZE-b) >= 2, (model.__name__,i,frame.getbbox())
    return data,frames


def review(rows, originals=None):
    page = Image.new('RGB',(1164,62+174*len(rows)),'#fff8eb')
    pen = ImageDraw.Draw(page)
    title = ImageFont.load_default(size=20)
    label = ImageFont.load_default(size=15)
    for x,caption in [(24,'Original'),(198,'Front'),(377,'Left'),(547,'Back'),
                      (713,'Right'),(871,'Map  58'),(1025,'Card  100')]:
        pen.text((x,19),caption,'#493951',title)

    def paste(image,x,y,size):
        thumb = image.resize((size,size),Image.Resampling.LANCZOS)
        page.paste(thumb,(x,y),thumb)

    for row,(sprite,name,frames) in enumerate(rows):
        y = 62+174*row
        pen.line((16,y,1148,y),'#e9d9c7')
        original = (originals[sprite].copy() if originals and sprite in originals else
                    Image.open('public/assets/sprites/'+sprite+'.png').convert('RGBA'))
        original.thumbnail((100,100),Image.Resampling.LANCZOS)
        page.paste(original,(67-original.width//2,y+61-original.height//2),original)
        pen.text((67,y+124),name,'#493951',title,anchor='mm')
        pen.text((67,y+148),sprite,'#805e5c',label,anchor='mm')
        for i,frame in enumerate(frames):
            paste(frame,134+171*i,y+3,168)
            x,v = 841+70*(i%2),y+18+70*(i//2)
            tint = '#b7d77f' if sprite.startswith('forest') else '#f7d58d'
            pen.rounded_rectangle((x,v,x+66,v+66),10,tint if i<2 else '#55506a')
            paste(frame,x+4,v+4,58)
        pen.rounded_rectangle((1006,y+22,1135,y+151),18,'#e9d3a8')
        paste(frames[0],1021,y+37,100)
    return page


def render(models):
    rows, files = [], {}
    for sprite,model,scale in models:
        data,frames = sheet(model,scale,sprite.startswith('farm'))
        name = model.__name__
        rows.append((sprite,name,frames))
        files[OUT/(sprite.split('_')[0]+'-'+name+'.webp')] = data
        print(sprite,name,len(data),[f.getbbox() for f in frames],flush=True)
    print('Total WebP bytes:',sum(map(len,files.values())))
    contact = Path('docs/2.5d/actors-p17/contact.webp')
    page = review(rows)
    preview = BytesIO()
    page.save(preview,'WEBP',lossless=True,method=6)
    files[contact] = preview.getvalue()
    # Finish and validate every sheet before replacing any asset.
    with TemporaryDirectory(dir='.') as tmp:
        for path,data in files.items():
            (Path(tmp)/path.name).write_bytes(data)
        for path in files:
            path.parent.mkdir(parents=True,exist_ok=True)
            (Path(tmp)/path.name).replace(path)


if __name__ == '__main__':
    render(FOREST + FARM)
