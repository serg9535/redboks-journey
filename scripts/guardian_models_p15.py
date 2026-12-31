"""Rebuild the last seven guardian sheets and their review page from the game root.

    python -B scripts/guardian_models_p15.py
"""
from math import cos, sin, pi
from pathlib import Path
from tempfile import TemporaryDirectory

from PIL import Image, ImageDraw, ImageFont

from guardian_models import (ASSETS, OUT, SIZE, SIDES, BLUSH, CREAM, GOLD, HONEY,
                             ROSE, crown, eye, facet, paste, smile)
from guardian_models_p14 import MILK, NAVY, RED, cushion
from pet_models import INK, Studio
from trail_actors import strand

DOC = Path('docs/2.5d/guardians-p15')
RAW = Path('raw/p15')
BUTTER, BERRY, COCOA = 'ffe267', 'd7224d', '72344a'


def tube(b, points, radius, color):
    for a, end in zip(points, points[1:]):
        strand(b, a, end, radius, color)


def curl(b, x, y, z, r, sign, palette):
    """Spiral lock. The inner end rises above the surrounding wool."""
    stops = [bytes.fromhex(color) for color in palette]
    for i in range(90):
        t = i/89
        a = -.6 + 2.45*pi*t
        s = r*(1-.94*t)
        p = x+sign*s*cos(a), y+s*sin(a), z+r*.38*t
        pos = t*(len(stops)-1)
        j = min(int(pos),len(stops)-2)
        color = bytes(round(a+(d-a)*(pos-j)) for a,d in zip(stops[j],stops[j+1]))
        b(p, (r*(.53-.31*t),)*3, color.hex())


def laugh(b, y, z, r=5):
    # Short vertical strokes give the smile a shallow upper lip and round chin.
    for i in range(-18,19):
        t = i/18
        top = .53+.24*t*t
        bottom = top-1.42*(1-t*t)**.54
        b((t*r,y+r*(top+bottom)/2,z-r*.13*t*t),
          (r*.1,r*((top-bottom)/2+.09),r*.33),INK)
    b((0,y-r*.38,z+r*.29), (r*.73,r*.48,r*.19), 'ff6068')
    b((-r*.2,y-r*.19,z+r*.46), (r*.33,r*.12,r*.06), 'ffadb0')


def star(studio, x, y, z, r, points=5, paint=GOLD):
    """Raised, folded star with a solid edge, visible from the back too."""
    def tip(j, depth):
        a = j*pi/points
        length = r if j%2 == 0 else .44*r
        return x+length*sin(a), y+length*cos(a), z+depth
    for j in range(2*points):
        facet(studio, [tip(j,0), tip(j+1,0), tip(j+1,-2), tip(j,-2)], HONEY)
        for side in SIDES:
            depth = side-1
            facet(studio, [tip(j,depth), tip(j+1,depth), (x,y,z+depth+side*r*.35)], paint)


def feelings(studio):
    b = studio.bead
    mauve, lilac, icing = 'ab77df', 'e2b6fa', 'fff1fc'
    # A floating meringue. Small lavender feet peek through the lower curls.
    b((0,-2,-2), (36,31,22), mauve)
    for k in SIDES:
        b((k*13,-32,1), (10,6.6,9), lilac, -k*26)
        b((k*15,-32,4), (8,5.7,7), icing, -k*26)
        for x,y,r in [(10,-22,13),(25,-15,14),(33,-5,10),(28,8,13),(13,17,14)]:
            b((k*x,y,-5), (r,r,r), lilac)
        b((k*13,1,-11), (19,17,13), 'f5ceff')
    b((0,0,9), (30,23,16), icing)
    # Separate warm and cool locks frame the face like the pixel original.
    b((0,-20,5),(21,12,13),'f5ceff')
    curl(b,-8,19,18,11,1,['ff8eb9','ffb1aa','ffdd93','fff780','abed70'])
    curl(b,16,15,18,8,1,['bdfbaa','8af1ee','7ad4ff','a29bff'])
    curl(b,-16,-19,18,10,-1,['b4f8e6','8be6ff','8ab2ff','af92ff'])
    curl(b,12,-20,18,11,1,['ff9cb2','ffbd73','ffea82','ffa76e'])
    curl(b,0,0,-28,10,-1,['c69fea','ffd3e8','ffe79a'])
    for k in SIDES:
        eye(b,k*10,1,23.2,4.2)
        b((k*16,-5,22), (4.6,3.8,2.1), 'ff95b6')
        b((k*30,0,13), (13,5.5,6), lilac, k*39)
        b((k*37,6,15), (7.5,6.5,6), icing, k*36)
        b((k*32,10,16), (3.3,4.5,4), icing, k*15)
        star(studio,k*30,29+3*k,3,7,4,BUTTER)
        star(studio,k*34,-31+2*k,4,5,4)
    laugh(b,-5,24.5,4.6)


