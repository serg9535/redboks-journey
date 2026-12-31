"""Ocean and food vocabulary figures. Run python -B scripts/tide_actors.py."""
from io import BytesIO
from math import cos, sin, pi
from pathlib import Path
from tempfile import TemporaryDirectory

from PIL import Image
from island_actors import OUT, SIZE, eye
from keepsake_actors import block
from meadow_actors import SIDES, curve, review
from pet_models import INK, PINK, WHITE, Studio
from trail_actors import strand

ROSE, RUBY, HONEY = 'ff5779', 'd72242', 'ffb421'
SKY, SEA, INDIGO = '4eccf7', '217ddc', '2b539f'
LILAC, PLUM, ORCHID = 'b576e8', '813aa6', 'ed63b8'
CREAM, ICE, BLUE = 'fff9eb', 'ebfbff', '71baf5'


def face(clay, x, y, z, width, radius, depth=3, ocean=False):
    """Set the eyes into the cheeks. Give the ocean team soft, tilted brows."""
    def b(p, r, color, roll=0):
        # Low relief keeps the far eye inside the silhouette on turns.
        clay((p[0],p[1],z+.68*(p[2]-z)),(r[0],r[1],.68*r[2]),color,roll)

    for k in SIDES:
        u = x+k*width
        if ocean:
            b((u,y,z-1.6),(radius*1.35,radius*1.43,radius*.81),WHITE)
            b((u+k*.9,y+radius*1.52,z-1),(radius*.97,1.35,1.5),INK,k*17)
        eye(b,u,y,z,radius)
        b((x+k*width*1.52,y-radius*1.48,z-depth),(radius*.93,radius*.49,2.4),PINK)
    mouth(b,x,y-radius*1.57,z+depth*.46,radius)


def mouth(b, x, y, z, r):
    b((x,y,z),(1.24*r,r,.56*r),INK)
    b((x,y-.39*r,z+.43*r),(.83*r,.49*r,.22*r),ROSE)
    for k in SIDES:
        b((x+1.05*r*k,y+.45*r,z+.18*r),(.34*r,.4*r,.25*r),INK)


def feet(b, x, y, z, color):
    for k in SIDES:
        b((x*k,y+4,z),(6,8,7),color)
        b((x*k,y,z+2),(8,5.4,10),color)


def fist(b, x, y, z, color, accent):
    k = 1 if x>0 else -1
    b((x,y,z),(9,9,9),color)
    for j in (-1,0,1):
        b((x-2*k,y+4*j,z+5),(6,4.2,5),accent)
    b((x-6*k,y+3,z+4),(4.1,5,4),color,k*30)


def fin(b, base, tip, breadth, color):
    """A swept triangular fin built from narrowing horizontal sections."""
    x,y,z = base
    u,v,w = tip
    for j in range(32):
        t = j/31
        b((x+(u-x)*t,y+(v-y)*t,z+(w-z)*t*t),
          (1.3+3*(1-t),2,1.4+breadth*(1-t)**.74),color)


def shark(b):
    blue = '258bdd'
    b((0,-6,3),(29,26,32),blue)
    b((0,-16,6),(26,18,29),ICE)
    curve(b,(0,-10,-14),(11,-13,-32),(28,-10,-33),17,SEA,6)
    fin(b,(0,14,-3),(8,40,-21),13,SEA)
    fin(b,(28,-10,-33),(32,9,-35),7,SEA)
    fin(b,(28,-10,-33),(32,-25,-35),7,SEA)
    feet(b,16,-36,1,SEA)
    for k in SIDES:
        for j in range(3):
            b((k*(27.8+.35*j),-3,10-4*j),(1.6,6-j*.68,1.05),INDIGO,-k*12)
        b((k*28,-16,10),(9,8,13),SEA,-k*26)
        fist(b,k*31,-12,21,SEA,blue)
    face(b,0,-3,32.9,11,5.2,3,True)
    for k in SIDES:
        curve(b,(k*4,-9,35),(k*4,-10,36),(k*4,-11.6,36),1.35,CREAM,.38)


