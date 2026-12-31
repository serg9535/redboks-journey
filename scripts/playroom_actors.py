"""Original toys and clothes for the P20 studio. See pack_playroom_actors.py."""
from math import cos, sin, pi, tau, radians
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
import frost_actors as studio
from frost_actors import (SIDES, INK, MILK, GOLD, PINK, SNOW, BLUE, NAVY, WOOD,
                          bead, arc, cord, clay, eyes, smile, block as slab)
from build_redbok import lathe, solid

CHERRY, LEMON, GRASS, ROSE = 'ed2140', 'ffcb24', '8bd31b', 'fe5587'


def panel(outline, y, depth, color, radius=1.5):
    """Cut a soft-edged shape from a slab parallel to the picture plane."""
    n = len(outline)
    verts = [(x,k*depth,z) for k in SIDES for x,z in outline]
    faces = [tuple(range(n)), tuple(range(n,2*n))]
    for i in range(n):
        j = (i+1) % n
        faces.append((i,j,n+j,n+i))
    obj = solid(studio.coll,'Panel',studio.root,(0,y,0),clay(color),verts,faces)
    edge = obj.modifiers.new('Rolled edges','BEVEL')
    edge.width, edge.segments = radius, 5
    obj.modifiers.new('Flat faces','WEIGHTED_NORMAL')
    return obj


def loft(rows, color, origin=(0,0,0), folds=0):
    """Rows run from bottom to top as (height, half width, half depth)."""
    def surface(t,a):
        h,w,d = rows[round(t*(len(rows)-1))]
        r = 1 + folds*cos(12*a)
        return w*r*cos(a), d*r*sin(a), h
    return lathe(studio.coll,'Form',studio.root,origin,clay(color),surface,len(rows)-1,96)


def bow(x,y,z,r,color):
    for k in SIDES:
        bead((x+k*r*.78,y,z),(.78*r,.4*r,.73*r),color,35*k)
        bead((x+k*r*.96,y-.05*r,z+.33*r),(.55*r,.35*r,.54*r),color)
    bead((x,y-.25*r,z),(.46*r,.44*r,.48*r),color)


def balloon():
    def skin(t,a):
        r = 31*sin(pi*t)*(1-.29*cos(pi*t))
        return r*cos(a), r*sin(a), -34*cos(pi*t)
    lathe(studio.coll,'Balloon',studio.root,(0,0,14),clay('ff2038'),skin)
    cord([(6*sin(6*t),3*sin(3*t),-24-25*t) for t in (i/40 for i in range(41))],1.45,'913053')
    loft([(-26,0,0),(-26,6,6),(-25,6,6),(-18,1,1),(-17,0,0)],CHERRY)
    bead((0,0,-20),(4,4,2),'c6093c')
    for k in SIDES:
        arc((k*7,-30.5,16),(k*12,-31.5,26),(k*17,-26.5,16),1.9,INK)
        bead((k*17,-25,11),(4.5,2.3,2.3),'ffa599')
    smile(-29.5,10,5.5)
    glint = bead((-13,-23,34),(3.1,2.4,8),'fff1df',40)
    glint.rotation_euler.x = radians(33)
    bead((-20,-23,28),(2.3,2,2.3),MILK)


def doll():
    skin, hair, fringe = 'ffc698', 'a4451a', 'd86718'
    bead((0,3,18),(28,21,28),hair)
    bead((0,-7,16),(24,20,21),skin)
    eyes(-25.5,16,9,3.8,2)
    smile(-25.5,9,3.4)
    for k in SIDES:
        bead((k*34,3,12),(12,12,17),fringe,-k*23)
        bead((k*38,-2,11),(8,9,13),hair,-k*25)
        bow(k*29,-8,26,6.6,CHERRY)
        bead((k*18,-13,30),(7,7,13),hair,-k*41)
        bead((k*19,-2,-12),(8,10,9),CHERRY)
        cord([(k*19,-4,-14),(k*30,-9,-21)],5.4,skin)
        bead((k*30,-10,-21),(6.5,6,6),skin)
        bead((k*17,-15,-34),(10,12,11),WOOD)
        bead((k*17,-24,-34),(8,4,9),'76352a')
    for i in range(3):
        bead((-10+i*8,-18,34),(7,7,12-i),fringe,38)
    bead((0,0,-16),(18,15,16),CHERRY)
    bead((0,-4,-5),(17,14,4),MILK)
    bead((0,0,-31),(31,19,6),MILK)
    bead((0,0,-28),(29,18,10),ROSE)
    bow(0,-16,-19,7,CHERRY)