def body(studio):
    b = studio.bead
    tan, biscuit, cream = 'c57039', 'ffa962', 'ffd08d'
    seam, white, blue = 'b7acd9', 'fff9fa', '3b79ce'
    # Teddy doctor's scrubs under two overlapping flaps of a white coat.
    b((0,-20,-2), (21,16,15), NAVY)
    b((0,-17,0), (19,15,16), blue)
    b((0,-16,-6), (24,17,13), white)
    for k in SIDES:
        b((k*13,-38,0), (11,6,11), tan)
        b((k*14,-38,4), (10,5.7,10), biscuit)
        cushion(studio,(k*14,-17,1),(11,17,13),6,seam,roll=k*11)
        cushion(studio,(k*14,-16,2),(11,17,13),6,white,roll=k*11)
        cushion(studio,(k*15,-22,15),(6.5,5,1.3),1.3,seam,roll=k*10)
        cushion(studio,(k*15,-22,16),(5.6,4.3,1),1,white,roll=k*10)
        cushion(studio,(k*8,-7,15),(4,9,1.8),1.6,seam,roll=-k*35)
        cushion(studio,(k*8,-6,16),(3.8,8,1.5),1.4,white,roll=-k*35)
        # One paw high in greeting, the other at the doctor's side.
        b((k*25,-7+8*k,0), (9,14,10), seam, -48)
        b((k*25,-6+8*k,0), (8.7,13,10), white, -48)
        b((k*30,-6+14*k,0), (8.4,4,10.4), seam, -48)
        b((k*35,-6+18*k,1), (8,10,8), biscuit, -44)
        b((k*31,-3+18*k,6), (4,5,4), cream, -16)
    # Stethoscope, chest piece and a pair of capped pens.
    for k in SIDES:
        tube(b,[(-11+2*k,1,16),(-11+4*k,-8,19),(-11+4*k,-14,18),(-11,-17,18)],1.2,NAVY)
        strand(b,(15+2*k,-19,15),(14+2*k,-13,15),1.4,RED if k<0 else blue)
    b((-11,-18,18),(3.6,3.6,1.8),NAVY)
    b((-11,-18,19),(2.7,2.7,1.8),'b5dafa')
    for k in SIDES:
        b((k*19,28,0), (10,10,7), biscuit)
        b((k*19,28,4), (6.6,6.8,4.5), 'd97250')
    b((0,15,0), (25,19,20), biscuit)
    b((0,11,7), (24,15,16), cream)
    for k in SIDES:
        eye(b,k*10,15,20,3.9)
        b((k*15,9,19.5), (3.4,2.2,1.7), BLUSH)
    b((0,14,23), (2.9,1.8,1.4), INK)
    b((-1,14.6,24), (.95,.45,.5), MILK)
    laugh(b,7,22.3,4.3)
    b((0,26,0),(22.5,4,18),NAVY)
    for z,r,paint in [(17,8.5,NAVY),(18,7.6,'b0bfdf'),(19,5.8,'e2f5ff'),(20,2.2,NAVY)]:
        b((0,29,z),(r,r,2.4),paint)
    b((-3,32,21),(2,1.2,1),'ffffff',38)


