"""P25 clay shapes and time. Run via pack_classroom_actors.py."""
from math import cos, sin, tau
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
import frost_actors as studio
from frost_actors import (SIDES, INK, MILK, GOLD, PINK, SNOW, NAVY, RED,
                          bead, block, cord, arc, eyes, smile)
from playroom_actors import panel, loft
from shape_profiles import PROFILES


def token(name, rim, candy, z, spacing, size, glint):
    """A two-tone sorter piece with the matching shape embossed on the reverse."""
    pastel, path = PROFILES[name]
    top, bottom = min(y for x,y in path), max(y for x,y in path)
    span = max(x for x,y in path)-128

    def layer(scale, y, depth, color, bevel):
        s = 46*scale/span
        panel([((x-128)*s, ((top+bottom)/2-v)*s) for x,v in path], y,depth,color,bevel)

    layer(1,0,10,rim,4)
    layer(.94,-8,5,candy,3.8)
    layer(.98,1,3,pastel,2)
    layer(.83,9,3,candy,2.4)
    layer(.52,12,1.8,pastel,1.6)
    eyes(-13,z,spacing,size,0)
    smile(-13,z-size*1.95,size*.93)
    x,h,angle = glint
    bead((x,-13,h),(2.3,1,5.1),MILK,angle)


def circle():
    token('circle','e37614','ffb51c',3,14,6,(-25,24,44))


def square():
    token('square','1566ba','30bfed',2,15,6.3,(-32,31,45))


def triangle():
    token('triangle','208447','83d72d',-9,10,4.7,(-7,12,30))


def rectangle():
    token('rectangle','6033ac','a480fa',4,15,5.5,(-31,14,75))


def star():
    token('star','e44c13','ff941d',-3,9,4.3,(-2,22,17))


def heart():
    token('heart','c71e53','ff527d',6,14,5.8,(-28,27,53))


SHAPES = {fn:(6,-6,57,2.24) for fn in (circle,square,triangle,rectangle,star,heart)}


def disc(x,y,z,r,depth,color):
    panel([(x+r*cos(i*tau/48),z+r*sin(i*tau/48)) for i in range(48)],
          y,depth,color,min(depth*.85,r*.15))


def watch():
    # A violet leather strap with keeper, pin holes, buckle and winding crown.
    block((0,2,0),(13,5,52),'6e399c',4)
    block((0,-2,0),(10,2,49),'ac71d4',2)
    block((0,2,48),(16,6,6),GOLD,3)
    block((0,0,48),(12,7,3),'6e399c',2)
    block((0,-6,49),(1.6,2,4),MILK,1.5)
    block((0,1,35),(14.5,7,4.5),'542877',2)
    for z in (-33,-40,-47):
        disc(0,-4,z,2.1,1,'422159')
    block((29,0,2),(4,5,6),'db722b',2.5)
    disc(0,0,0,29,9,'b95724')
    disc(0,-6,0,28,6,GOLD)
    disc(0,-11,0,24,3,MILK)
    disc(0,9,0,21,2.5,GOLD)
    for i in range(12):
        a = i*tau/12
        bead((21*sin(a),-14,21*cos(a)),(1.2,1,2.1),NAVY,30*i)
    for x,z in [(-9,9),(12,12)]:
        cord([(0,-15,1),(x,-15,z)],1.8,NAVY)
    bead((0,-17,1),(2.6,1.5,2.6),RED)
    eyes(-14,-6,9,3.8,0)
    smile(-14,-13,3.1)


def hourglass():
    # Pinched glass, a falling stream and a mound visible through either face.
    for k in SIDES:
        block((0,0,k*40),(35,15,7),'b35722',4)
        block((0,0,k*42),(35.5,15.5,5),GOLD,4)
        block((0,0,k*34),(28,12,3),'754130',2)
        # Rear enamel inlays and brass studs on the two wooden end caps.
        block((0,15,k*42),(30,2,3.8),'295585',1.8)
        for x in (-24,0,24):
            bead((x,17,k*42),(2.1,1.3,2.1),GOLD)
    glass = [(-33,0,0),(-33,23,10),(-30,25,11),(-21,24,11),(-16,21,10),
             (-5,8,6),(0,5,5),(5,8,6),(16,21,10),(21,24,11),(30,25,11),
             (33,23,10),(33,0,0)]
    loft(glass,'7de6ff')
    for k in SIDES:
        panel([(-19,22),(19,22),(16,16),(0,1),(-16,16)],k*8,4,'ffc21e',1.3)
        panel([(-22,-31),(-19,-24),(0,-13),(19,-24),(22,-31)],k*8,4,GOLD,1.5)
        cord([(0,k*y,z) for y,z in [(11,6),(8,3),(5,0),(6,-5),(10,-16)]],1.6,GOLD)
        for side in SIDES:
            arc((side*21,k*6,27),(side*22,k*7,19),(side*18,k*7,16),1.2,SNOW)
    eyes(-12,23,9,3.9,0)
    smile(-12,15,3)