def jellyfish(b):
    # Six trailing ribbons, with the darker pair behind the rose-tipped ones.
    for j in range(6):
        rear = j in (1,4)
        for i in range(55):
            t = i/54
            x = (j-2.5)*(8+2.7*t)+4*sin(2*pi*t+.38*j)
            y = 2-(36 if rear else 43-abs(j-2.5)*2)*t
            z = (-10 if rear else 10)+4*cos(2*pi*t+j)
            color = INDIGO if rear else ('537fde' if t<.49 else SKY if t<.75 else ORCHID)
            b((x,y,z),(3.8,4,3.8),color)
    for k in SIDES:
        curve(b,(k*24,3,0),(k*31,-19,0),(k*40,-10,6),4.8,PLUM,6)
        b((k*40,-7,7),(7,8,7),LILAC)
        b((k*39,-5,9),(6.6,6.6,6.6),SKY)
        b((k*36,-8,12),(3.6,4,4),ORCHID)
    # Overlapping domes form a low bell with a rolled edge.
    b((0,14,0),(32,27,26),SKY)
    b((0,7,0),(35,19,29),SKY)
    b((0,2,0),(36,10,30),'42c2f2')
    b((0,-3,0),(34,6,28.5),'70dcf5')
    for x,y,z,r in [(13,30,18,7),(24,21,18,4.6),(29,9,15,3),(-29,13,15,4),
                    (-12,28,-19,6),(0,32,-19,3),(19,18,-22,5),(-31,12,-10,4)]:
        b((x,y,z),(r,r*.87,r*.68),LILAC,-25)
    b((-12,30,19),(4.7,7,3),'b9f5ff',-42)
    face(b,0,9,28,12,5.3,3,True)


def octopus(b):
    purple = 'a155c9'
    # Eight arms, the lateral pair lifted in a curl with visible suckers.
    for k in SIDES:
        for d in SIDES:
            curve(b,(k*9,-13,9*d),(k*9,-32,23*d),(k*22,-29,28*d),10,purple,7)
            for j in range(3):
                b((k*(13+j*4),-34,26*d),(2.6,2.5,3),ORCHID)
        curve(b,(k*17,-14,-5),(k*41,-24,-20),(k*39,-5,-22),9,PLUM,6)
        curve(b,(k*16,-12,8),(k*42,-32,15),(k*41,-4,18),9,purple,6)
        curve(b,(k*41,-4,18),(k*41,3,19),(k*34,3,21),6,purple,4.6)
        for x,y in [(41,-6),(39,-13),(33,-17)]:
            b((k*x,y,23),(2.8,2.8,2.4),ORCHID)
    b((0,8,0),(31,31,29),purple)
    for x,y,z,r in [(14,28,17,5),(21,20,17,3.8),(25,13,15,2.5),
                    (-17,25,-17,5),(-24,17,-15,3),(11,18,-24,4)]:
        b((x,y,z),(r,r,r*.79),ORCHID)
    face(b,0,4,27,11,5.2,4,True)


def branch(b, x, y, z, tilt, scale):
    def point(dx,dy):
        return (x+scale*(dx+dy*tilt),y+scale*dy,z)
    for u,v,a,c in [(0,0,1,25),(0,7,-10,16),(-8,13,-10,21),
                    (0,12,10,21),(1,15,-5,23)]:
        curve(b,point(u,v),point((u+a)/2,v+2),point(a,c),3.7*scale,'f44465',2.45*scale)
        b(point(a,c),(2.45*scale,)*3,'ff7280')


def star(b, x, y, z, color, r):
    b((x,y,z),(r*.59,r*.59,2.8),color)
    for i in range(5):
        a = i*2*pi/5
        curve(b,(x,y,z),(x+r*.5*sin(a),y+r*.5*cos(a),z),
              (x+r*sin(a),y+r*cos(a),z),r*.39,color,1.1)