def numbers(studio):
    b = studio.bead
    red, wine, amber = 'd32040', '8b2340', 'ff9e28'
    # Royal counting owl. A parted ermine cape reveals the scalloped chest.
    b((0,-15,-7),(33,26,19),wine)
    b((0,-14,-9),(32,24,19),red)
    b((0,-17,1),(21,24,16),amber)
    for i in range(3):
        for j in range(-1,2):
            b((9*j,-29+8*i,11-abs(j)+i*2),(6.4,8,4),
              [GOLD,'ffdb6a','fff2b0'][i])
    for k in SIDES:
        for j in range(-1,2):
            b((k*10+j*3.6,-40,6),(2.6,3.8,6),amber,k*15)
        b((k*21,-18,-2),(14,24,17),wine,k*27)
        b((k*23,-17,0),(12,23,16),red,k*27)
        b((k*26,-22,13),(2,12,2),wine,-k*24)
        for i in range(15):
            t = i/14
            b((k*(6+25*t*t),-5-29*t,18-5*t*t),(4,4,4),MILK)
            a = pi*t
            b((k*(26+10*sin(a)),-34,15*cos(a)-2),(4.5,4.6,4.5),MILK)
            if i<8:
                b((k*3.6*i,-34,-22+.09*i*i),(4.5,4.6,4.5),MILK)
        for i in range(5):
            b((k*(5+4*i),-4,17-i),(4.3,4,4.8),MILK)
    for z,r,paint in [(19,7,HONEY),(20,6.5,GOLD),(21,4.7,BERRY)]:
        b((0,-5,z),(r,r,2.7),paint)
    b((-1,-3,23.5),(1.6,1.3,1),MILK)
    for i in range(3):
        b((-29-i*2,-16+i*4,11+i),(11,4.7,6),amber,-35)
        b((-29-i*2,-15+i*4,13+i),(10,4,5),GOLD,-35)
    b((-2,13,0),(24,19,19),amber)
    for k in SIDES:
        b((-2+10*k,11,10),(12.5,13,10),MILK)
        b((-2+k*14,22,10),(12,4,5),GOLD,k*15)
        b((-2+k*13,23,15),(12,3,4),MILK,k*14)
        eye(b,-2+9*k,13,18.9,4.55,'4e231d')
    b((-2,8,20),(3.8,5.3,3),COCOA)
    b((-2,6,22),(2.9,3,1.5),'ff6863')
    b((-2,11,21),(4.1,3.3,3),HONEY)
    b((-2,12,22),(3.4,2.5,3),GOLD)
    crown(studio,27,12)
    # Tilt the entire wooden frame and its five rows together, including the rods.
    angle = -10
    c,s = cos(angle*pi/180),sin(angle*pi/180)
    def local(x,y,z):
        return 29+c*x-s*y,-4+s*x+c*y,z
    for k in SIDES:
        for x,y,w,h in [(k*11,0,1.7,16),(0,k*14.5,12,1.7)]:
            cushion(studio,local(x,y,21),(w,h,2.4),1.6,'a64a1f',roll=angle)
            cushion(studio,local(x,y,23),(w,h,1.1),1,'e59040',roll=angle)
        for j in SIDES:
            b(local(k*11,j*14.5,24),(1,1,1),GOLD)
    for j,paint in enumerate((RED,BUTTER,'87d133','38bafe','ba66fa')):
        y = 10-5*j
        strand(b,local(-10,y,21),local(10,y,21),.84,GOLD)
        for i in range(5):
            b(local(3.75*(i-2),y,22),(1.9,2.34,2.4),paint,angle)
    b((37,-12,18),(7,9,7),amber)
    for j in range(3):
        b((38+j,-16+4*j,24),(4.6,2.9,3.3),GOLD,-22)


def bolt(studio, x):
    # Two gold chevrons form a solid lightning bolt.
    outline = [(-3,0),(5,0),(1,-7),(6,-7),(-5,-19),(-1,-10),(-6,-10)]
    for depth in (0,3):
        points = [(x+u,-18+v,depth) for u,v in outline]
        for indices in [(0,1,2,5,6),(2,3,4,5)]:
            facet(studio,[points[i] for i in indices],BUTTER if depth else GOLD)
    for i,(u,v) in enumerate(outline):
        a,b = outline[i-1]
        facet(studio,[(x+a,-18+b,z) for z in (0,3)]+[(x+u,-18+v,z) for z in (3,0)],HONEY)


