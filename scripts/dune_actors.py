"""Desert and cave clay originals. Run with pack_dune_actors.py."""
from math import cos, sin, pi, tau, radians, sqrt
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
import frost_actors as studio
from frost_actors import SIDES, INK, MILK, GOLD, PINK, SNOW, bead, arc, cord, clay, eyes, smile
from build_redbok import blend, finish, lathe, rgb, solid


def sand():
    # A sweeping high crest with a steep shaded slip face and a long sunny slope.
    def dune(x, y, width, depth, height, color, shadow):
        def surface(t, a):
            r = sin(pi*t) if t < .5 else 2*(1-t)
            u, v = r*cos(a), r*sin(a)
            slope = (sqrt(1+0.04)-sqrt(r*r+.04))/(sqrt(1+.04)-.2)
            h = -2*cos(pi*t) if t < .5 else height*slope**1.65
            return width*(u+.36*slope), depth*(v+.23*sin(pi*u)), h
        light, dark = rgb(color), rgb(shadow)
        def pigment(t,a,point):
            u,v,z = point
            edge = .36*width*(1-abs(v)/depth) + z*.13 - 4
            return blend(light,dark,.5+(u-edge)/3)
        mat = finish('Fine sand',color,paint=True,rough=.64,glow=.06)
        lathe(studio.coll,'Dune',studio.root,(x,y,-16),mat,surface,64,96,pigment)
    bead((0,0,-18),(49,34,4),'f4ac39')
    dune(-11,5,37,29,39,'ffcf62','ed8c24')
    dune(18,-5,30,23,23,'ffe087','ffa437')
    # Wind ripples and grains along the apron.
    for i in range(2):
        arc((-39+i*5,-13-i*5,-14),(-21,-26-i*5,-11-i),(1,-21-i*4,-14),1.15,'fff0aa')
    for x,y,z in [(-29,-18,-13),(-21,-25,-14),(13,-26,-14),(19,-24,-13),(24,-23,-14),
                  (-29,18,-13),(3,26,-14),(10,22,-14),(37,7,-14)]:
        bead((x,y,z),(1.6,1.7,1.3),'c7751e')
        bead((x+3,y,z+.5),(1.3,1.4,1.2),'fff1ab')


def scorpion():
    shell, legs, claws = 'fc6437','bd363a','f53c31'
    # The tail bends back over the head, ending in a soft, turned-down barb.
    for i in range(9):
        a = -1.65+i*.507
        r = 9-i*.34
        bead((5+26*cos(a),23-i*2.7,14+28*sin(a)),(r,r,r),shell if i%2 else legs)
    bead((-16,0,33),(9,9,10),claws,30)
    arc((-19,0,31),(-24,0,26),(-21,-1,22),3,GOLD)
    for i in range(4):
        y = 16-i*9
        bead((0,y,-18),(16+i,10,12),shell)
        for k in SIDES:
            x = k*(33-abs(i-1)*3)
            arc((k*11,y,-19),(x,y+3,-2),(x,y,-32),3.7,legs)
    bead((0,-15,-12),(22,18,19),shell)
    eyes(-31,-10,8.5,4.2,2)
    smile(-32.8,-17.5,3.8)
    for k in SIDES:
        cord([(k*14,-13,-23),(k*33,-26,-16)],5,legs)
        bead((k*35,-27,-12),(12,10,11),claws)
        bead((k*42,-27,-2),(6.6,8,13),claws,-k*15)
        bead((k*28,-28,-5),(5.4,7,10),shell,-k*22)


def sun():
    for i in range(12):
        a = i*tau/12
        long = i%2 == 0
        def ray(t,b):
            r = 9*sin(pi*t)**.62*(1-.63*t)
            return r*cos(b), r*sin(b), (27 if long else 21)*t
        obj = lathe(studio.coll,'Ray',studio.root,(22*sin(a),0,22*cos(a)),
                    clay('ff8d0d' if long else 'ff6021'),ray)
        obj.rotation_euler.y = a
    bead((0,0,0),(31,20,31),'ff9c11')
    disk = bead((0,-4,0),(29,20,29),'ffdb24')
    disk.data.materials[0] = finish('Sunshine','ffdb24',glow=.4)
    eyes(-22.5,2,11,4.8,3)
    smile(-23,-7,4.8)
    bead((-14,-17,17),(3,1.9,6),'fff69d',42)


