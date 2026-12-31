"""Clay insects and weather for Redbok. Rebuild with pack_garden_actors.py."""
from math import cos, sin, pi, tau, radians
from pathlib import Path
import sys

from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
import frost_actors as studio
from frost_actors import (SIDES, INK, MILK, PINK, SNOW, BLUE, NAVY,
                          bead, arc, cord, clay, eyes, smile)
from playroom_actors import LEMON, GRASS, panel, loft
from build_redbok import lathe

COCOA, LIME, MINT, HONEY = '522032', 'bbeb27', '14b04b', 'ffbd0b'


def oval_between(start, end, width, depth, color):
    """Align the long axis of a flattened bead with a limb or wing."""
    a, b = Vector(start), Vector(end)
    part = bead((a+b)/2, (width,depth,(b-a).length/2),color)
    part.rotation_euler = (b-a).to_track_quat('Z','Y').to_euler()
    return part


def feelers(y,z,spread,height,color,tip):
    for k in SIDES:
        end = (k*spread,y+2,z+height)
        arc((k*6,y,z),(k*7,y-3,z+height+1),end,1.65,color)
        bead(end,(3.4,)*3,tip)


def ladybug():
    # A lacquer-red split shell with inset spots following its curved surface.
    shell = bead((0,6,0),(32,34,29),'f31b2e')
    bead((0,6,-9),(32,34,19),INK)
    cord([(0,6+34*sin(i*.05),29*cos(i*.05)) for i in range(-30,34)],1.35,INK)
    for k in SIDES:
        for a,b,r in [(.6,-.46,6.6),(.48,.45,6.8),(1.19,.04,7),(.85,1.1,5)]:
            v = Vector((k*sin(a)*cos(b),sin(b),cos(a)*cos(b)))
            spot = bead(shell.location+Vector((32*v.x,34*v.y,29*v.z)),(r,r,1.75),INK)
            spot.rotation_euler = v.to_track_quat('Z','Y').to_euler()
        for y in (-17,3,23):
            arc((k*16,y,-10),(k*34,y,-13),(k*31,y-4,-24),3,INK)
            bead((k*31,y-5,-24),(4,6,3.8),INK)
    bead((0,-26,1),(23,19,19),'30203d')
    for k in SIDES:
        bead((k*9,-41,7),(7.7,4.6,8.5),MILK)
    eyes(-45,7,9,4.4,3.5)
    smile(-45,-1,3.7)
    feelers(-28,15,16,16,INK,INK)


def bee():
    # The long axis of the striped abdomen slopes down behind the face.
    def belly(t,a):
        r = 19*sin(pi*t)**.82
        return r*cos(a),r*sin(a),-30*cos(pi*t)
    body = lathe(studio.coll,'Bumble',studio.root,(0,11,-7),clay(HONEY),belly,60,64)
    body.rotation_euler.x = radians(-112)
    body.data.materials.append(clay('381e2b'))
    for f in body.data.polygons:
        f.material_index = int(-13 < f.center.z < -3 or 7 < f.center.z < 17 or f.center.z > 25)
    bead((0,39,-18),(5,9,5),INK)
    for k in SIDES:
        for y,z in [(-12,-10),(0,-16),(13,-21)]:
            arc((9*k,y,z+6),(16*k,y,z-5),(13*k,y-4,z-10),2.65,COCOA)
        oval_between((4*k,1,6),(26*k,22,44),11,6,'a5edff')
        oval_between((6*k,4,5),(21*k,38,27),9,5,'5cd2ff')
    bead((0,-19,7),(21,21,21),HONEY)
    eyes(-38,9,8,4,2.4)
    smile(-39,1.7,3.9)
    feelers(-23,22,13,16,COCOA,COCOA)


