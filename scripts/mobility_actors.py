"""Original toy transport and robot vocabulary. See pack_mobility_actors.py."""
from math import cos, sin, tau, radians
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
import frost_actors as studio
from frost_actors import (SIDES, MILK, GOLD, SNOW, SKY, BLUE, NAVY, WOOD,
                          bead, arc, cord, eyes, smile, block, place)
from playroom_actors import CHERRY, LEMON, panel, loft

RUBBER, STEEL, GLASS, OCEAN = '25213b', '9db8d7', '80dcff', '1254bf'


def disc(pos, r, depth, color, axis='z'):
    """Soft rimmed cylinder, depth measured from centre to face."""
    d = depth
    obj = loft([(-d,0,0),(-d,r*.82,r*.82),(-d*.8,r,r),(d*.8,r,r),
                (d,r*.82,r*.82),(d,0,0)],color,pos)
    if axis == 'x':
        obj.rotation_euler.y = radians(90)
    if axis == 'y':
        obj.rotation_euler.x = radians(90)
    return obj


def wheel(x,y,z,r,hub):
    disc((x,y,z),r,4,RUBBER,'x')
    disc((x,y,z),r*.65,4.6,hub,'x')
    disc((x,y,z),r*.31,5.1,MILK,'x')


def window(pos, width, height):
    x,y,z = pos
    block(pos,(width,2,height),NAVY,1.9)
    block((x,y+(1 if y>0 else -1),z),(width-1.6,1.8,height-1.6),GLASS,1.7)


def car():
    # A low bubble coupe with a long hood and two round headlamps.
    block((0,0,-8),(27,43,14),CHERRY,11)
    block((0,6,9),(23,26,17),'ff302d',11)
    window((0,-20,13),19,10)
    window((0,32,13),18,9)
    eyes(-23,14,9,3.3,0)
    smile(-23,10,3.2)
    for k in SIDES:
        for y in (-25,25):
            wheel(25*k,y,-18,11,STEEL)
        block((22*k,6,13),(2,16,9),NAVY,1.9)
        block((23*k,6,13),(2,14.5,7.5),GLASS,1.9)
        bead((25*k,-17,8),(6,4,4),CHERRY)
        disc((16*k,-42,-6),6,2.4,GOLD,'y')
        bead((16*k,-44,-6),(4.5,2,4.5),'fff9ae')
        block((17*k,42,-7),(6,2,3.6),'9c1233',1.8)
        block((0,42*k,-15),(21,3,3),STEEL,2.9)
        block((27*k,8,-2),(1,4,1.3),MILK,1)


def bus():
    yellow = 'ffb609'
    block((0,0,1),(22,49,26),yellow,6)
    block((0,0,24),(22.5,49.5,4),LEMON,3.9)
    window((0,-49,7),19,12)
    window((0,49,7),18,10)
    eyes(-52,9,8,3.4,0)
    smile(-52,3,3)
    for k in SIDES:
        for y in (-32,32):
            wheel(k*21,y,-22,10,STEEL)
        for y in (-33,-11,11,33):
            block((k*22,y,7),(1.6,10,11),NAVY,1.5)
            block((k*23,y,7),(1.5,8,9),GLASS,1.4)
        block((k*22,0,-9),(1.4,47,2),NAVY,1.3)
        block((0,k*49,-21),(21,2.5,3),NAVY,2.4)
        bead((k*12,-49,23),(3,2,3),'ff5811')
        bead((k*14,-49,-12),(4,2,4),MILK)
        block((k*15,49,-12),(3,2,5),CHERRY,1.8)
    block((0,-49,-14),(7,1.5,4),NAVY,1.4)


def train():
    block((0,0,-19),(21,44,5),OCEAN,3)
    block((0,24,3),(20,17,23),BLUE,4)
    block((0,24,26),(24,21,5),CHERRY,4.9)
    window((0,41,10),14,11)
    disc((0,-12,1),19,26,BLUE,'y')
    disc((0,-34,1),19.6,3,LEMON,'y')
    disc((0,-39,1),18,3,NAVY,'y')
    disc((0,-42,1),15.5,2,SNOW,'y')
    eyes(-44,3,7,3.1,0)
    smile(-44,-3,3.1)
    disc((0,-24,24),7,10,NAVY)
    disc((0,-24,34),10,4,OCEAN)
    bead((0,-2,20),(6,6,7),GOLD)
    for i in range(3):
        bead((0,-23+9*i,42+4*i),(7,8,6+i),SNOW)
    block((0,-43,-27),(22,6,6),CHERRY,3)
    for x in range(-16,17,8):
        block((x,-49,-27),(1.7,1.3,5),GOLD,1.2)
    for k in SIDES:
        block((20*k,24,10),(2,11,11),LEMON,1.8)
        block((21*k,24,10),(2,9,9),NAVY,1.8)
        for y in [-28,-6,23]:
            wheel(20*k,y,-26,14 if y==23 else 10,CHERRY)
        cord([(25*k,-28,-26),(25*k,23,-26)],2.3,GOLD)