def stone(origin, footprint, height, color, lean, stripes=False):
    # Offset, uneven caps on a fractured block. Preserve flat planes inside soft bevels.
    levels = [(0,.78),(.22,1),(.67,.92),(1,.64)]
    verts, faces = [], []
    n = len(footprint)
    for j,(t,r) in enumerate(levels):
        for i,(x,y) in enumerate(footprint):
            verts.append((x*r+t*lean,y*r,height*t+t*(.16*x+.08*y)))
            if j:
                a,b = (j-1)*n+i,(j-1)*n+(i+1)%n
                faces.append((a,b,b+n,a+n))
    faces.extend([tuple(range(n)),tuple(range(3*n,4*n))])
    obj = solid(studio.coll,'Boulder',studio.root,origin,clay(color),verts,faces)
    if stripes:
        obj.data.materials.append(clay('e78a51'))
        obj.data.materials.append(clay('ffb975'))
        for f in obj.data.polygons:
            f.material_index = 2 if f.center.z > height*.72 else int(f.center.z > height*.24)
    bevel = obj.modifiers.new('Worn edges','BEVEL')
    bevel.width, bevel.segments = height*.085, 5
    obj.modifiers.new('Planes','WEIGHTED_NORMAL')


def desert_rock():
    stone((-7,2,-33),[(-29,-10),(-16,-28),(17,-26),(29,-4),(18,26),(-12,23),(-28,15)],
          65,'b55238',-6,True)
    stone((24,-9,-33),[(-17,-8),(3,-19),(21,-9),(16,13),(-8,17)],31,'cd603a',2,True)
    stone((-22,-24,-33),[(-12,-7),(2,-9),(13,-1),(7,8),(-9,6)],14,'ed9354',4)


def cactus():
    green, ribs = '29ab5c','79d845'
    cord([(0,0,-34),(0,0,27)],15,green)
    for i in range(8):
        a = tau*(i+.5)/8
        bead((12*cos(a),12*sin(a),-3),(4.5,4.5,41),ribs if i%2 else '4fc543')
    for k in SIDES:
        y,z = k*5,k*9
        arc((k*8,y,-19+z),(k*35,y,-21+z),(k*35,y,-3+z),9.2,green)
        cord([(k*35,y,-4+z),(k*35,y,12+z)],9.2,green)
        for j in SIDES:
            bead((k*35+4*j,y-6,-1+z),(3.3,3.2,19),ribs)
        for x,h in [(k*35,12+z),(k*9,-31),(k*9,19)]:
            v = y-8 if abs(x)>15 else -12
            for j in SIDES:
                bead((x+j*1.6,v,h),(1.15,1.8,3),MILK,30*j)
    eyes(-16,3,6.6,3.3,2)
    smile(-15.8,-3.4,3)
    for i in range(6):
        a = i*tau/6
        bead((-7+7*sin(a),-6,38+7*cos(a)),(5.3,6,7),'ff3566',i*60)
    bead((-7,-12,38),(5.6,4.2,5.6),GOLD)


def wind():
    # Three ribbons curve out of plane so both side views retain open curls.
    for x,y,z,r,start,k in [(12,5,22,15,-44,1),(32,0,-4,12,-33,1),(3,-6,-25,13,-41,-1)]:
        line = [(start,y,z-k*r+3),(x-22,y,z-k*r),(x,y,z-k*r)]
        for i in range(1,45):
            a = i*.12
            radius = r*(1-.46*(i/44)**2)
            line.append((x+radius*sin(a),y+5*i/44,z-k*radius*cos(a)))
        cord(line,4.6,'22b9de')
        cord([(u,v-3,w+1.6) for u,v,w in line],2.65,'ccffff')
    # Caught leaves tie the streams together.
    for x,y,z,lean in [(-20,-3,6,53),(26,-5,-16,62),(-23,-11,-16,-55)]:
        bead((x,y,z),(5.8,4,13),'8cda25',lean)
        a = radians(lean)
        cord([(x+j*sin(a),y-3.7,z+j*cos(a)) for j in (-8,8)],1,'f5ff89')


def cave_rock():
    stone((4,3,-23),[(-40,-5),(-15,-29),(20,-30),(36,-15),(31,19),(4,31),(-29,21)],
          49,'81879b',7)
    stone((-26,-8,-24),[(-17,-8),(-1,-18),(16,-9),(13,15),(-11,14)],29,'565e78',-1)
    stone((15,-25,-24),[(-12,-5),(-5,-11),(9,-9),(13,6),(-4,12)],16,'a5aabe',3)
    # Small mineral inclusions in the exposed face.
    for x,z,r in [(2,4,3),(7,9,1.8),(-3,-2,1.4)]:
        bead((x,-25,z),(r,1.7,r*.68),'c9d3dd',-26)


