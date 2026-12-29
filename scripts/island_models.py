"""Rebuild the four P5 clay atlases with python -B scripts/island_models.py."""
from math import cos, sin, radians, pi
import random

import numpy as np
from PIL import Image, ImageDraw

from woodland_map import X, Y, S, tuft, GOLD, SAGE
from biome_models import pack, rocks, crumbs

CREAM, HONEY, WOOD = 'fff1c1', 'ffb538', '9c5330'
INK, COPPER, BRASS, TEAL = '293959', 'd6723c', 'ffbd58', '309aa6'
PAINT = ['f24b69', 'ff9751', 'ffda52', '52d4a0', '539dfa', 'a764dc']


def block(m, x, y, z, w, h, bevel, color, angle=0):
    """Rounded plank, half extents w,h. Intersect its bevel in Clay's depth buffer."""
    c, s = cos(radians(angle)), sin(radians(angle))
    r = w+h+1
    box = np.s_[max(0, int((104-y-r)*S)):int((104-y+r)*S)+1,
                max(0, int((48+x-r)*S)):int((48+x+r)*S)+1]
    dx, dy = X[box]-x, Y[box]-y
    u, v = dx*c+dy*s, dy*c-dx*s
    nx = np.sign(u)*np.maximum(0, abs(u)-w+bevel)/bevel
    ny = np.sign(v)*np.maximum(0, abs(v)-h+bevel)/bevel
    d = 1-nx*nx-ny*ny
    nz = np.sqrt(np.maximum(0, d))
    front = z+nz*bevel
    mask = (d > 0) & (front > m.depth[box])
    m.depth[box][mask] = front[mask]
    m.normal[box][mask] = np.stack((nx*c-ny*s, ny*c+nx*s, nz), axis=2)[mask]
    m.rgb[box][mask] = list(bytes.fromhex(color))


def shell(m, s, color):
    # A scallop fan with raised ribs and a hinged foot.
    for j in [-3, 3, -2, 2, -1, 1, 0]:
        a = radians(j*19)
        m.oval(18*s*sin(a), 17*s*cos(a), 5-abs(j), 6.5*s, 16*s,
               color if j % 2 == 0 else 'ffb888', -19*j, taper=-.28)
        m.oval(21*s*sin(a), 20*s*cos(a), 5-abs(j)+6*s, 1*s, 9*s, CREAM, -19*j)
    m.oval(0, 0, 12, 9*s, 4*s, color)


def ocean(m, i):
    blue = ['27618a', '4172a1', '3589ad', '50aaa8']
    if i in (0, 3, 4, 8, 12):
        s = {0: 1, 3: .9, 4: .59, 8: .38, 12: .14}[i]
        # Swaying blades of bladder kelp on a knuckle of reef.
        for j, (x, y, a) in enumerate([(-13, 19, 27), (12, 20, -23), (-4, 27, 8), (4, 16, -14)]):
            dx = x if i != 3 else -x
            a = a if i != 3 else -a
            p = ['138e88', '24b4a0', '73d77e', 'b8e563'] if i != 3 else ['5351ad', '9561db', 'f179a5', 'ff986e']
            m.oval(dx*s, y*s, j*3, 7*s, (y+5)*s, p[j], a, taper=.18)
            m.oval((dx-1)*s, y*s, j*3+6*s, 1*s, y*.86*s, 'd4f797', a)
        for j, (x, y) in enumerate([(10, 28), (15, 34), (-14, 17)]):
            m.oval(x*s, y*s, 14+j, 3*s, 4*s, HONEY)
        rocks(m, blue, s*14)
    elif i in (1, 5, 9):
        s = {1: 1, 5: .63, 9: .4}[i]
        for j, (x, y, w) in enumerate([(-6, 51, 10), (12, 36, 9), (-17, 26, 7), (0, 20, 7)]):
            z = j*9
            block(m, x*s, y*s*.5, z, w*s, (y*.5+2)*s, .9*w*s, ['ee755c', 'ff9668'][j % 2])
            for k, color in enumerate(['ed7255', 'ffc684', 'a54159']):
                m.oval(x*s, (y+k)*s, z+w*s+k, (1.15-.2*k)*w*s, (.62-.12*k)*w*s, color)
            for k in range(3):
                m.oval((x-2+3*(k % 2))*s, (y-9-k*4)*s, z+w*s, 1.4*s, 1.6*s, 'ffc882')
        tuft(m, 10*s, -2, 42, 16*s, SAGE)
    elif i in (2, 6, 10, 13):
        shell(m, {2: .98, 6: .87, 10: .59, 13: .22}[i], 'ff7792' if i != 6 else 'ff9042')
    elif i in (7, 11):
        rocks(m, blue, 22 if i == 7 else 14)
        tuft(m, -5, 0, 26, 18 if i == 7 else 11, ['146581', '119194', '38bba7', '80edb6'])
    else:
        crumbs(m, i, ['529eb9', 'f6ad89', 'fff3cc'])