def grasshopper():
    bead((0,5,-4),(12,34,11),GRASS)
    bead((0,-14,0),(15,17,14),MINT)
    for k in SIDES:
        oval_between((k*7,-16,8),(k*7,39,-6),8,5,'65c618')
        # Enlarged folded hind legs and two pairs of shorter walking legs.
        knee = (k*16,22,20)
        oval_between((k*10,-6,-12),knee,5.4,5,LIME)
        bead(knee,(4,)*3,MINT)
        cord([knee,(k*19,35,-24)],2.8,MINT)
        cord([(k*19,35,-24),(k*20,42,-24)],2.8,GRASS)
        for y in (-19,-3):
            arc((k*8,y,-4),(k*18,y,-5),(k*18,y-5,-24),2.35,MINT)
            cord([(k*18,y-5,-24),(k*18,y-11,-24)],2.5,GRASS)
        arc((k*6,-27,15),(k*11,-26,34),(k*17,-12,39),1.6,'326333')
    bead((0,-26,6),(17,16,17),LIME)
    for k in SIDES:
        bead((k*9,-37,11),(7,6,8),MILK)
    eyes(-42,11,9,4,6)
    smile(-41,3,3.3)


def dragonfly():
    # Four long, narrow wings fan out across a curved, jointed blue tail.
    for k in SIDES:
        for z,y,h,col in [(10,3,29,'9afcff'),(7,8,-8,'70cffe')]:
            oval_between((k*3,0,z),(k*52,y,h),7.8,3.9,col)
            arc((k*6,-2,z),(k*25,y/2-6,(z+h)/2),(k*44,y-4,h-.15*(h-z)),1.1,'358ccd')
    for j in range(7):
        r = 7-j*.47
        bead((-j*j*.48,2+j*2,4-j*8+j*j*.27),(r,r,7),BLUE if j%2 else '1559c2',j*5)
    bead((0,-1,8),(10,9,13),'0f93c7')
    bead((0,-8,19),(15,14,14),'24cbe5')
    for k in SIDES:
        bead((k*8,-18,22),(7.2,6,8),MILK)
    eyes(-23,22,8,4.2,7)
    smile(-21,14,3.3)


def caterpillar():
    # A rising head, arched back and little tangerine feet.
    for j,(y,z,r) in enumerate([(-17,-5,14),(-4,-10,13),(9,-5,14),(22,-2,13),
                                (34,-7,11),(43,-12,8)]):
        bead((0,y,z),(r,r,r),GRASS if j%2 else MINT)
        for k in SIDES:
            bead((k*(r-1),y,z+3),(2,4,4),LEMON)
            bead((k*7,y,z-r+1),(4.5,5,5),'ff7615')
    bead((0,-28,11),(20,19,20),LIME)
    eyes(-45,13,8,4,2.5)
    smile(-46,5,3.8)
    feelers(-30,25,15,15,MINT,'ff7718')


def ant():
    rust, leg = 'c54525','64222c'
    bead((0,28,0),(16,20,16),'8d2b24')
    bead((0,9,-3),(7,10,7),leg)
    bead((0,-4,0),(11,14,11),rust)
    for k in SIDES:
        for j in (-1,0,1):
            knee = (k*15,-4+j*14,0)
            foot = (k*21,-4+j*23,-21)
            cord([(k*6,-4+j*6,0),knee,foot],2.65,leg)
            bead(foot,(3.8,5,3),leg)
    bead((0,-26,6),(19,18,18),'ec5926')
    eyes(-42,8,7.5,3.8,2.5)
    smile(-43,1,3.4)
    for k in SIDES:
        arc((k*7,-28,18),(k*11,-31,39),(k*19,-34,31),2.2,leg)
        bead((k*19,-34,31),(3.3,)*3,rust)


def sun():
    # Eight long golden shafts with a smaller, butter-yellow heart.
    for i in range(8):
        a = i*tau/8
        cord([(r*sin(a),0,r*cos(a)) for r in (18,44)],5.2,'ff8f10')
        bead((37*sin(a),-3,37*cos(a)),(3.4,3.5,11),LEMON,45*i)
    bead((0,0,0),(26,16,26),'ff8312')
    bead((0,-4,0),(24,16,24),'ffe535')
    for k in SIDES:
        arc((k*5,-19,3),(k*9,-20,11),(k*13,-17,3),1.9,INK)
        bead((k*13,-17,-2),(4,2,2.5),'ff7742')
    smile(-19,-5,5)