def weather(studio):
    b = studio.bead
    violet, plum, lavender = '8772c9','5f4d9d','b497e9'
    # Sun peeking out from behind the storm. Thick rays survive at map scale.
    for i in range(12):
        a = i*pi/6
        b((-26+15*sin(a),14+15*cos(a),-7),(2.4,4.7,2.3),GOLD,-30*i)
    b((-26,14,-7),(13,13,6),HONEY)
    b((-26,15,-5),(12,12,6),BUTTER)
    b((1,1,-1),(34,21,21),plum)
    for k in SIDES:
        b((k*32,-5,-1),(12,11,12),violet)
        b((k*24,3,0),(12,14,14),lavender)
        b((k*13,-11,0),(14,11,14),violet)
        b((k*11,11,-4),(15,15,16),violet)
        b((k*21,-4,-10),(15,12,11),violet)
        curl(b,k*27,-6,12,7,k,[violet,lavender,'9275d4'])
        bolt(studio,k*30)
    b((0,1,7),(23,22,16),lavender)
    b((0,-9,-11),(17,14,13),violet)
    crown(studio,19,13)
    for k in SIDES:
        eye(b,k*9,0,21,4.1)
        b((k*10,5,22),(7.5,1.8,2),INK,k*24)
        b((k*14,-6,19),(3.1,1.9,2),'e686bc')
    laugh(b,-7,22,4.9)
    for i,x in enumerate((-14,-5,5,14)):
        y = -29-(i%2)*6
        b((x,y,1),(3.8,4.8,3.8),'1570d5',-18)
        b((x+.85,y+3,1),(2.5,5.3,2.5),'32d9ff',-17)
        b((x,y,2),(3.2,3.8,3.2),'36bcff',-18)
        b((x-1,y+1,5),(1,1.7,.7),MILK,-20)


def bugs(studio):
    b = studio.bead
    bark, chestnut, rust = '622c26','99402b','cf6740'
    fern, lime = '5e9d1c','a7d61c'
    # Six segmented legs under a russet shell. Pinstripes follow the wing cases.
    b((0,-15,0),(26,20,19),bark)
    b((0,-17,5),(21,17,17),'de9040')
    for i in range(3):
        b((0,-24+i*6,12+i),(15+i*1.8,6,10+i),'ffcf76')
    for k in SIDES:
        b((k*18,-11,-6),(20,21,19),bark,-k*24)
        b((k*20,-11,-8),(19,20,18),chestnut,-k*24)
        b((k*23,-10,-7),(18,18,18),rust,-k*24)
        b((k*29,-8,7),(10,3.8,5),GOLD,-k*36)
        for x,y,z,r in [(21,-6,-25,3.2),(30,-12,-23,2.4),(20,-17,-24,2)]:
            b((k*x,y,z),(r,r,1.9),GOLD)
        for i in range(3):
            x,y,z = 28+5*i,-40+i*5,15-15*i
            b((k*(x-6),y+13,z-2),(4.2,10,5),bark,k*48)
            b((k*x,y+7,z),(4.2,8,4.6),chestnut,k*13)
            b((k*(x+2),y,z+1),(6.7,3.8,7),bark)
            b((k*(x+2),y+1,z+2),(5,3,6),chestnut)
        # Veined mantle and tufted leaves.
        for i in range(3):
            b((k*(29-4*i),3+4*i,-2),(6,16,8),fern,k*(62-i*14))
            b((k*(29-4*i),4+4*i,2),(4.4,15,7),lime,k*(62-i*14))
            b((k*(29-4*i),4+4*i,8),(1.2,12,1.3),fern,k*(62-i*14))
        for i in range(2):
            b((k*(5+i*6),26-4*i,0),(6,15,6),fern,-k*(21+22*i))
            b((k*(5+i*6),27-4*i,2),(4,13,6),lime,-k*(21+22*i))
        # Thick curved stag horns taper to soft, inward-pointing tips.
        for i in range(70):
            t = i/69
            x = 14+45*t-36*t*t
            y = 10+28*t*t
            r = 1.15+6.6*(1-t*t)
            b((k*x,y,6),(r,r,r),bark)
            b((k*x,y+.5,6+r*.32),(r*.8,r*.8,r*.82),chestnut)
        b((k*25,22,6),(3.1,8,4),bark,k*39)
        b((k*30,26,10),(1.1,6,1.2),'f69c67',k*7)
    b((0,5,9),(22,15,16),chestnut)
    b((0,5,12),(21,14,15),rust)
    for k in SIDES:
        eye(b,k*9,7,25,4)
        b((k*14,2,23),(3,2,2),BLUSH)
    laugh(b,-.6,25.8,4.4)
    for k in SIDES:
        b((k*6,18,17),(10,3.7,4),GOLD,k*20)
        b((k*12,22,17),(2.2,2.2,2.2),BUTTER)
    for r,z,color in [(7,18,HONEY),(6.5,19,BUTTER),(4.9,20,BERRY)]:
        cushion(studio,(0,20,z),(r,r,2.2),1.6,color,roll=45)
    b((-1,22,22),(1.3,1.5,.9),MILK)