def coral(b):
    reef, turquoise = '058894', '16babc'
    feet(b,19,-39,0,reef)
    b((0,-12,0),(31,27,26),reef)
    b((0,-20,0),(31,10,27),'aa514b')
    b((0,-5,3),(30,24,26),turquoise)
    branch(b,0,13,-8,.14,1.19)
    for k in SIDES:
        branch(b,k*19,6,-6,k*.56,.99)
        branch(b,k*32,-9,1,k*.3,.68)
        b((k*30,-18,6),(11,10,13),reef)
        b((k*33,-16,13),(11,11,10),HONEY)
        fist(b,k*34,-19,18,reef,turquoise)
        for j in range(3):
            b((k*(14+5*j),13-2*j,10),(4,7-j,5),HONEY if j==0 else PLUM,-k*28)
    for j in (-1,0,1):
        b((-5+j*5,17,12),(5,9-abs(j)*3,5),HONEY,-j*21)
    face(b,0,-4,27,11,5,3,True)
    star(b,8,-23,25,HONEY,8)


def fish(b):
    cobalt = '245ed0'
    b((0,-10,2),(30,26,31),cobalt)
    b((0,-9,7),(28,24,28),SEA)
    feet(b,15,-38,0,cobalt)
    for j in range(4):
        fin(b,(0,11-3*j,-4-6*j),(0,25-5*j,-11-6*j),5,HONEY)
    curve(b,(0,-10,-13),(13,-11,-30),(26,-11,-32),15,cobalt,5)
    for j in (-1,0,1):
        curve(b,(25,-11,-32),(31,-11+7*j,-33),(35,-11+14*j,-34),7,SKY,3)
    for k in SIDES:
        for j in (-1,0,1):
            b((k*31,-14+5*j,10),(10-abs(j),4.6,8),SKY,k*j*24)
        for j in range(3):
            b((k*(22+j*3),4-j*5,10-j*7),(4,4,4),'7164d9')
    # Bent angler stalk with a butter-yellow lamp, clear of the forehead.
    curve(b,(-4,10,11),(-4,44,14),(-21,42,19),2.6,SKY,2.1)
    curve(b,(-21,42,19),(-34,42,21),(-34,26,23),2.1,SKY)
    b((-34,25,23),(8,8,8),HONEY)
    b((-34,26,25),(7,7,7),'ffdf49')
    b((-36,29,30),(2,2,2),CREAM)
    face(b,0,-8,32,11,5.2,4,True)
    star(b,17,-26,21,ORCHID,6)


def banana(b):
    sunshine, peel, stem = 'ffdf2d', 'ffb116', '995523'
    # A bent fruit with tapered ends and a raised seam along the outside edge.
    for i in range(82):
        t = i/81
        a = t*2.08
        x,y = -37+54*sin(a),14-42*cos(a)
        r = 4+15.6*sin(pi*t)**.82
        b((x,y,-2),(r,r,r*.94),peel)
        b((x-1.6,y+1,2),(r*.94,r*.94,r*.92),sunshine)
    b((-41,-27,0),(3.1,5,4),stem,14)
    curve(b,(10,29,0),(8,36,0),(3,43,0),5.4,'e0b333',4.5)
    b((3,43,0),(6,2.4,5.6),stem,24)
    b((3,44,0),(4,1.9,4),'c68739',24)
    for k in SIDES:
        b((k*14-3,-38,0),(6,5.3,7),peel)
    b((34,-18,1),(5,9,6),sunshine,35)
    b((-13,-12,1),(5,8,6),peel,-34)
    for k in SIDES:
        eye(b,10+k*9,-4,18+k*1.6,4.7)
        b((10+k*13,-11,16+k*.8),(4,2.2,2.4),PINK)
    mouth(b,10,-11,20.5,4)
    b((7,13,16),(2.3,6,2.2),'fffba3',-29)