def kite():
    # Four inflated panels meet along the raised spars. The reverse shows the frame.
    tips = [(15,48),(42,10),(-5,-16),(-34,25)]
    for i, color in enumerate([LEMON,BLUE,GRASS,CHERRY]):
        a,b = tips[i],tips[(i+1)%4]
        panel([a,b,(5,18)],0,3,color)
        cord([(5,4,18),(a[0],4,a[1])],1.8,WOOD)
        bead((a[0],0,a[1]),(2.7,3.2,2.7),GOLD)
    bead((5,-3,18),(15,3.8,12),LEMON)
    eyes(-6.3,19,6.5,2.7,1.3,5)
    smile(-6.5,14,2.6,5)
    arc((-5,0,-14),(-12,1,-39),(-37,1,-46),1.6,WOOD)
    for x,z,color in [(-9,-23,CHERRY),(-18,-35,LEMON),(-31,-44,BLUE)]:
        bow(x,0,z,5.4,color)


def block():
    # Each painted side has its own raised bevel and wood grain.
    slab((0,0,0),(32,32,32),'f5aa46',4)
    for k in SIDES:
        red = 'f84026' if k < 0 else GRASS
        blue = BLUE if k > 0 else '884bde'
        slab((0,k*31,0),(30,2,30),red,1.95)
        slab((k*31,0,0),(2,30,30),blue,1.95)
        for j in range(-1,2):
            x = j*16
            arc((x-5,k*33,-25),(x+8,k*33,j*15),(x-2,k*33,25),
                .77,'df341c' if k < 0 else '70b82c')
            arc((k*33,x+4,-25),(k*33,x-7,j*10),(k*33,x,25),
                .77,'1273c7' if k > 0 else '7534bc')
    slab((0,0,31),(30,30,2),LEMON,1.95)
    for j in range(-1,2):
        arc((-25,14*j,33),(6,14*j+6,33),(25,14*j-3,33),.8,GOLD)


def puzzle():
    # Trace the same circular cut in both adjacent pieces. Additional perimeter
    # tabs and sockets keep the jigsaw recognizable even as a silhouette.
    def cut(a,b,tab):
        x,z = a
        u,v = (b[0]-x)/38,(b[1]-z)/38
        path = [a]
        if tab:
            for i in range(25):
                angle = -2.57+i*5.14/24
                s,t = 19+7*sin(angle),tab*(5.9+7*cos(angle))
                path.append((x+u*s-v*t,z+v*s+u*t))
        return path
    for i,(l,r,b,t,color,tabs) in enumerate([
            (-38,0,0,38,CHERRY,(-1,1,-1,0)),(0,38,0,38,LEMON,(1,0,0,-1)),
            (-38,0,-38,0,GRASS,(0,1,1,0)),(0,38,-38,0,BLUE,(0,-1,-1,-1))]):
        points = [(l,b),(r,b),(r,t),(l,t)]
        outline = []
        for j,tab in enumerate(tabs):
            outline.extend(cut(points[j],points[(j+1)%4],tab))
        panel([(x-7,z-7) for x,z in outline],i%2*.6,5,color,1.3)


def drum():
    loft([(-28,0,0),(-28,37,37),(-26,39,39),(19,39,39),(20,0,0)],CHERRY)
    for h in (-26,18):
        loft([(-4,0,0),(-4,39,39),(-3,42,42),(2,42,42),(4,40,40),(4,0,0)],
             GOLD,(0,0,h))
    bead((0,0,21),(39,39,2.8),MILK)
    knots = []
    for i in range(16):
        a = i*tau/16
        p = (40*sin(a),-40*cos(a),-20 if i%2 else 12)
        knots.append(p)
        bead(p,(3.4,)*3,GOLD)
    for i,p in enumerate(knots):
        q = knots[(i+1)%16]
        arc(p,tuple((a+b)*.54 for a,b in zip(p,q)),q,1.85,LEMON)
        if i%2:
            a = i*tau/16
            bead((39*sin(a),-39*cos(a),-12),(8,3,9),BLUE).rotation_euler.z = a
    for x,y in [(-18,6),(-8,-16)]:
        cord([(x,y,29),(x+46,y+18,42)],2.8,WOOD)
        bead((x,y,29),(6.6,)*3,CHERRY)