def bat():
    fur, lining = '254372','408dc7'
    for k in SIDES:
        # High swept wing with three scallops between the fingers.
        outline = [(13,3),(21,20),(31,29),(42,32),(51,31),(47,24),(45,17),
                   (45,9),(41,8),(37,5),(35,1),(34,-6),(30,-5),(25,-7),
                   (22,-11),(20,-18),(13,-14)]
        n = len(outline)
        verts = [(k*x,y,z) for y in (1,7) for x,z in outline]
        faces = [tuple(range(n)),tuple(range(n,2*n))]
        for i in range(n):
            j = (i+1)%n
            faces.append((i,j,n+j,n+i))
        wing = solid(studio.coll,'Wing',studio.root,(0,0,0),clay(lining),verts,faces)
        bevel = wing.modifiers.new('Soft rim','BEVEL')
        bevel.width, bevel.segments = 1.8, 4
        wing.modifiers.new('Membrane','WEIGHTED_NORMAL')
        arc((k*14,0,4),(k*22,0,34),(k*49,2,31),2.6,fur)
        for x,z in [(44,10),(33,-5),(20,-16)]:
            arc((k*28,1,25),(k*(x-3),-2,z+12),(k*x,2,z),1.6,fur)
        bead((k*14,-6,20),(7.7,6,16),fur,k*24)
        bead((k*15,-11,22),(4.5,2,10),'ff8996',k*24)
        bead((k*8,-5,-26),(5,7,5),fur)
    bead((0,0,-12),(17,13,17),fur)
    bead((0,-7,-13),(12,9,13),'93e2eb')
    bead((0,-9,4),(20,16,17),fur)
    eyes(-23.3,5,8,4,2)
    bead((0,-24,0),(6,3.8,3.8),PINK)
    for k in SIDES:
        bead((2*k,-27,1),(1,.9,.9),'983c62')
    smile(-22,-5,2.7)


def crystal():
    def prism(p, radius, length, tilt, colors):
        verts = [(r*radius*sin(i*tau/6),-r*radius*cos(i*tau/6),z*length)
                 for r,z in [(.74,0),(1,.71),(.045,1)] for i in range(6)]
        faces = [tuple(range(6)),tuple(range(12,18))]
        for j in (0,6):
            for i in range(6):
                a,b = j+i,j+(i+1)%6
                faces.append((a,b,b+6,a+6))
        obj = solid(studio.coll,'Quartz',studio.root,p,clay(colors[0]),verts,faces)
        for color in colors[1:]:
            obj.data.materials.append(clay(color))
        for f in obj.data.polygons:
            f.material_index = 2 if f.center.z > length*.73 else int(f.center.x > 0)
        bevel = obj.modifiers.new('Polish','BEVEL')
        bevel.width, bevel.segments = 1.5, 4
        obj.modifiers.new('Facets','WEIGHTED_NORMAL')
        obj.rotation_euler.y = radians(tilt)
    violet = ('9154e7','c598ff','eed1ff')
    ice = ('1886c9','36dfed','bafffb')
    prism((0,5,-36),20,84,5,ice)
    prism((-12,1,-37),14,59,-31,violet)
    prism((12,-1,-38),15,52,36,violet)
    prism((-8,-14,-40),11,32,-13,ice)
    prism((11,-14,-40),9,22,20,ice)
    for x,z,r in [(10,14,7),(-6,4,4)]:
        for angle in (0,90):
            bead((x,-11,z),(1.6,2.5,r if not angle else r*.75),'ffffff',angle)


def spider():
    plum, lilac = '59328d','a668df'
    bead((0,11,7),(27,25,26),plum)
    for k in SIDES:
        # Four independently bent legs per side, fanning from the thorax.
        for i,(x,y,z) in enumerate([(33,20,27),(43,7,13),(44,-8,-1),(33,-22,-9)]):
            knee = (k*x,y,z)
            arc((k*12,y*.6,2-i*4),(k*(x-6),y,z+3),knee,4.2,lilac)
            foot = (k*(x+4-i*2),y+9-i*6,z-18)
            arc(knee,(k*(x+4),y,z-3),foot,4.1,plum)
            bead(foot,(4.6,4.6,4.8),'d090fb')
        for x,y,z,r in [(13,30,17,5),(9,17,30,4),(11,34,4,3)]:
            bead((k*x,y,z),(r,)*3,'ffc068')
    bead((0,-14,0),(25,21,21),lilac)
    eyes(-33,4,10,6.6,3)
    smile(-34,-6,4)
    for k in SIDES:
        bead((k*8,-29,-14),(5,6,5),'d090fb')


