"""Original P14 clay figures. From the game root: python -B scripts/guardian_models_p14.py"""
from math import cos, sin, pi
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont

from guardian_models import (ASSETS, GOLD, HONEY, ROSE, BLUSH, CREAM, SIDES,
                             crown, eye, face, facet, paste, render, smile)
from pet_models import INK
from trail_actors import strand

DOC = Path('docs/2.5d/guardians-p14')
MILK, PEACH, RED = 'fff6df', 'ffbd7d', 'eb3645'
BLUE, NAVY, JADE = '3476da', '233667', '14927c'


def cushion(studio, center, radii, edge, paint, yaw=0, roll=0):
    """Rounded box, ray-marched in local coordinates into the P13 clay depth buffer."""
    a, t = np.radians([yaw, roll])
    c, s, u, v = cos(a), sin(a), cos(t), sin(t)
    view = studio.view @ [[c*u,-c*v,s], [v,u,0], [-s*u,s*v,c]]
    origin = studio.view @ center
    extent = abs(view) @ radii
    n = len(studio.z)
    def span(p, r):
        return slice(max(0,int((50+p-r)*n/100)), min(n,int((50+p+r)*n/100)+1))
    region = span(-origin[1],extent[1]), span(origin[0],extent[0])
    row, col = np.mgrid[region]
    x = (col+.5)*100/n-50-origin[0]
    y = 50-(row+.5)*100/n-origin[1]
    plane = x[...,None]*view[0] + y[...,None]*view[1]
    z = np.full_like(x,extent[2])
    core = np.array(radii)-edge
    assert min(core)>=0 and edge>0
    for _ in range(24):
        p = plane+z[...,None]*view[2]
        delta = p-p.clip(-core,core)
        dist = np.linalg.norm(delta,axis=2)-edge
        work = (dist>.005) & (z>=-extent[2])
        if not work.any():
            break
        z[work] -= dist[work]
    z += origin[2]
    keep = (dist<.02) & (z>studio.z[region])
    nx,ny,nz = (delta[keep] @ view.T/edge).T
    light = (-.46*nx+.68*ny+.57*nz).clip(-1,1)
    rgb = np.array(tuple(bytes.fromhex(paint)))
    color = rgb*(.78+.27*light[:,None])+14*light[:,None].clip(0)**7
    studio.z[region][keep] = z[keep]
    studio.rgba[region][keep,:3] = color.clip(0,255)
    studio.rgba[region][keep,3] = 255


def lathe(studio, rings, palette, count=48):
    """Stack rings (height, radius) to turn a flared shade or pleated wrapper."""
    def vertex(i, ring):
        a = i*2*pi/count
        y,r = ring
        return r*sin(a), y, r*cos(a)
    for i in range(count):
        for low, high in zip(rings,rings[1:]):
            facet(studio,[vertex(i,low),vertex(i+1,low),vertex(i+1,high),vertex(i,high)],
                  palette[i%len(palette)])


def heart(b, x, y, z, r, color):
    for k in SIDES:
        b((x+k*r*.36,y,z),(.55*r,r,.36*r),color,-k*35)


def colors(studio):
    b = studio.bead
    # A violet cushion with six raised bands flowing down into little clouds.
    b((0,-8,0),(40,35,23),'ac78d9')
    b((0,-12,12),(22,21,14),'ffe6fa')
    bands = ['ff5861','ff9338','ffdc42','86d543','37c9ef','8a62ed']
    for i,paint in enumerate(bands):
        r = 37-i*3.65
        for j in range(129):
            a = pi*j/128
            b((r*cos(a),-10+r*sin(a),11+i*2.25),(2.8,2.85,3.8),paint)
    for k in SIDES:
        for x,y,r in [(32,-12,7),(25,-10,6),(26,-15,6),(37,-15,4.6)]:
            b((x*k,y,14),(r,r,6),'fffaff')
        for x,y,z in [(24,2,-17),(30,-7,-15),(25,-16,-16)]:
            b((k*x,y,z),(2.4,2.4,1.8),'e0bbff')
    # A small golden star on the back of the cushion.
    for i in range(5):
        a = 2*pi*i/5
        b((5*sin(a),-6+5*cos(a),-23),(4,7,2.4),GOLD,-72*i)
    face(b,-15,24.5,9)
    crown(studio,26,17)