def bike():
    # Open rims and chunky tubes keep both triangles visible at map size.
    green = '41bf22'
    for k in SIDES:
        x = k*32
        for r,y,width,color in [(19,0,4,RUBBER),(16,-1,1.8,STEEL),(16,1,1.8,STEEL)]:
            cord([(x+r*cos(tau*i/64),y,-15+r*sin(tau*i/64)) for i in range(65)],width,color)
        for i in range(3):
            dx,dz = 17*cos(tau*i/6),17*sin(tau*i/6)
            cord([(x-dx,0,-15-dz),(x+dx,0,-15+dz)],.85,STEEL)
        disc((x,0,-15),4,5,GOLD,'y')
    cord([(-32,2,-15),(-4,2,-15),(19,2,16),(-15,2,9),(-32,2,-15)],2.9,green)
    cord([(-4,2,-15),(-19,2,22)],3,green)
    cord([(32,-4,-15),(16,-4,30)],3.3,green)
    cord([(19,2,16),(19,-4,16)],3,green)
    disc((-4,0,-15),6,5,NAVY,'y')
    disc((-4,0,-15),3.7,6,STEEL,'y')
    for k in SIDES:
        cord([(-4,k*6,-15),(2*k-4,k*6,-15+7*k)],1.5,STEEL)
        block((2*k-4,k*9,-15+7*k),(4,4,1.7),GOLD,1.5)
        cord([(16,-4,30),(16,k*11,34),(9,k*17,34)],2.4,STEEL)
        cord([(12,k*14,34),(6,k*19,34)],3.5,WOOD)
    block((-19,2,23),(11,6,4),WOOD,3.8)
    bead((23,-4,26),(6,6,6),GOLD)
    bead((27,-4,26),(3,5,5),MILK)
    # Align the front wheel with the studio's forward (-Y) axis.
    frame = place(studio.coll,'Frame',studio.root,(0,0,0))
    for obj in studio.coll.objects:
        if obj.parent == studio.root and obj != frame:
            obj.parent = frame
    frame.rotation_euler.z = radians(-90)


def boat():
    loft([(-39,0,0),(-39,24,12),(-35,34,16),(-17,46,19),(-14,46,19),
          (-14,0,0)],MILK)
    loft([(-44,0,0),(-44,18,10),(-39,31,16),(-34,36,17),(-34,0,0)],CHERRY)
    disc((0,0,-14),46,2.6,WOOD).scale.y = .44
    eyes(-18,-23,10,3.7,1.6)
    smile(-18,-29,3.4)
    cord([(4,0,-15),(4,0,46)],2.3,WOOD)
    bead((4,0,46),(3.3,)*3,GOLD)
    panel([(5,46),(26,41),(5,36)],0,2,CHERRY)
    panel([(-39,-7),(0,39),(0,-7)],0,2.5,BLUE)
    panel([(8,-7),(8,31),(38,-7)],0,2.5,SNOW)
    for k in SIDES:
        panel([(-31,1),(-23,11),(0,11),(0,1)],2.5*k,.7,SNOW,.6)
        panel([(8,1),(8,11),(23,11),(31,1)],2.5*k,.7,BLUE,.6)


def post(z, width):
    disc((0,0,z),width,3,NAVY)
    disc((0,0,z+3),width*.77,2,STEEL)
    cord([(0,0,z+3),(0,0,2)],4.4,STEEL)


def stop():
    post(-49,14)
    for radius,depth,color in [(45,6,'ac1433'),(43,7,SNOW),(38,8,'fa1429')]:
        panel([(radius*cos(tau*(i+.5)/8),10+radius*sin(tau*(i+.5)/8))
               for i in range(8)],0,depth,color,2)
    block((0,-8,10),(24,2.2,6.6),SNOW,2.1)
    block((0,8,10),(20,2,5.5),MILK,1.9)
    for k in SIDES:
        block((0,8,10+k*23),(31,2,4.5),'aa1832',1.9)
        for j in SIDES:
            disc((j*23,10,10+k*23),2.6,1,STEEL,'y')


def go():
    post(-49,17)
    for radius,depth,color in [(35,6,'008046'),(33,7,SNOW),(29,8,'00ba43')]:
        disc((0,0,17),radius,depth,color,'y')
    arrow = [(-6,-3),(6,-3),(6,18),(18,18),(0,38),(-18,18),(-6,18)]
    panel(arrow,-8,2.2,'ffffff',1.8)
    disc((0,8,17),24,2,'007a53','y')
    panel([(x*.8,17+(z-17)*.8) for x,z in arrow],10,1.5,MILK,1.4)
    for k in SIDES:
        disc((k*21,10,17),2.4,1,STEEL,'y')


def star(x,y,z,r,points,color,depth=2.4):
    outline = []
    for i in range(points*2):
        a = i*tau/(points*2)
        size = r if i%2 == 0 else r*(.48 if points==5 else .32)
        outline.append((x+size*sin(a),z+size*cos(a)))
    panel(outline,y,depth,color,1.5)