def windmill(m):
    m.oval(0, 16, 0, 15, 21, CREAM, taper=.26)
    m.oval(0, 36, 2, 17, 14, 'df4830', taper=.35)
    m.oval(0, 29, 4, 18, 5, 'a74329', thickness=14)
    block(m, 0, 5, 16, 5, 8, 4, WOOD)
    for a in range(31, 360, 90):
        c, s = cos(radians(a)), sin(radians(a))
        block(m, 12*c, 36+12*s, 20, 12, 1.6, 1, WOOD, a)
        block(m, 16*c-3*s, 36+16*s+3*c, 21, 8, 3.6, 1.2, CREAM, a)
        for t in (11, 16, 21):
            block(m, t*c-3*s, 36+t*s+3*c, 23, .6, 3.6, .5, 'c98041', a)
    m.oval(0, 36, 24, 5, 5, 'b94731')
    m.oval(0, 36, 29, 2, 2, HONEY)
    tuft(m, -12, -1, 23, 12, GOLD)


def farm(m, i):
    if i == 0:
        windmill(m)
    elif i in (1, 4, 8, 12):
        s = {1: 1, 4: .58, 8: .4, 12: .14}[i]
        m.oval(0, 19*s, 0, 3*s, 23*s, '658237')
        for side in (-1, 1):
            m.oval(side*10*s, (12+side*3)*s, 2, 6*s, 12*s, '7faf39', -side*52, taper=.35)
        for j in range(14):
            a = j*pi/7
            m.oval(15*s*cos(a), (37+15*sin(a))*s, 4, 8*s, 4*s,
                   HONEY if j % 2 else 'ffdf37', j*180/7)
        m.oval(0, 37*s, 7, 12*s, 12*s, '8e4727')
        for j in range(9):
            a = j*2*pi/9
            m.oval(7*s*cos(a), (37+7*sin(a))*s, 7+10*s, 1.2*s, 1.2*s, 'ffc047')
    elif i in (2, 5, 9):
        s = {2: 1, 5: .65, 9: .39}[i]
        for j, a in enumerate([-24, 24, -12, 12, 0]):
            c, v = cos(radians(a)), sin(radians(a))
            m.oval(3*s*v, 18*s, j, 2.8*s, 23*s, 'e29a32', -a)
            for k in range(8):
                r, side = 13+2.55*k, (-1)**k
                m.oval((r*v+side*2.7)*s, (23+r*c)*s, j+3, 2.6*s, 5.2*s,
                       'ffdc66' if k % 2 else 'ffbc34', -a-side*29, taper=.23)
        for k in (0, 4):
            block(m, 0, (12+k)*s, 11, 12*s, 2.4*s, 2*s, 'bb4934')
    elif i == 3:
        m.oval(0, 17, 0, 6, 21, WOOD, -6, taper=.3)
        for j, (x, y) in enumerate([(-11, 32), (11, 32), (1, 44), (-4, 31)]):
            m.oval(x, y, j*4, 15, 15, SAGE[j+1])
        for x, y in [(-16, 34), (11, 30), (3, 48), (-6, 24), (-4, 41)]:
            m.oval(x, y, 27, 4, 4, 'eb3b31')
            m.oval(x-1, y+1, 31, 1, 1, CREAM)
        tuft(m, -6, 0, 10, 11, GOLD)
    elif i in (6, 10):
        s = 1 if i == 6 else .7
        block(m, 0, 13*s, 0, 22*s, 17*s, 5*s, 'f8ba46')
        for j in range(6):
            block(m, 0, j*5*s, 5, 21*s, 1.5*s, 1.5*s, 'ffd568')
        for side in [-1, 1]:
            block(m, side*11*s, 13*s, 8, 2*s, 17*s, 2*s, WOOD)
        tuft(m, 15*s, 0, 14, 11*s, SAGE)
    elif i in (7, 11):
        s = 1 if i == 7 else .7
        for j in [-2, 2, -1, 1, 0]:
            m.oval(7*j*s, 11*s, 7-abs(j)*4, 8*s, (15-abs(j))*s, 'ff8827', 7*j)
        m.oval(2*s, 26*s, 8, 3*s, 7*s, '59713a', -24)
        tuft(m, -6*s, 22*s, 12, 13*s, SAGE)
    elif i == 13:
        tuft(m, 0, 0, 0, 8, GOLD)
    else:
        crumbs(m, i, ['c2874a', 'ffc85f', 'c5d352'])