TOYS = {balloon:(6,0,58,2.2), doll:(9,0,56,2.25), kite:(6,-6,42,2.28),
        block:(25,-34,61,2.35), puzzle:(9,-8,47,2.32), drum:(22,-6,62,2.34)}
def hat():
    loft([(-23,0,0),(-24,28,26),(-23,52,43),(-21,57,46),(-19,58,47),
          (-17,57,46),(-15,52,43),(-12,33,30),(-11,0,0)],GOLD)
    loft([(-15,0,0),(-15,34,32),(-5,33,31),(6,31,29),(16,27,25),
          (23,20,19),(27,13,12),(29,0,0)],LEMON)
    loft([(-13,0,0),(-13,34,32),(-12,35,33),(-4,34,32),(-3,33,31),(-3,0,0)],CHERRY)
    eyes(-27,10,10,4,3)
    smile(-29.5,3,3.8)
    bow(29,-22,-4,10,CHERRY)


def shirt():
    blue, trim = '258af1','6bcaff'
    # Short, flared sleeves with bright contrasting cuffs.
    panel([(-30,-36),(30,-36),(26,4),(40,-4),(50,15),(19,34),
           (-19,34),(-50,15),(-40,-4),(-26,4)],0,10,blue,4)
    for k in SIDES:
        slab((43*k,0,7),(2.3,10.4,11),SNOW,2).rotation_euler.y = radians(k*28)
    panel([(-17,35),(17,35),(0,20)],-8,3,NAVY)
    for k in SIDES:
        panel([(k*14,39),(k*22,29),(k*11,18),(0,24)],-11,4,trim,2)
    slab((0,0,35),(15,8,3),trim,2.7)
    eyes(-10,10,10,4,0)
    smile(-10,2,3.7)
    slab((0,-10,-20),(2,1.3,15),trim,1)
    for z in (-10,-20,-30):
        bead((0,-12,z),(3,2,3),GOLD)
    panel([(11,-9),(24,-9),(24,-20),(17,-24),(11,-20)],-10,2.3,'1166c9')
    slab((17.5,-12,-10),(7,1.5,2),trim,1.4)


def dress():
    # Puff sleeves, a scalloped collar, gathered waist and cream petticoat.
    loft([(-8,0,0),(-8,19,12),(10,22,15),(30,24,14),(37,18,11),
          (37,0,0)],ROSE)
    for k in SIDES:
        bead((k*28,0,25),(11,12,12),'ff7098',-k*28)
        bead((k*31,0,17),(9,10,3.4),MILK,-k*24)
        bead((k*9,-10,35),(11,6,5.6),MILK,-k*17)
    bead((0,0,36),(16,11,4),MILK)
    bead((0,-1,38),(11,9,2.5),'b32156')
    eyes(-13.8,20,8,3.4,2)
    smile(-14.6,13,3.2)
    loft([(-42,0,0),(-42,38,24),(-41,42,27),(-39,43,27),(-35,41,26),(-30,0,0)],
         MILK,folds=.055)
    loft([(-38,0,0),(-38,37,24),(-36,41,26),(-33,41,26),(-21,35,23),
          (-9,26,17),(0,18,12),(0,0,0)],'ff7296',folds=.052)
    loft([(-33,0,0),(-33,41,26),(-32,41.4,26.4),(-29,40,25.6),(-28,0,0)],
         MILK,folds=.052)
    bead((0,0,1),(22,15,5),'ce114b')
    bow(0,-16,1,8.5,CHERRY)