def food(studio):
    b = studio.bead
    lathe(studio,[(-42,20),(-40,22),(-11,30),(-8,29)],
          ['ed7864','ff9c77','ffb088','b95358'])
    b((0,-41,0),(22,2.7,22),'d96753')
    for i in range(16):
        a = i*pi/8
        b((29*sin(a),-8,29*cos(a)-4*max(0,cos(a))**4),(8.3,9+1.6*cos(a*5),8.3),'ffabb4')
    b((0,-1,0),(36,17,34),'ffb8bb')
    b((0,-1,24),(24,17,15),'ffe0cb')
    b((0,11,0),(29,15,28),'ffe3cc')
    b((-2,20,0),(20,9,19),MILK,10)
    for i in range(11):
        a = 2*pi*i/11
        b((25*sin(a),16+2*cos(3*a),25*cos(a)),(1.45,3.3,1.7),
          [ROSE,'56cacc',GOLD][i%3],35*(-1)**i)
    for k in SIDES:
        eye(b,k*10,1,37.4,4.2)
        b((k*14,-5,35.8),(4,2.3,2.4),BLUSH)
    smile(b,-8,38.3,4.3)
    b((0,30,1),(10,10,10),'ee2449')
    b((-3.5,34,9),(2.25,2.5,1.45),'ffd4cd')
    strand(b,(0,37,1),(8,45,0),1.75,'557e38')
    b((-6,41,-1),(8,3.9,4),'83c639',-17)


def home(studio):
    b = studio.bead
    plum, pink = '993f68','dc658d'
    # Open folio with a central hinge, gilt corners and a ribbon bookmark.
    for k in SIDES:
        b((26*k,-32,0),(12,11,12),plum)
        b((29*k,-30,3),(10,10,11),pink)
        for z,r,h,d,paint in [(-5,17,28,4,plum),(-2,17,28,3,pink),
                              (3,15.8,26,4,'efad69'),(7,15.6,26,3.5,MILK)]:
            cushion(studio,(k*r,-11,z),(r,h,d),min(d,2.6),paint,-k*12)
        for y,w in [(9,9),(4,6)]:
            cushion(studio,(k*16,y,10.6),(w,1,1.2),1,'e8ac69',-k*12)
        for y in (10,-32):
            b((28*k,y,-6),(4,4,2.2),GOLD)
        eye(b,k*13,-10,11,4.6)
        b((k*18,-17,11),(4.1,2.3,2.2),BLUSH)
    cushion(studio,(0,-11,-7),(5.4,29,6),4,plum)
    for y in (-31,-25,6,11):
        b((0,y,-9),(6,2,5),GOLD)
    cushion(studio,(13,-37,6),(3.8,7,1.45),1.4,ROSE)
    smile(b,-21,9,5.2)
    b((0,17,0),(5,11,5),HONEY)
    b((0,21,0),(9,8,9),'fff99a')
    lathe(studio,[(20,20),(22,20),(39,12),(40,11)],
          ['ffb939','ffcb4b','ffd75f','ffcc42'])
    for y,r in [(20,20),(39,12)]:
        b((0,y,0),(r+.8,2.3,r+.8),HONEY)
    b((0,40,0),(11,1.5,11),GOLD)
    b((0,42,0),(3.5,3.5,3.5),'f77a31')
    strand(b,(15,21,12),(15,12,12),.8,HONEY)
    b((15,12,12),(2,2,2),GOLD)



