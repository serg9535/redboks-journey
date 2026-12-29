"""Five original four-view vocabulary miniatures. python -B scripts/keepsake_actors.py"""
from math import cos, sin, pi
import numpy as np
from island_actors import eye
from pet_models import INK, WHITE
from trail_actors import render, smile, strand

RED, GOLD, DARK, TEAL = 'ed4841','ffb638','243459','159494'
PINK, CREAM = 'ff9484','fff0c1'


def cloud(studio):
    b = studio.bead
    # A scalloped cumulus, cool underneath, with no sun, rain or other weather cues.
    b((0,-7,0),(39,18,16),'b8e4fa')
    for x,y,z,r in [(-26,-3,-1,18),(23,1,-1,21),(-5,12,-3,24),
                    (-16,-10,3,17),(14,-10,3,17),(0,1,7,23)]:
        b((x,y,z),(r,r*.94,r*.88),'effbff' if y>=0 else 'cdf0ff')
    for k in (-1,1):
        eye(b,k*10,1,25,4)
        b((k*16,-6,20),(4,2.4,2),PINK)
    smile(b,-7,26,4.7)
    b((-9,23,14),(6,2.6,2),'ffffff',23)


def scaled(studio,scale):
    def bead(pos,radii,color,roll=0):
        studio.bead([v*scale for v in pos],[v*scale for v in radii],color,roll)
    return bead


def clock(studio):
    b = scaled(studio,.91)
    for k in (-1,1):
        b((k*21,-35,0),(6,9,7),DARK,k*28)
        b((k*17,23,0),(3.5,12,4),DARK,k*-34)
        b((k*22,33,0),(15,9,10),GOLD,k*-31)
        b((k*23,36,0),(13,7,9),RED,k*-31)
        b((k*24,42,0),(3,3,3),GOLD)
    b((0,31,0),(3,7,3),DARK)
    b((0,38,0),(7,3,5),GOLD)
    b((0,-4,0),(36,36,16),RED)
    b((0,-4,9),(33,33,10),DARK)
    b((0,-4,13),(31,31,8),GOLD)
    b((0,-4,16),(28,28,6),WHITE)
    for i in range(12):
        t = i*pi/6
        b((24*sin(t),-4+24*cos(t),19.6),(1.4,2.8 if i%3==0 else 1.5,1.3),DARK,-i*30)
    for x,y,r in [(-11,6,2.25),(14,9,1.6)]:
        strand(b,(0,-4,22),(x,y,21.5),r,DARK)
    b((0,-4,23),(3.6,3.6,2.1),RED)
    for k in (-1,1):
        eye(b,k*11,-11,21,3.2)
        b((k*15,-14,20),(2.6,1.6,1.2),PINK)
        b((k*8,-3,-15),(6,6,3),GOLD)
        b((k*8,-3,-18),(1,4,1),DARK,k*36)
    smile(b,-18,21,4)


def teddy(studio):
    b = scaled(studio,.91)
    fur,detail,paw = 'c57339','88412a','ffd796'
    b((0,-20,-2),(23,23,17),fur)
    b((0,-23,10),(15,16,8),paw)
    b((0,-31,-17),(9,9,9),detail)
    for k in (-1,1):
        b((k*24,30,0),(13,13,9),fur)
        b((k*24,30,6),(8,8,4),detail)
        b((k*25,30,9),(6,6,2),'ffae83')
        b((k*24,-17,0),(10,18,11),fur,k*33)
        b((k*17,-34,11),(13,12,13),fur,k*24)
        b((k*18,-34,20),(9,8,5),paw,k*24)
        b((k*18,-35,24),(5,4,2),detail)
        for j in range(3):
            b((k*18+(j-1)*4,-30,23),(1.6,1.5,1.7),detail)
    b((0,12,1),(29,25,22),fur)
    for k in (-1,1):
        eye(b,k*12,14,21,4.2)
        b((k*17,7,18),(4,2.6,2),PINK)
        b((k*8,-12,18),(9,6.6,4),TEAL,k*19)
    b((0,-12,20),(5,5,4),'78e3be')
    b((0,5,21),(13,10,7),paw)
    b((0,8,28),(6,4.3,3.2),'562733')
    b((-2,10,30),(1.8,1,1),'ffe9c9')
    strand(b,(0,5,28),(0,2,28),.85,detail)
    smile(b,1,27.5,4.7,detail)