def time(studio):
    b = studio.bead
    plum, copper = '493463','b45b32'
    # Brass clock with stubby boots, a ridged bezel and a winding key.
    for k in SIDES:
        b((k*18,-39,0),(8,5.5,11),plum)
        b((k*18,-39,5),(7,4.8,10),copper)
        b((k*33,-11,-1),(6,10,8),plum,-k*16)
        b((k*35,-13,0),(5,7,7),copper,-k*16)
    b((0,-6,-2),(36,36,16),plum)
    b((0,-6,0),(35,35,16),copper)
    b((0,-6,4),(34,34,13),'ffb84c')
    b((0,-6,11),(30,30,6),MILK)
    for i in range(160):
        a = i*pi/80
        b((31*sin(a),-6+31*cos(a),10),(2.8,2.8,3.3),GOLD)
    for i in range(12):
        a = i*pi/6
        b((26*sin(a),-6+26*cos(a),14),(1.55,3 if i%3==0 else 2,1.5),plum,-30*i)
    # Hands above the smile point to ten past ten. No numerals or font textures.
    for k in SIDES:
        strand(b,(0,-3,17),(k*(15+2*k),6+k,17),1.95,plum)
        eye(b,k*10,-10,16,4.2,plum)
        b((k*15,-16,15),(3.6,2.4,1.7),BLUSH)
    b((0,-3,18),(3.6,3.6,2.4),copper)
    b((-.4,-2.5,19),(2.4,2.4,2),GOLD)
    smile(b,-21,16.5,6.1,plum)
    b((0,-6,-15),(25,25,5),copper)
    b((0,-6,-16),(23,23,5),plum)
    b((0,-6,-21),(7,7,5),HONEY)
    b((0,-6,-26),(12,3,3),GOLD)
    for k in SIDES:
        for i in range(48):
            a = i*pi/24
            b((k*10+6*sin(a),-6+6*cos(a),-26),(2.2,2.2,2.2),GOLD)
        for j in range(3):
            b((k*12,-20+14*j,-20),(1.7,1.7,1.4),GOLD)
    crown(studio,23,18)


def shapes(studio):
    b = studio.bead
    brick, orange, mango = 'be3d1d','ff7516','ffab22'
    purple, blue = 'a92cb8','2878fa'
    # Mosaic automaton. Its cylindrical joints swing below triangular pauldrons.
    for k in SIDES:
        b((k*13,-32,0),(6,9,7),brick)
        b((k*13,-34,0),(7,4,8),GOLD)
        b((k*14,-40,1),(12,5,12),'692078')
        b((k*14,-38.5,3),(11,6,12),purple)
        b((k*16,-37,13),(3,1.3,1.3),'ff95ea')
        b((k*31,-8,0),(6.5,16,7.5),brick,k*25)
        b((k*33,-13,0),(8,5,9),GOLD,k*25)
        cushion(studio,(k*36,-20,1),(7.5,8,8),4.6,brick,roll=-k*16)
        cushion(studio,(k*36,-19,4),(7,7,6),4,orange,roll=-k*16)
        b((k*31,-18,8),(3.8,5,4),mango,k*25)
        # Bevelled, blue inset triangle on both sides of the shoulder.
        def triangle(r,z):
            return [(k*(30+dx*r),3+dy*r,z) for dx,dy in [(-8,12),(-7,-8),(13,-5)]]
        for side in SIDES:
            outer,inner = triangle(1,9*side),triangle(.73,11*side)
            facet(studio,inner,blue)
            for i in range(3):
                facet(studio,[outer[i-1],outer[i],inner[i],inner[i-1]],GOLD)
                facet(studio,[outer[i-1],outer[i],triangle(1,0)[i],triangle(1,0)[i-1]],HONEY)
        b((k*28,5,11),(1,3,1),'a6e2ff',-k*39)
    cushion(studio,(0,-5,0),(23,22,16),5.5,brick)
    cushion(studio,(0,-3,1),(22.5,20,16),5,orange)
    cushion(studio,(0,-3,15),(21,19,3),2.7,GOLD)
    cushion(studio,(0,-3,16),(19.5,17.4,3),2.6,orange)
    for k in SIDES:
        eye(b,k*9,-3,19,4.35,'571934')
        b((k*13,-10,19),(3.1,2.1,1.3),'f94a35')
        b((k*9,8,19),(3.7,1.2,1.4),BUTTER,k*8)
        b((k*13,18,0),(6,14,7),brick,-k*29)
        b((k*13,19,2),(4,11,6),orange,-k*29)
    laugh(b,-11,19.5,4.4)
    for y in (-25,15):
        cushion(studio,(0,y,0),(23.5,3.8,16.5),3.4,brick)
        cushion(studio,(0,y+.5,0),(23.7,2,17),2,GOLD)
        cushion(studio,(0,y,17),(5,5,2.3),1.8,HONEY)
        cushion(studio,(0,y,18),(3.7,3.7,2.3),1.3,BUTTER)
    star(studio,0,29,6,16,paint=BUTTER)
    # Matching star medallion on the back.
    cushion(studio,(0,-4,-15),(16,15,2),2,HONEY)
    cushion(studio,(0,-4,-16),(14,13,2),2,brick)
    b((0,-4,-18),(10,10,2.4),GOLD)
    b((0,-4,-19),(8,8,2.4),blue)
    star(studio,0,-4,-21,6,paint=BUTTER)