def troll():
    skin, hair, cloth = '63c991','fa6632','724094'
    bead((0,0,-16),(23,17,22),cloth)
    bead((0,0,-24),(24,18,4),'592d3d')
    studio.block((0,-18,-24),(6,2,5),GOLD,1.8)
    for k in SIDES:
        bead((k*13,-5,-37),(11,15,8.5),skin)
        bead((k*24,0,-11),(9,10,16),skin,-k*29)
        bead((k*32,-5,-21),(10,10,10),skin)
        bead((k*25,-11,-18),(4,5,5),skin)
        bead((k*31,0,12),(9,7,16),skin,k*53)
        bead((k*33,-5,13),(5,4,10),'fda491',k*53)
    bead((0,0,10),(29,23,25),skin)
    bead((0,-11,2),(22,15,14),'9ce391')
    eyes(-22,12,11,4.4,2)
    smile(-25,-1,5.5)
    bead((0,-25,7),(10,8,6.5),'37a888')
    for k in SIDES:
        bead((k*4,-32,6),(1.6,1,1.3),'216779')
        bead((k*8,-25,0),(2.3,2,4),MILK,12*k)
        bead((k*15,1,30),(10,12,9),hair)
    for x,h in [(-10,10),(0,15),(10,9)]:
        bead((x,-2,34),(7,13,h),hair,27)
    bead((-6,-14,28),(12,7,6),'ff9137',-18)


def mole():
    velvet, paws = '513747','fb967e'
    bead((0,0,-14),(27,23,25),velvet)
    bead((0,-2,7),(31,27,30),velvet)
    bead((0,-23,2),(18,16,13),'eeb58d')
    bead((0,-37,6),(10,8,7),'ff6775')
    bead((-3,-44,8),(3,1,1.6),'ffced0')
    smile(-37,-3,3.7)
    for k in SIDES:
        x = k*16
        bead((x,-24,12),(4.3,4,5),INK)
        bead((x-1,-27.5,14),(1.5,1.3,1.6),SNOW)
        for i in range(2):
            cord([(k*13,-33,1-i*3),(k*31,-31,5-i*9)],.85,MILK)
        bead((k*26,-7,-13),(12,14,15),velvet)
        bead((k*26,-19,-15),(12,11,9),paws)
        for j in range(-1,2):
            bead((k*(26+j*7),-27,-19),(3.8,6,9-j*j*2),MILK,-k*12)
    # Emerging from a ring of freshly dug earth.
    for i in range(12):
        a = i*tau/12
        bead((32*cos(a),23*sin(a),-29),(13,12,9+2*cos(5*a)),'a55b39' if i%2 else '743d2b')
    for i in range(3):
        bead((-6+6*i,0,35),(4,6,7-i),'704650',-38+i*9)


def worm():
    # Ringed earthworm, with the narrow tip trailing behind the raised head.
    for i in range(17):
        t = i/16
        x = 44-68*sin(t*pi/2)
        y = 5*cos(t*pi)
        z = -23+13*sin(2*pi*t)**2+48*t**6
        r = 5+10*sin(t*pi*.6)
        band = 'ffad75' if i in (9,10) else ('f85880' if i%2 else 'ff84a0')
        bead((x,y,z),(r,r,r),band)
    bead((-23,-13,22),(21,19,20),'ff7991')
    eyes(-30.5,25,8.4,4.1,2,-23)
    smile(-31.5,17,4,-23)


# Pitch, front yaw, side yaw and orthographic scale in the P20 studio.
DESERT = {sand:(19,-6,57,2.24), scorpion:(12,0,54,2.48), sun:(7,0,43,2.2),
          desert_rock:(16,-12,62,2.2), cactus:(9,0,54,2.25), wind:(7,0,40,2.2)}
CAVE = {cave_rock:(19,-6,57,2.2), bat:(10,0,50,2.32), crystal:(12,-9,56,2.35),
        spider:(24,0,54,2.38), troll:(9,0,59,2.2), mole:(14,0,57,2.2), worm:(10,5,42,2.2)}


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--')+1:]
    views = {**DESERT, **CAVE}
    studio.render(Path(args[0]).resolve(), views, views=views)