def transport(studio):
    b = studio.bead
    azure, sky = '3268dc','91deff'
    # Curved body, panoramic screen, two axles and brass hubcaps.
    cushion(studio,(0,-7,-2),(26,26,23),9,azure)
    cushion(studio,(0,4,-2),(26.3,14,23.5),8,NAVY)
    cushion(studio,(0,4,19),(23,13,5),5,sky)
    cushion(studio,(0,5,-24),(19,9,2),2,'63b7f4')
    cushion(studio,(0,-9,-3),(26.5,1.8,23),1.8,GOLD)
    for k in SIDES:
        for j in SIDES:
            b((k*21,-32,j*13-2),(7.7,10.6,10.6),'322947')
            b((k*27,-32,j*13-2),(2.8,6.6,6.6),'6d80ab')
            b((k*29,-32,j*13-2),(1.4,3.8,3.8),GOLD)
            cushion(studio,(k*23,5,j*8-2),(4,9,7),3,'75c9fb')
            b((k*27,8,j*8-4),(.7,5,1),'ceffff')
        cushion(studio,(0,-26,k*22-2),(26,4,4),3.7,'c6ccf0')
        b((k*15,-18,20),(5.4,5.4,3.4),HONEY)
        b((k*15,-18,21),(4.5,4.5,3.4),GOLD)
        b((k*14,-17,24),(2,2,1.2),CREAM)
        b((k*18,-18,-24),(3.1,4,2.2),RED)
        b((k*11,-11,20),(6,2,2.3),MILK,34*k)
        b((k*25,-11,10),(6,6,6),NAVY)
        b((k*30,-8+4*k,11),(5.2,9,5.5),azure,-k*35)
        b((k*33,-5+6*k,12),(6.1,6.1,6.1),MILK)
        b((k*30,-7+6*k,17),(3.1,3.1,3.1),MILK)
    for y in (-15,-20):
        b((0,y,21),(2,2,1.2),GOLD)
        cushion(studio,(0,y,-25),(8,1,1),1,NAVY)
    b((0,-10,21),(4,5,2),RED)
    face(b,4,24,10)
    # Conductor's peaked cap and small green departure pennant.
    b((0,29,-1),(32,15,24),NAVY,5)
    b((0,30,1),(31,13.8,24.5),azure,5)
    b((0,21,0),(28,7,23),NAVY)
    b((0,23,1),(28,3,23),GOLD)
    b((0,19,12),(28,3.8,21),NAVY)
    b((0,20,13),(27,3,20),BLUE)
    cushion(studio,(0,31,24),(7,6,2),2,GOLD)
    cushion(studio,(0,32,26),(5,2,1),1,NAVY)
    for k in SIDES:
        b((k*3,28,26),(1.4,1.4,1),NAVY)
    strand(b,(34,-3,14),(34,22,14),1.6,'b76032')
    b((34,22,14),(2.4,2.4,2.4),GOLD)
    cushion(studio,(40,15,14),(6.3,5,1.4),1.4,'8bda38',roll=-9)


def toys(studio):
    b = studio.bead
    fur, biscuit, forest = 'bc6738','ed9d57','136757'
    b((0,-17,-1),(24,21,17),fur)
    b((0,-16,3),(22,18,16),biscuit)
    b((0,-24,-17),(6,6,6),biscuit)
    for k in SIDES:
        b((k*15,-34,1),(11,10,12),fur)
        b((k*16,-37,4),(12,7,12),biscuit)
        b((k*23,30,0),(11,12,8),fur)
        b((k*23,30,5),(7,8,4),'f19070')
        b((k*25,-12+k*4,1),(8,14,9),biscuit,-k*39)
        b((k*30,-13+k*6,7),(10,10,10),fur)
        b((k*31,-12+k*6,11),(9,9,7),biscuit)
        b((k*21,-11+k*4,4),(5,10,11),MILK,-k*38)
        b((k*11,-9,16),(2.6,10,3),JADE,-k*14)
        b((k*10,-12,20),(2.7,2.7,1.5),GOLD)
    b((0,-21,-1),(24.5,3,18),forest)
    # Carpenter's apron, brass studs, a pocket with a tiny hammer.
    cushion(studio,(0,-21,14),(17,12,6),5,forest)
    cushion(studio,(0,-21,16),(16,11,5),4,JADE)
    strand(b,(-4,-25,22),(-7,-16,22),1.7,'874336')
    cushion(studio,(-7,-16,22),(5,2.3,2),1.2,'92b9cb',roll=19)
    b((5,-20,22),(2,6,2),GOLD,-12)
    cushion(studio,(0,-26,21),(11,4.5,2.5),2,forest)
    for x in range(-9,10,3):
        b((x,-23,23.5),(1,.5,.5),GOLD)
    b((0,15,1),(26,22,21),biscuit)
    b((0,11,16),(15,12,9),'ffe4ac')
    for k in SIDES:
        eye(b,k*10,15,21,4.1)
        b((k*16,9,17.8),(3.9,2.3,2.3),BLUSH)
        b((k*9,33,12),(9.5,6.7,7),fur,-k*13)
        b((k*9,34,14),(8.2,6,6),GOLD,-k*13)
        b((k*9,34,16),(6,4.4,5),NAVY,-k*13)
        b((k*10-1,36,20),(2.8,1,1),'82e9fc',22)
    b((0,13,25),(3.6,2.4,1.8),INK)
    smile(b,6,25,4.4)
    # One wooden building block in the raised paw.
    cushion(studio,(34,5,12),(9.5,9.5,9.5),1.8,'ffaf47',yaw=18,roll=-7)
    heart(b,37,5,21.5,5,RED)