def gear(m, x, y, z, s, color):
    for a in range(0, 180, 45):
        block(m, x, y, z, 17*s, 3.8*s, 1.7*s, color, a)
    for k, (r, p) in enumerate([(14, color), (10, INK), (7, color), (4, INK)]):
        m.oval(x, y, z+(1+k*2)*s, r*s, r*s, p, thickness=3*s)


def robots(m, i):
    if i in (0, 4, 9):
        s = {0: 1, 4: .61, 9: .39}[i]
        # Enamel boiler with a glass pressure gauge, copper straps and rivets.
        block(m, 0, 25*s, 0, 17*s, 28*s, 15*s, TEAL)
        for y in (4, 42):
            block(m, 0, y*s, 15*s, 20*s, 4*s, 3*s, COPPER)
            for x in (-14, 0, 14):
                m.oval(x*s, y*s, 18*s, 2*s, 2*s, BRASS)
        for z, r, p in [(16, 13, BRASS), (20, 10, INK), (22, 8, CREAM)]:
            m.oval(0, 23*s, z*s, r*s, r*s, p, thickness=4*s)
        m.oval(2*s, 25*s, 27*s, 1.5*s, 5*s, 'd24636', -39)
        gear(m, -13*s, 50*s, 1, .63*s, BRASS)
    elif i in (1, 5, 10, 12):
        s = {1: 1, 5: .71, 10: .46, 12: .18}[i]
        gear(m, 6*s, 25*s, 0, 1.26*s, BRASS)
        gear(m, -12*s, 11*s, 15, .86*s, TEAL)
    elif i in (2, 6, 8, 13):
        s = {2: 1, 6: .68, 8: .44, 13: .14}[i]
        for j, (x, y, p) in enumerate([(-10, 47, COPPER), (11, 26, TEAL)]):
            block(m, x*s, y*s*.5, j, 9*s, (y*.5+3)*s, 8*s, p)
            for h in (6, y-2):
                block(m, x*s, h*s, j+8*s, 12*s, 4*s, 3*s, BRASS)
            for k, (r, color) in enumerate([(12, 'ffe49d'), (9, WOOD), (7, INK)]):
                m.oval(x*s, (y+1)*s, j+(11+k*4)*s, r*s, .5*r*s, color, thickness=4*s)
    elif i in (3, 7, 11):
        s = {3: 1, 7: .64, 11: .41}[i]
        # Stacked ceramic insulators with softly lit glass centres.
        block(m, 0, 23*s, 0, 10*s, 24*s, 8*s, '6cffff')
        for j in range(5):
            m.oval(0, (3+11*j)*s, 9*s, (19-j)*s, 5*s, '587190', thickness=12*s)
            m.oval(0, (5+11*j)*s, 16*s, (18-j)*s, 2*s, BRASS)
        m.oval(0, 51*s, 4, 10*s, 9*s, '67f8ff')
    else:
        crumbs(m, i, ['56839b', BRASS, TEAL])


def cloud(m, x, y, z, s):
    for j, (u, v, r) in enumerate([(-9, 5, 6), (0, 8, 9), (8, 4, 7), (-3, 3, 7)]):
        m.oval(x+u*s, y+v*s, z+j*s, r*s, r*s, ['b6ceff', 'fffbff', 'd4e5ff', 'fff3ff'][j])