def shoes(studio):
    b = scaled(studio,.96)
    # Tilt toward the camera so the opening and both laces read even head-on.
    c,s = cos(.61),sin(.61)
    studio.view = studio.view @ [[1,0,0],[0,c,-s],[0,s,c]]
    for k in (-1,1):
        # Stagger the pair and turn the toes out. A real hollow-looking collar,
        # raised heel, laces, toe cap and contrasting rubber sole survive at 58 px.
        def part(x,y,z,rx,ry,rz,color,roll=0):
            b((k*19+x+k*z*.09,y+k*3,z-k*4),(rx,ry,rz),color,roll)
        for j in range(17):
            t = j/16
            z = -21+t*42
            w = 14+t*2
            part(0,-21,z,w,5,13,DARK)
            part(0,-18,z,w+.5,6,13,WHITE)
            part(0,-6+4*(1-t),z,w,9+5*(1-t),13,RED)
        part(0,2,-14,15,20,16,RED)
        part(0,18,-15,15,6,16,GOLD)
        part(0,20,-15,12,4.8,13,DARK)
        part(0,14,-4,11,11,7,RED)
        part(0,-10,24,16,10,12,CREAM)
        for j in range(3):
            part(0,14-j*5,3+j*5,11,2.1,2.7,'ffffee',(-1)**j*9)
        for side in (-1,1):
            part(side*14,-4,-7,2,7,8,WHITE)
            part(side*15,-4,-7,2,5,5,TEAL)


def block(studio,center,radii,color):
    """Orthographic box with lit faces for the covers, page block and page edges."""
    n = len(studio.z)
    y,x = np.ogrid[:n,:n]
    x,y = (x+.5)*100/n-50,50-(y+.5)*100/n
    near = np.full((n,n),-np.inf)
    far = -near
    light = np.zeros_like(near)
    for c,r,(u,v,w) in zip(center,radii,studio.view.T):
        offset = c-u*x-v*y
        if abs(w)<1e-8:
            near[np.abs(offset)>r] = np.inf
            continue
        a,b = offset/w-abs(r/w),offset/w+abs(r/w)
        light[b<far] = .78+.27*np.sign(w)*(-.46*u+.68*v+.57*w)
        near = np.maximum(near,a)
        far = np.minimum(far,b)
    keep = (near<=far) & (far>studio.z)
    studio.z[keep] = far[keep]
    rgb = np.array(tuple(bytes.fromhex(color)))
    studio.rgba[keep,:3] = (rgb*light[keep,None]).clip(0,255)
    studio.rgba[keep,3] = 255


def book(studio):
    b = studio.bead
    block(studio,(1,1,0),(30,36,9),CREAM)
    for z in range(-7,9,3):
        block(studio,(1,1,z),(30.2,36.2,.35),'e9b86a')
    for k in (-1,1):
        block(studio,(0,1,k*11),(33,39,2.1),TEAL)
        for y in (-32,34):
            block(studio,(2,y,k*13),(26,.75,.4),GOLD)
        block(studio,(28,1,k*13),(.75,33,.4),GOLD)
    for j in range(-34,37,2):
        b((-31,j,0),(6,5,12.9),DARK if abs(j) not in (26,28) else GOLD)
    # A ribbon bookmark emerging from the pages.
    block(studio,(15,-38,0),(5,6,1.2),RED)
    for k in (-1,1):
        eye(b,3+k*12,-6,13,4.2)
        b((3+k*16,-13,13),(4,2.3,1.6),PINK)
        b((3+k*6,17,14),(9,5,2),GOLD,k*34)
    b((3,11,14),(1.2,6,1.2),GOLD)
    smile(b,-17,14,5)


if __name__ == '__main__':
    render([(cloud,'cloud','#b8e3f6'),(clock,'clock','#f4e3ba'),(teddy,'teddy bear','#ffdfd3'),
            (shoes,'shoes','#ddf3cc'),(book,'book','#f6e1d8')],
           'p12','keepsake',lambda model,studio: model(studio))