def render(model, folder):
    """Use P13's camera and export settings, staging every file until verified."""
    sheet = Image.new('RGBA',(4*SIZE,SIZE))
    for i,angle in enumerate((0,-62,180,62)):
        studio = Studio(angle)
        model(studio)
        sheet.paste(studio.finish(SIZE),(i*SIZE,0))
    path = folder / ('guardian-'+model.__name__+'.webp')
    sheet.save(path, quality=91, method=6)
    with Image.open(path) as decoded:
        assert decoded.size == sheet.size and decoded.mode == 'RGBA', path
        frames = [decoded.crop((i*SIZE,0,(i+1)*SIZE,SIZE)) for i in range(4)]
    for i,frame in enumerate(frames):
        alpha = frame.getchannel('A')
        assert alpha.getextrema() == (0,255), (path,i)
        l,t,r,b = alpha.getbbox()
        assert min(l,t,SIZE-r,SIZE-b) >= 2, (path,i,alpha.getbbox())
    assert len({art.getchannel('A').tobytes() for art in frames}) == 4, path
    print(path.name,path.stat().st_size,flush=True)
    assert 1000 < path.stat().st_size <= 100*1024, path
    return frames


def build(models):
    RAW.mkdir(exist_ok=True,parents=True)
    DOC.mkdir(exist_ok=True,parents=True)
    page = Image.new('RGB',(1350,60+270*len(models)),'#fff6e2')
    d = ImageDraw.Draw(page)
    title = ImageFont.truetype('arialbd.ttf',21)
    label = ImageFont.truetype('arialbd.ttf',16)
    for x,name in [(112,'Original'),(360,'Battle / 260 px'),(611,'Left'),(821,'Back'),
                   (1031,'Right'),(1240,'Map / 82 px')]:
        d.text((x,30),name,'#493752',title,anchor='mm')
    with TemporaryDirectory(dir=RAW) as tmp:
        folder = Path(tmp)
        for row,model in enumerate(models):
            key = model.__name__
            y = 195+row*270
            d.rounded_rectangle((8,y-130,1342,y+130),18,['#fffcf6','#faecd9'][row%2])
            d.text((112,y+105),key.upper(),'#734c57',label,anchor='mm')
            original = Image.open(ASSETS/'sprites'/('boss_'+key+'.png')).convert('RGBA')
            paste(page,original,112,y-10,200)
            frames = render(model,folder)
            # Static crop at the resting BattleScene position. No HUD or tween.
            arena = Image.open(ASSETS/'arena-2.5d'/(key+'-v01.webp')).convert('RGB')
            tile = arena.crop((570,140,830,400))
            tile = Image.blend(tile,Image.new('RGB',tile.size,'#1b1530'),.18)
            ImageDraw.Draw(tile,'RGBA').ellipse((20,220,240,270),(0,0,0,77))
            paste(tile,frames[0],130,130,260)
            page.paste(tile,(230,y-130))
            for j,art in enumerate(frames):
                if j:
                    paste(page,art,401+210*j,y,210)
                cx,cy = 1192+96*(j%2),y-48+96*(j//2)
                d.rounded_rectangle((cx-46,cy-46,cx+46,cy+46),12,['#cbe6d1','#574568'][j//2])
                paste(page,art,cx,cy,82)
        contact = folder/'contact.webp'
        page.save(contact,quality=94,method=6)
        with Image.open(contact) as decoded:
            decoded.load()
            assert decoded.size == page.size
            decoded.save(RAW/'contact.png')
        for path in folder.glob('guardian-*.webp'):
            path.replace(OUT/path.name)
        contact.replace(DOC/contact.name)


if __name__ == '__main__':
    build([feelings, body, numbers, weather, bugs, time, shapes])