def colors(m, i):
    if i in (0, 4):
        s = 1 if i == 0 else .7
        # Round continuous bands from overlapping beads, receding towards the centre.
        for j, p in enumerate(PAINT):
            for k in range(49):
                a, r = k*pi/48, (23-j*3.1)*s
                m.oval(r*cos(a), 10*s+1.6*r*sin(a), -j*s, 2.45*s, 3.2*s, p)
        for side in (-1, 1):
            cloud(m, side*16*s, 0, 4, .87*s)
    elif i in (1, 5, 8):
        s = {1: 1, 5: .6, 8: .39}[i]
        for j, a in enumerate([-13, 17, 2]):
            p = PAINT[(j*2+i) % 6]
            c, v = cos(radians(a)), sin(radians(a))
            for y, h, color in [(26, 19, 'ffb369'), (43, 6, '7b91b2')]:
                block(m, -y*v*s, y*c*s, j*11, 3.8*s, h*s, 3*s, color, a)
            m.oval(-52*v*s, 52*c*s, j*11, 5*s, 9*s, p, a, taper=.55)
        block(m, 0, 10*s, 29, 16*s, 13*s, 7*s, '257dab')
        block(m, 0, 20*s, 36, 18*s, 4*s, 3*s, '64dde0')
        for x, y in [(-9, 14), (3, 17), (8, 11)]:
            m.oval(x*s, y*s, 40, 3*s, (22-y)*s, 'ffc83f')
    elif i in (2, 6, 9):
        s = {2: 1, 6: .61, 9: .4}[i]
        for j, (x, y, a) in enumerate([(-13, 36, 11), (12, 31, -8), (0, 47, 0)]):
            p = PAINT[(j*2+i) % 6]
            z = j*10
            block(m, x*s, y*s/2, z, 7*s, (y/2+2)*s, 6*s, p, a)
            m.oval((x-y*sin(radians(a))/2)*s, (y+3)*s, z, 5.5*s, 10*s, p, a, taper=.6)
            block(m, x*s, y*s/2, z+6*s, 7*s, 7*s, 2*s, CREAM, a)
            m.oval(x*s, y*s/2, z+9*s, 3.6*s, 5*s, p, a)
    elif i in (3, 7, 10, 12):
        s = {3: 1, 7: .62, 10: .4, 12: .15}[i]
        m.oval(0, 17*s, 0, 2*s, 20*s, 'ffa849')
        for j, p in enumerate(PAINT):
            a = j*pi/3
            m.oval(13*cos(a)*s, (35+13*sin(a))*s, 5, 6*s, 13*s, p, 60*j-70, taper=-.45)
        m.oval(0, 35*s, 11, 6*s, 6*s, CREAM)
        cloud(m, 0, 0, 15, .7*s)
    elif i in (11, 13):
        cloud(m, 0, 0, 0, 1 if i == 11 else .43)
    else:
        crumbs(m, i, ['d788ba', '72cecf', 'f6c451'])


def floor(name, index):
    """Low-contrast caustics, straw, inlaid circuits and washes of watercolour."""
    tile = Image.new('RGBA', (128, 160))
    d = ImageDraw.Draw(tile)
    rng = random.Random(1600+index)
    for j in range([2, 1, 3, 1][index]):
        x, y = rng.randrange(42, 84), 47+28*j+rng.randrange(-7, 8)
        if index % 2:
            y += 28
        if name == 'ocean':
            if index % 2:
                for u, v, r in [(x, y, 9), (x+16, y-11, 5), (x+5, y-20, 3)]:
                    d.ellipse((u-r, v-r, u+r, v+r), outline=(251, 255, 227, 119), width=2)
                    d.ellipse((u-r+2, v-r+2, u-r+5, v-r+5), (255, 255, 255, 150))
                continue
            for k in (-1, 1):
                d.arc((x+20*k-20, y-13, x+20*k+20, y+13), 27 if k > 0 else 0,
                      180 if k > 0 else 153, (246, 255, 215, 83), 4)
            d.ellipse((x-3, y+1, x+3, y+8), (255, 255, 229, 118))
        elif name == 'farm':
            for k in range(3):
                u, v = x+rng.randrange(-28, 29), y+rng.randrange(-9, 10)
                d.ellipse((u, v, u+8, v+4), (173, 90, 43, 56))
            if index != 3:
                d.line((x-12, y+8, x+15, y-5+j*8+9*index), (211, 121, 40, 74), 4)
                d.line((x-12, y+5, x+15, y-8+j*8+9*index), (255, 254, 184, 155), 3)
        elif name == 'robots':
            if index == 3:
                for k in range(3):
                    d.line((x-14, y+k*7, x+14, y+k*7), (64, 112, 149, 56), 3)
                break
            if j == 2:
                break
            sign = -1 if index == 2 else 1
            u, v = x+24*sign, y+(12 if index == 1 else -12)
            pts = [(x-33*sign, y), (x, y), (x+12*sign, v), (u, v)]
            d.line([(a, b+3) for a, b in pts], (250, 255, 253, 97), 3)
            d.line(pts, (55, 96, 143, 57), 3)
            d.ellipse((u-5, v-5, u+5, v+5), outline=(55, 96, 143, 81), width=3)
        else:
            p = tuple(bytes.fromhex(PAINT[(index*2+j) % 6]))
            for k in range(5):
                u, v = x-28+13*k, y+int(6*cos(index+k))+(index-1)*(k-2)*5
                d.ellipse((u-11, v-5, u+11, v+5), p+(32,))
            d.ellipse((x-15, y+12, x-10, y+17), p+(91,))
    return tile


if __name__ == '__main__':
    for model in (ocean, farm, robots, colors):
        pack(model.__name__, model, floor)