def egg(b):
    # Pear-shaped shell, broad at its base. Keep the red jewel in its white rim.
    feet(b,14,-39,0,'b1e3ff')
    for j in range(21):
        t = j/20
        r = 30-10*t*t
        b((0,-6+17*t,0),(r,r*.98,r),ICE)
    b((0,35,0),(10,10,9),'b2defa')
    b((0,35,2),(9.4,10,9.3),CREAM)
    b((0,36,9),(4.9,5,4),RUBY)
    b((-1.4,38,12),(1.2,1.2,1.2),WHITE)
    face(b,0,-6,28,11,5,3)


def milk(b, studio, scale):
    # Gable-top carton. Rotate each folded roof panel about its long edge.
    def panel(p, r, color):
        block(studio,tuple(v*scale for v in p),tuple(v*scale for v in r),color)

    x = -4
    panel((x,-9,0),(25,25,18),ICE)
    panel((x,-26,0),(25.1,8.2,18.1),BLUE)
    view = studio.view
    # Triangular side folds behind the sloping roof.
    for j in range(18):
        panel((x,16.5+j,0),(24,.55,17.8-j),'518fdb')
    for k in SIDES:
        a = -k*pi/4
        studio.view = view @ [[1,0,0],[0,cos(a),-sin(a)],[0,sin(a),cos(a)]]
        center = (x,25*cos(a)+k*9*sin(a),-25*sin(a)+k*9*cos(a))
        panel(center,(25.4,13.3,1.3),BLUE)
    studio.view = view
    panel((x,39,0),(25,5,2),ICE)
    strand(b,(4,39,2),(15,39,2),1.25,BLUE)
    for k in SIDES:
        strand(b,(12,39+k*2.8,2),(15,39,2),1.3,BLUE)
        b((x+k*15,-38,0),(6.1,6,8),'bedff8')
        b((x+k*27,-10,5),(5.4,9,6),ICE,k*32)
    b((-12,26,12),(5.4,5.4,5.4),'4589dd')
    b((-12,28,14),(4.4,4.4,4.4),'a5e1ff')
    face(b,x,-3,19,12,5.2,0)
    for k in SIDES:
        curve(b,(x,-28,k*18),(x,-26,k*18),(x,-21,k*18),3.7,CREAM,.45)
    # The tiny glass at the carton's side has a face of its own.
    for k in SIDES:
        b((33+k*4,-42,10),(2.6,2.6,3),ICE)
    for i in range(21):
        b((33,-38+i,10),(7.7+.05*i,3,7.7+.05*i),'a6d8ff' if i>15 else ICE)
    b((33,-18,10),(7.1,2,7.1),CREAM)
    for k in SIDES:
        eye(b,33+k*3.4,-29,18,1.55)
    b((33,-32,18),(1.7,1.4,1),INK)


def cake(b):
    icing, sponge, vanilla = 'ff94c0', 'dd548c', 'ffe3c3'
    feet(b,19,-37,0,icing)
    b((0,-13,0),(34,24,30),sponge)
    b((0,-17,0),(34,16,30),vanilla)
    b((0,-7,0),(35,28,31),icing)
    for k in SIDES:
        b((k*36,-18,6),(8,12,9),icing,k*35)
        b((k*38,-21,9),(6,6,6),icing)
    face(b,0,-6,29,12,5.3,3)
    # Piped cream, each swirl winding in to a soft tip.
    for j in range(6):
        a = j*pi/3
        x,z = sin(a)*18,cos(a)*15
        for i in range(50):
            t = i/49
            r = 5.2*(1-t)
            b((x+r*sin(t*3.6*pi),16+15*t,z+r*cos(t*3.6*pi)),
              (5.5-3*t,5.2-3*t,5.5-3*t),vanilla if t<.42 else CREAM)
    b((0,29,1),(10,10,10),RUBY)
    b((-4,33,9),(2.6,2,1.8),'ffaeac',35)
    curve(b,(0,36,1),(0,40,1),(-3,44,0),1.7,'6b9033')
    for k in SIDES:
        b((k*8,40-k*2,0),(4,9,3.8),'7bbf25',-k*62)
        b((k*8,40-k*2,3.3),(.72,7,.73),'cedf46',-k*62)