def clothes(studio):
    b = studio.bead
    plum, lilac, rose = '9146ae','cd79de','fb7993'
    for k in SIDES:
        b((k*18,-38,0),(13,6,12),plum)
        b((k*19,-39,3),(12,5,11),lilac)
    # Flared patchwork coat. Offset the vertical seams by half a patch.
    palette = [plum,JADE,'ff9b38',rose,BLUE,'ed577f']
    for row,(y,r,h,s) in enumerate([(-34,37,-17,33),(-17,33,-1,27),(-1,27,11,20)]):
        for j in range(48):
            angle = 2*pi/48
            def point(i, y, radius):
                return radius*sin(i*angle),y,radius*cos(i*angle)
            paint = palette[((j+3*row)//6+2*row)%len(palette)]
            facet(studio,[point(j,y,r),point(j+1,y,r),point(j+1,h,s),point(j,h,s)],paint)
            if (j+3*row)%6 == 0:
                for t in (.15,.38,.61,.84):
                    b(point(j,y+(h-y)*t,r+(s-r)*t),(.7,1.3,.7),CREAM)
            if j%2==0:
                b(point(j,y+1,r),(1.2,.6,1.2),CREAM)
    b((0,-34,0),(37,3,37),plum)
    for k in SIDES:
        b((k*30,-6,0),(10,13,11),rose,-k*28)
        b((k*34,-4-7*k,6),(8.5,10,9),plum)
        b((k*34,-3-7*k,9),(8,9,8),lilac)
        b((k*29,-6-7*k,14),(4,5,4),lilac,-k*29)
    b((0,19,0),(24,20,20),lilac)
    face(b,22,18.3,9)
    b((0,5,0),(29,6,26),MILK)
    for j in range(12):
        t = j*pi/6
        b((28*sin(t),5,25*cos(t)),(1.3,4,1.5),ROSE,25)
    for i,paint in enumerate((GOLD,'4ad6ff',RED)):
        y,z = -4-i*12,29+i*4
        b((0,y,z),(6,6,2.7),INK)
        b((0,y,z+1),(5.4,5.4,2.7),paint)
        for k in SIDES:
            b((k*1.9,y,z+3.4),(.85,1,.6),INK)
    for k in SIDES:
        b((k*6,39,1),(8,4,5),plum,k*32)
    b((0,37,5),(5,4,5),GOLD)


def actions(studio):
    b = studio.bead
    rust, ginger = 'b94223','ff903c'
    # Splayed running shoes, cropped shorts and a zip-up warmup jacket.
    b((0,-21,-1),(15,11,12),'bc2743')
    b((0,-12,0),(18,15,14),RED)
    b((0,-13,7),(9,14,9),MILK)
    for k in SIDES:
        b((k*13,-30,0),(6,12,7),ginger,k*33)
        b((k*10,-24,0),(9,7,10),RED,k*24)
        b((k*18,-39,3),(11,5,12),MILK)
        b((k*18,-36,3),(10.5,6,12.5),RED)
        b((k*20,-39,10),(8,3,6),MILK)
        for y in (-36,-33):
            b((k*18,y,15),(4,.9,1),MILK)
        b((k*9,-13,11),(1.6,11,2),MILK,k*8)
    b((-21,-5,0),(8,15,8),RED,40)
    b((-26,1,1),(8,5,9),MILK,40)
    b((-31,7,4),(9,9,9),ginger)
    b((-26,6,10),(4,5,4),ginger,-12)
    b((21,-12,0),(9,13,9),RED,39)
    b((25,-15,4),(7,6,8),MILK)
    b((23,-17,10),(8,8,8),ginger)
    # Whistle on a neck cord.
    for k in SIDES:
        strand(b,(k*8,-4,12),(0,-15,17),1,NAVY)
    b((0,-16,16),(5,5,3),GOLD)
    cushion(studio,(2,-17,19),(4.5,1.7,1.5),1,HONEY,roll=-15)
    b((0,-15,19),(2,1.4,1),INK)
    b((13,30,0),(8,15,6),ginger,-36)
    b((13,30,4),(4.7,11,3),'ffbbaa',-36)
    b((-10,30,0),(7,13,6),ginger,27)
    b((-10,30,4),(4,11,3),'ffbbaa',27)
    b((-18,32,5),(5.5,10,5),ginger,-35)
    b((-19,31,9),(3,7,2),'ffbbaa',-35)
    b((0,10,0),(23,18,19),ginger)
    b((0,6,10),(21,12,12),MILK)
    for k in SIDES:
        eye(b,k*9,10,20,3.9)
        b((k*14,5,18),(3.8,2.4,2.4),BLUSH)
    b((0,9,22),(3,2,2),rust)
    smile(b,2,22,4)
    for y,r,paint in [(20,22,RED),(22,21.5,MILK),(24,20,RED)]:
        b((0,y,0),(r,3,r*.87),paint)
    for k in SIDES:
        b((k*5,18,-16),(5,11,4),RED,k*44)
    b((0,20,-19),(5,4,3),MILK)


def family(studio):
    b = studio.bead
    wood, hazel, ruby = '874034','b66340','b91f48'
    b((0,-15,0),(29,25,22),wood)
    b((0,-18,6),(26,21,19),MILK)
    b((0,-9,-9),(33,14,17),ruby)
    for k in SIDES:
        for i in (-1,0,1):
            b((k*12+4*i,-39,6),(3.4,4.2,6),GOLD)
            b((k*(29+4*i),-22+5*i,-1),(6,15,7),hazel,-k*29)
        b((k*19,-10,-1),(19,15,23),ruby)
        for i in range(6):
            a = i*pi/12
            b((k*(18+15*cos(a)),-16,19*sin(a)),(2.2,3,2.2),GOLD)
            b((k*(3+5*i),-18+.12*i*i,-22+.41*i*i),(2,3.5,2.3),GOLD)
        b((k*20,30,-1),(7,12,8),wood,-k*34)
    b((0,17,0),(30,22,22),hazel)
    for k in SIDES:
        b((k*12,15,10),(16,17,13),MILK)
        # Round wire glasses, over the creamy facial discs.
        for j in range(64):
            a = pi*j/32
            b((k*(12+10.2*cos(a)),16+10.2*sin(a),23-3*cos(a)),(1.25,)*3,'623037')
        eye(b,k*11,16,22.7,5.5)
        b((k*19,7,18),(4,2.3,1.9),BLUSH)
    b((0,10,24),(4.3,6,4),HONEY)
    b((0,12,26),(4.6,4,3),GOLD)
    b((0,18,24),(3.5,1.1,1.4),'623037')
    # A flower tucked behind one ear.
    for k in SIDES:
        b((-22+7*k,34,11),(4,10,4),'7ec441',-k*45)
    for j in range(5):
        a = 2*pi*j/5
        b((-21+6*sin(a),31+6*cos(a),16),(4.8,5.3,4),ROSE)
    b((-21,31,20),(4,4,3),GOLD)
    # Hinged family album with a pair of miniature owlet portraits.
    for k in SIDES:
        cushion(studio,(k*11,-16,24),(12,13,2.7),2.6,wood,yaw=-k*16)
        cushion(studio,(k*11,-16,26),(10.7,11,2),1.9,CREAM,yaw=-k*16)
        b((k*12,-15,28),(7,7,2.4),'79dadd')
        b((k*12,-16,30),(5.4,5,1.6),hazel)
        for j in SIDES:
            b((k*12+j*2,-16,31),(1.8,2,1.1),MILK)
            b((k*12+j*2,-16,32),(.8,1,.6),INK)
        b((k*12,-18,32),(1,1,1),GOLD)
        b((k*28,-16,19),(8,13,10),wood,-k*24)
        for j in range(3):
            b((k*(24+2*j),-20+4*j,26),(6,3.7,4),hazel,k*18)


def build(models):
    DOC.mkdir(exist_ok=True, parents=True)
    page = Image.new('RGB',(1260,74+len(models)*207),'#fff7e6')
    d = ImageDraw.Draw(page)
    title = ImageFont.truetype('arialbd.ttf',21)
    label = ImageFont.truetype('arialbd.ttf',16)
    for i,name in enumerate(['Original','Front','Left','Back','Right','Map  ·  82 px']):
        d.text((105+210*i,34),name,'#493752',title,anchor='mm')
    for row,model in enumerate(models):
        key = model.__name__
        y = 166+row*207
        d.rounded_rectangle((10,y-99,1250,y+100),18,['#fffcf6','#faecd9'][row%2])
        d.text((105,y+80),key.upper(),'#734c57',label,anchor='mm')
        original = Image.open(ASSETS/'sprites'/('boss_'+key+'.png')).convert('RGBA')
        paste(page,original,105,y-10,158)
        frames = render(model)
        for j,art in enumerate(frames):
            paste(page,art,315+j*210,y,198)
            cy = y-45+(j//2)*90
            cx = 1105+(j%2)*90
            d.rounded_rectangle((cx-44,cy-44,cx+44,cy+44),12,['#cbe6d1','#574568'][j//2])
            paste(page,art,cx,cy,82)
    page.save(DOC/'contact.webp',quality=92,method=6)


if __name__ == '__main__':
    build([colors, food, home, transport, toys, clothes, actions, family])