def calendar():
    block((0,5,-4),(40,7,38),'a12a43',5)
    block((0,-1,-5),(38,7,36),'ffcb8d',4)
    block((0,-7,-5),(37,3,35),MILK,2.5)
    block((0,-3,25),(40,9,10),RED,4)
    for k in SIDES:
        disc(21*k,-12,26,5,1.5,'88233d')
        cord([(k*21,-14+12*(1-cos(tau*i/40)),26+17*sin(tau*i/40))
              for i in range(21)],3.3,GOLD)
    for i in range(5):
        for j in range(2):
            block(((i-2)*13,-10,6-j*12),(4.5,1.2,4.3),
                  RED if (i,j)==(3,1) else '7ca5bd',1)
    eyes(-10,-21,12,4.7,0)
    smile(-10,-30,4)
    panel([(22,-39),(36,-25),(22,-25)],-11,1.8,'ffb649',1.2)


def morning():
    # A fan of first light rising between two overlapping spring hills.
    bead((0,0,-5),(43,10,26),'ffac8a')
    block((0,0,-24),(40,16,7),'29ad62',5)
    for k in SIDES:
        for i in range(-3,4):
            a = i*tau/16
            cord([(r*sin(a),k*6,r*cos(a)-6) for r in (26,36 if i%2 else 41)],3,GOLD)
        disc(0,k*8,-6,23,4,'ffdd36')
        panel([(-49,-21),(-29,0),(-24,0),(26,-31),(-46,-31)],k*12,6,'92d937',4)
        panel([(-26,-31),(16,2),(22,2),(49,-19),(47,-31)],k*16,6,'29ad62',4)
    eyes(-12,5,8,3.4,0)
    smile(-12,-1,3)


def afternoon():
    # Air between the high sun and the meadow, with small clouds at the sides.
    block((0,0,-9),(28,7,36),'3bcafe',6)
    disc(0,0,21,28,7,'3bcafe')
    for k in SIDES:
        for i in range(8):
            a = i*tau/8
            cord([(r*sin(a),k*8,21+r*cos(a)) for r in (20,24)],2.2,'ffed66')
        disc(0,k*9,21,17,4,'ffcf16')
        panel([(-33,-45),(-32,-26),(-14,-10),(26,-45)],k*7,6,'88da37',4)
        panel([(-22,-45),(12,-16),(34,-30),(34,-45)],k*11,5,'20ab55',4)
        for x,z,r in [(22,-6,6),(30,-3,8),(37,-6,5)]:
            bead((k*x,0,z-4*k),(r,9,r),SNOW)
    eyes(-13,23,6,3,0)
    smile(-13,17,2.7)


def evening():
    # The last sliver of an orange sun, distant peaks and a reflection on water.
    bead((0,0,3),(40,9,21),'cd6293')
    shore = [(-51,-10),(51,-10),(38,-29),(-38,-29)]
    panel([(-49,-11),(49,-11),(37,-28),(-37,-28)],0,19,'47358c',4)
    for k in SIDES:
        for x,z,w in [(-23,13,16),(22,6,22),(-32,3,17)]:
            block((x,k*6,z),(w,2.8,2.4),'ff947a',2.2)
        disc(4,k*9,-4,20,4,'ff6620')
        disc(4,k*13,-4,16,2,'ffb730')
        panel([(-51,-17),(-32,6),(-2,-12),(28,3),(51,-17)],k*15,4,'64458e',3)
        panel(shore,k*18,5,'5346ac',4)
        for x,z,w in [(4,-11,15),(1,-17,10),(5,-23,6)]:
            block((x,k*23,z),(w,2,1.8),'ff9652',1.6)
    for x in (-2,10):
        arc((x-3,-15,5),(x,-17,1),(x+3,-15,5),1.25,INK)
    arc((1,-15,0),(4,-17,-4),(7,-15,0),1.1,INK)


def night():
    # A curved moon cut from two arcs, tucked into a starry blue sky.
    bead((-6,0,7),(34,9,38),'282161')
    bead((18,0,-8),(24,9,28),'323587')
    moon = [(-5+25*cos(i*tau/64),10+25*sin(i*tau/64)) for i in range(16,65)]
    moon += [(20+25*cos(i*tau/64),35+25*sin(i*tau/64)) for i in range(47,32,-1)]
    for k in SIDES:
        panel(moon,k*10,4,'ffe677',2)
        for x,z,r in [(20,17,7),(5,32,4),(-31,24,4),(31,-1,4),(-25,-12,3)]:
            panel([(x+s*sin(i*tau/8),z+s*cos(i*tau/8)) for i,s in enumerate([r,.36*r]*4)],
                  k*6,4,'fff5bd',.65)
        panel([(-42,-39),(-40,-26),(-29,-17),(-5,-28),(17,-12),(42,-29),(39,-39)],
              k*8,7,'535599',4)
    arc((-25,-14,10),(-21,-15,4),(-17,-14,10),1.35,INK)
    bead((-22,-14,3),(3,1.6,1.7),PINK)
    arc((-15,-14,4),(-13,-15,1),(-11,-14,4),1.05,INK)


TIME = {watch:(9,-12,57,2.42), hourglass:(8,-12,57,2.25), calendar:(13,-18,57,2.25),
        morning:(8,-9,51,2.4), afternoon:(7,-10,52,2.3),
        evening:(8,-10,47,2.5), night:(7,-11,51,2.25)}


if __name__ == '__main__':
    folder, *names = sys.argv[sys.argv.index('--')+1:]
    views = {**SHAPES, **TIME}
    models = {fn.__name__:fn for fn in views}
    studio.render(Path(folder).resolve(), [models[n] for n in names] if names else views, views=views)