def carrot(b):
    orange, rind, leaf = 'ff994b', 'f56e22', '83bc28'
    feet(b,15,-39,0,rind)
    b((0,-15,0),(27,25,25),orange)
    for k in SIDES:
        b((k*27,-23,4),(6,9,7),orange,k*27)
        strand(b,(k*9,0,-9),(k*36,16,-11),2.2,'548d22')
        b((k*33,15,-10),(7,15,5.5),leaf,-k*51)
        b((k*33,15,-5),(.98,12,1),'ceea3a',-k*51)
        if k>0:
            b((32,4,-10),(5,13,5),'559a2f',-84)
        b((k*6,36,0),(3.3,9,3.6),leaf,-k*41)
    b((0,38,0),(4,10,4),'c6dc32',-8)
    for i in range(34):
        r = 15-i*.29
        b((0,4+.82*i,2),(r,5,r),'ff7f23')
    for j in range(4):
        k = (-1)**j
        b((k*(6-j),10+5.6*j,13.3-j*1.7),(4.5-j*.5,.92,1.4),'b94718',k*6)
    face(b,0,-15,23,10,4.7,3)


OCEAN = [('ocean_00',shark,.91,-19), ('ocean_02',jellyfish,.95,0),
         ('ocean_03',octopus,.94,0), ('ocean_04',coral,.96,0), ('ocean_05',fish,.90,-14)]
FOOD = [('food_01',banana,.95,0), ('food_02',egg,.97,0), ('food_03',milk,.95,-9),
        ('food_04',cake,.94,0), ('food_05',carrot,.92,0)]
CONTACT = Path('docs/2.5d/actors-p18/contact.webp')


def views(model, scale, front):
    strip = Image.new('RGBA',(SIZE*4,SIZE))
    for i,angle in enumerate([front,-57,180+front,57]):
        studio = Studio(angle)
        # Lower the studio camera to five degrees above the horizontal.
        tilt = 16*pi/180
        studio.view = [[1,0,0],[0,cos(tilt),-sin(tilt)],[0,sin(tilt),cos(tilt)]] @ studio.view

        def clay(p, r, color, roll=0):
            studio.bead(tuple(v*scale for v in p),tuple(v*scale for v in r),color,roll)

        if model is milk:
            model(clay,studio,scale)
        else:
            model(clay)
        strip.paste(studio.finish(SIZE),(SIZE*i,0))
    data = BytesIO()
    strip.save(data,'WEBP',method=6,quality=95)
    data.seek(0)
    decoded = Image.open(data).convert('RGBA')
    return data.getvalue(),[decoded.crop((i*SIZE,0,(i+1)*SIZE,SIZE)) for i in range(4)]


def render():
    rows = []
    files = {}
    for sprite,model,scale,front in OCEAN+FOOD:
        data,frames = views(model,scale,front)
        name = model.__name__
        print(sprite,name,len(data),[f.getbbox() for f in frames],flush=True)
        assert 1000 < len(data) < 100*1024 and len({f.tobytes() for f in frames}) == 4
        for frame in frames:
            l,t,r,b = frame.getbbox()
            assert min(l,t,SIZE-r,SIZE-b) >= 3, (sprite,frame.getbbox())
        rows.append((sprite,name,frames))
        files[OUT / f"{sprite.split('_')[0]}-{name}.webp"] = data
    print('Total WebP bytes',sum(map(len,files.values())))
    with TemporaryDirectory(dir='.') as folder:
        stage = Path(folder)
        for path,data in files.items():
            (stage/path.name).write_bytes(data)
        review(rows).save(stage/CONTACT.name,lossless=True,method=6)
        CONTACT.parent.mkdir(parents=True,exist_ok=True)
        for path in [*files,CONTACT]:
            (stage/path.name).replace(path)


if __name__ == '__main__':
    render()