def rain():
    # The tips run into the base of the storm cloud to keep a single outline.
    for x,y,z,r,c in [(-26,0,8,17,'8189bf'),(24,2,11,19,'777bb5'),
                      (-6,2,18,24,'a5acd8'),(5,-8,8,19,'969dd1')]:
        bead((x,y,z),(r,.85*r,r),c)
    bead((0,0,3),(40,16,14),'717ab1')
    eyes(-23,10,7,3.3,3,5)
    smile(-24,4,3,5)
    for i,x in enumerate((-28,-10,9,28)):
        z = -29 if i%2 else -37
        base = [(z-7*cos(a),7*sin(a),7*sin(a)) for a in (i*pi/24 for i in range(13))]
        drop = loft(base+[(z+3,6.8,6.8),(z+7,5.6,5.6),(-9,2,2),(-3,1.7,1.7),(0,0,0)],
                    '0b9eff',(x,0,0))
        drop.rotation_euler.y = radians(10)
        bead((x+z*.17-2,-6,z+3),(1.6,1.5,3.5),'acffff',12)


def wind():
    # Puffed cheeks exhaling a pair of opposed scrolls.
    bead((-25,0,5),(21,16,21),'76dfef')
    bead((-36,2,1),(15,12,14),'aff6ff')
    bead((-18,1,16),(13,13,14),'aff6ff')
    bead((-19,-6,5),(18,14,17),'bcfbff')
    for x in (-27,-14):
        arc((x-3,-18,10),(x,-21,16),(x+3,-18,10),1.4,NAVY)
        bead((x,-19,5),(3.4,2,2),PINK)
    bead((-18,-19,-1),(4.5,2.8,4.6),NAVY)
    for k,x,r in [(1,32,14),(-1,15,12)]:
        path = [(-15,-18,-1),(-4,-17,k*3-1),(7,-14,k*6),(x,-10,k*6)]
        for i in range(1,51):
            a = i*.11
            d = r*(1-.5*(i/50)**2)
            path.append((x+d*sin(a),-10+i*.18,k*(6+r-d*cos(a))))
        cord(path,4.2,'0d9ddb')
        cord([(u,v-2.6,w+1) for u,v,w in path],2.45,'abffff')
    bead((32,-9,-11),(6,4,14),'72cf24',-48)
    cord([(24,-12,-4),(39,-12,-17)],1.2,'dcff64')


def rainbow():
    colors = ['ff2244','ff7c10','ffdf12','3bd445','27c9fa','404bda','9c3dd7']
    for i,color in enumerate(colors):
        r = 47-i*4.65
        cord([(r*cos(j*pi/64),0,r*sin(j*pi/64)-19) for j in range(65)],3.5,color)
    for k in SIDES:
        x = k*34
        for dx,z,r in [(-10,-20,9),(0,-15,12),(10,-21,9)]:
            bead((x+dx,-4,z),(r,11,r),SNOW)
        bead((x,-7,-22),(16,11,9),'c4eaff')
        eyes(-17,-18,5,2.3,1,x)
        smile(-18,-22.5,2,x)


def lightning():
    # A lemon inlay wraps a broad zigzag with an amber rim.
    panel([(-5,47),(29,47),(5,13),(27,13),(-30,-49),(-10,-6),(-30,-6)],
          0,9,'ff8011',3)
    panel([(-2,43),(21,43),(-3,9),(17,9),(-18,-30),(-4,-2),(-23,-2)],
          -8,3.5,'ffdf12',2)
    panel([(2,40),(10,40),(-12,3),(-17,3)],-11,1.5,'fffac0',1)


# Pitch, front yaw, side yaw and camera scale for the studio turntable.
BUGS = {ladybug:(23,-30,69,2.5), bee:(13,-43,73,2.52),
        grasshopper:(14,-49,75,2.55), dragonfly:(13,-10,54,2.5),
        caterpillar:(13,-45,72,2.5), ant:(18,-42,74,2.56)}
WEATHER = {sun:(10,-14,55,2.32), rain:(10,-13,55,2.3), wind:(11,-9,48,2.56),
           rainbow:(12,-10,53,2.52), lightning:(10,-12,48,2.35)}


if __name__ == '__main__':
    folder, *names = sys.argv[sys.argv.index('--')+1:]
    views = {**BUGS, **WEATHER}
    models = {fn.__name__:fn for fn in views}
    studio.render(Path(folder).resolve(), [models[n] for n in names] if names else views, views=views)