def socks():
    # Stagger the pair so both toes and both rolled cuffs show.
    for k in SIDES:
        x,y,z = k*17,-k*9,-k*5
        loft([(-25,0,0),(-25,14,14),(24,15,15),(28,15,15),(28,0,0)],MILK,(x,y,z))
        loft([(20,0,0),(20,16,16),(22,18,18),(33,18,18),(35,16,16),
              (35,12,12),(33,11,11),(24,11,11),(24,0,0)],ROSE,(x,y,z),.025)
        bead((x,y,z+28),(12,12,2),'951644')
        bead((x,y+5,z-21),(15,14,14),ROSE)
        bead((x,y-12,z-22),(16,29,14),MILK)
        bead((x,y-32,z-23),(15.6,13,13.3),'ff7591')
        eyes(y-14,z+9,5.8,2.8,2,x)
        smile(y-15,z+3,2.6,x)


def coat():
    # A lined hood, long sleeves, twin patch pockets and wooden toggles.
    honey, trim = 'ff9515','ffce48'
    bead((0,6,27),(29,17,21),honey)
    bead((0,-4,30),(22,11,13),'a44219')
    panel([(-35,-43),(35,-43),(25,23),(17,29),(-17,29),(-25,23)],0,12,honey,4)
    for k in SIDES:
        sleeve = slab((32*k,0,0),(10,10,29),honey,6)
        sleeve.rotation_euler.y = radians(-24*k)
        slab((42*k,0,-22),(10.8,11,6),trim,3).rotation_euler.y = radians(-24*k)
        panel([(0,23),(k*20,42),(k*29,28),(k*12,18)],-12,5,trim,3)
        slab((21*k,-12,-24),(9,3,10),'ef7606',2.8)
        slab((21*k,-14,-16),(9.5,3,4),trim,2.9)
    eyes(-12,11,10,4,0)
    smile(-12,3,3.7)
    slab((0,-12,-23),(1.6,1,19),'ce5608',.8)
    for z in (-10,-22,-34):
        slab((0,-13,z),(8,2,2.5),'83381b',1.8)
        bead((-3,-15,z),(3.9,3,4),WOOD)
        bead((-4,-18,z+1),(1.3,.7,1.3),trim)


def trousers():
    denim, trim = '3266c7','87bdff'
    panel([(-39,-42),(-7,-42),(-4,-5),(4,-5),(7,-42),(39,-42),
           (28,38),(-28,38)],0,12,denim,4)
    slab((0,0,36),(29,13,7),'23469d',4)
    for k in SIDES:
        slab((k*23,0,-38),(17,13,6),trim,3).rotation_euler.y = radians(k*4)
        slab((k*15,0,36),(3,14,7),denim,2.4)
        arc((k*17,-12,28),(k*18,-13,17),(k*29,-11,16),2,trim)
        panel([(k*5,21),(k*25,21),(k*25,5),(k*15,0),(k*5,5)],12,2,'23469d')
        arc((k*6,14,17),(k*15,14,10),(k*24,14,17),1.2,trim)
    bead((0,-13,36),(4,2,4),GOLD)
    eyes(-12,14,10,4,0)
    smile(-12,6,3.7)


def skirt():
    plum, lilac = '9041bd','ffabee'
    # A wide open waistband with a fluted hem, no bodice or sleeves.
    loft([(-38,0,0),(-38,49,29),(-37,53,31),(-34,54,32),(0,32,20),
          (19,18,12),(21,0,0)],plum,folds=.055)
    loft([(-32,0,0),(-32,54,32),(-28,51.5,30.5),(-27,0,0)],lilac,folds=.055)
    loft([(16,0,0),(16,19,12),(17,21,14),(28,20,13),(30,18,12),
          (30,15,9),(28,14,9),(19,14,9),(19,0,0)],'ad54cc')
    bead((0,0,23),(15,10,3),'571d72')
    eyes(-23,2,11,4,2.5)
    smile(-25,-6,4)
    bow(15,-10,21,7,lilac)
    for k in SIDES:
        slab((15+k*4,-12,13),(2.6,2,8),lilac,1.8).rotation_euler.y = radians(-k*23)


CLOTHES = {hat:(12,-7,57,2.56), shirt:(10,-4,50,2.26), dress:(11,-3,58,2.2),
           socks:(20,-18,43,2.48), coat:(9,0,52,2.4), trousers:(11,-5,55,2.2),
           skirt:(15,-5,58,2.32)}


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--')+1:]
    views = {**TOYS, **CLOTHES}
    studio.render(Path(args[0]).resolve(), views, views=views)