def shield():
    rim = [(0,48),(21,38),(41,34),(39,-4),(32,-20),(19,-35),(0,-49),
           (-19,-35),(-32,-20),(-39,-4),(-41,34),(-21,38)]
    for scale,y,d,color in [(1,0,6,GOLD),(.86,-5,4,OCEAN),(.75,-8,3,BLUE),
                            (.85,5,3,NAVY)]:
        panel([(x*scale,z*scale) for x,z in rim],y,d,color,3)
    star(0,-12,14,18,5,LEMON)
    eyes(-11,-6,10,3.8,0)
    smile(-11,-14,3.5)
    for k in SIDES:
        bead((k*26,-11,21),(3,2,3),GOLD)
        disc((k*13,8,2),6,3,GOLD,'y')
    arc((-13,10,2),(0,36,2),(13,10,2),4,WOOD)


def wing():
    # Overlapping fan of flight feathers with a little brass shoulder joint.
    for i,(x,z,length,lean) in enumerate([(10,16,46,54),(9,2,40,67),
                                         (5,-11,32,78),(-2,-24,24,90)]):
        bead((x,0,z),(11,6,length),BLUE,lean)
        for k in SIDES:
            bead((x,3*k,z+1),(9,5,length-2),SNOW if i%2==0 else GLASS,lean)
    bead((-20,0,-6),(23,11,26),OCEAN,38)
    for i in range(3):
        bead((-12-i*5,-6,5-11*i),(7,5,21-i*3),SKY,55+i*12)
    disc((-28,0,-12),17,12,GOLD,'y')
    disc((-28,0,-12),13,13,LEMON,'y')
    eyes(-13,-10,5.6,2.6,0,-28)
    smile(-13,-16,2.5,-28)
    star(-28,14,-12,11,5,GOLD)


def antenna():
    disc((0,0,-44),30,5,NAVY)
    disc((0,0,-39),28,4,SKY)
    loft([(-40,0,0),(-40,26,22),(-32,26,22),(-22,23,18),(-15,15,12),
          (-12,0,0)],BLUE)
    bead((0,-17,-24),(19,8,11),GLASS)
    eyes(-24,-22,8,3.2,1.6)
    smile(-24,-28,3)
    disc((0,0,-14),11,4,GOLD)
    cord([(0,0,-11),(12,0,39)],3.7,STEEL)
    for x,z in [(1,-7),(6,13),(10,32)]:
        disc((x,0,z),5.6,2.4,NAVY).rotation_euler.y = radians(14)
    bead((12,0,40),(11,)*3,CHERRY)
    bead((9,-9,45),(3,2,3),MILK)


def rocket():
    # Rounded capsule, smiling porthole and a soft two-colour flame.
    loft([(-25,0,0),(-25,13,13),(-13,19,19),(4,21,21),(20,19,19),
          (29,15,15),(30,0,0)],MILK)
    loft([(22,0,0),(22,18.5,18.5),(27,17,17),(39,10,10),
          (47,4,4),(48,0,0)],CHERRY)
    disc((0,0,22),19,2,GOLD)
    for k in SIDES:
        panel([(k*11,0),(k*22,-4),(k*31,-15),(k*34,-35),(k*13,-24)],
              0,7,CHERRY,4)
        disc((0,k*19,5),14,3,OCEAN,'y')
        disc((0,k*21,5),11.5,3,GLASS,'y')
    eyes(-24,7,5,2.7,0)
    smile(-24,1,2.5)
    star(0,24,5,9,5,LEMON)
    disc((0,0,-22),16,4,BLUE)
    bead((0,0,-32),(10,9,14),GOLD)
    bead((0,-4,-36),(6,6,14),LEMON)


def laser():
    # A magic light marble draws a bright line ending in a four-point glint.
    bead((-31,0,-21),(21,19,21),'7122c2')
    bead((-31,-9,-21),(18,13,17),'ca72ff')
    eyes(-21,-19,7,3.4,1.8,-31)
    smile(-21,-26,3.1,-31)
    star(-31,18,-21,14,5,LEMON)
    star(37,0,26,19,4,LEMON,7)
    cord([(-21,0,-14),(37,0,26)],6.6,'ff1371')
    for k in SIDES:
        cord([(-18,5.8*k,-12),(37,5.8*k,26)],2.8,'fff7bd')
        star(37,8*k,26,11,4,'ffffff')


# Pitch, front yaw, side yaw and orthographic scale in the shared studio.
TRANSPORT = {car:(19,-17,72,2.32), bus:(9,-52,77,2.5), train:(10,-34,73,2.56),
             bike:(12,-72,38,2.48), boat:(12,-10,52,2.36),
             stop:(9,-8,55,2.36), go:(10,-9,54,2.36)}
ROBOTS = {shield:(12,-10,58,2.3), wing:(11,-9,52,2.34), antenna:(12,-12,59,2.36),
          rocket:(11,-15,58,2.34), laser:(11,-8,50,2.54)}


if __name__ == '__main__':
    folder, *names = sys.argv[sys.argv.index('--')+1:]
    views = {**TRANSPORT, **ROBOTS}
    models = {fn.__name__:fn for fn in views}
    studio.render(Path(folder).resolve(), [models[n] for n in names] if names else views, views=views)
