"""Original clay miniatures for Redbok. Orthographic depth buffer, soft key and rim.
Run from the checkout with Python, Pillow and numpy. No source images required.
Each frame covers 96 x 120 game units, with the ground contact at (48,104).
"""
from pathlib import Path
from math import sin, cos, radians
import random

import numpy as np
from PIL import Image

S = 4
W, H = 96*S, 120*S
Y, X = np.mgrid[:H, :W].astype('f') / S
X -= 48
Y = 104-Y
MOSS = ['50884a', '77a73c', 'a2bf4d', 'c5d66a', 'd4df85']
SAGE = ['2f7657', '478c56', '6fa94f', '98c65f', 'bada83']
GOLD = ['648e38', '88a932', 'b9c744', 'dacf5f', 'f1dc83']


class Clay:
    def __init__(self):
        self.depth = np.full((H, W), -100., 'f')
        self.rgb = np.zeros((H, W, 3), 'f')
        self.normal = np.zeros_like(self.rgb)

    def oval(self, x, y, z, w, h, color, angle=0, thickness=None, taper=0):
        """Intersect the viewing ray with a rotated, optionally tapered ellipsoid."""
        a = radians(angle)
        c, s = cos(a), sin(a)
        r = max(w, h)*1.25
        box = np.s_[max(0, int((104-y-r)*S)):int((104-y+r)*S)+1,
                    max(0, int((48+x-r)*S)):int((48+x+r)*S)+1]
        dx, dy = X[box]-x, Y[box]-y
        v = (dy*c-dx*s)/h
        width = w*np.maximum(.3, 1-taper*v)
        u = (dx*c+dy*s)/width
        d = 1-u*u-v*v
        nz = np.sqrt(np.maximum(0, d))
        t = thickness or min(w, h)
        front = z+nz*t
        mask = (d > 0) & (front > self.depth[box])
        self.depth[box][mask] = front[mask]
        nx = u*t/width
        ny = (v+u*u*taper*w/width)*t/h
        self.normal[box][mask] = np.stack((nx*c-ny*s, ny*c+nx*s, nz), axis=2)[mask]
        self.rgb[box][mask] = list(bytes.fromhex(color))

    def render(self):
        # Nearby higher surfaces cast contact shadows. The longer samples follow
        # the warm light from top left. The back light separates overlapping leaves.
        n = self.normal / np.maximum(.001, np.linalg.norm(self.normal, axis=2, keepdims=True))
        x, y, z = n.transpose(2, 0, 1)
        key = -.51*x+.73*y+.45*z
        light = .76+.28*key+.07*y+.07*z
        occ = np.zeros_like(x)
        for radius, strength in [(1, .085), (3, .11), (7, .125), (13, .12)]:
            for a, b, weight in [(-1, -1, .55), (-1, 0, .22), (0, 1, .12), (1, 0, .11)]:
                other = np.roll(self.depth, (-a*S*radius, -b*S*radius), (0, 1))
                occ += strength*weight*np.clip((other-self.depth)/radius-.4, 0, 1)
        spec = 17*np.maximum(0, -.32*x+.49*y+.81*z)**14
        rim = 40*np.maximum(0, .87*x+.48*y-.12*z)**3
        rgb = self.rgb * (light-occ)[..., None] + (spec+rim)[..., None]*[1, .94, .61]
        rgb += (1-key[..., None])*[3, 4, 9]
        rgba = np.dstack((np.clip(rgb, 0, 255), 255*(self.depth > -100))).astype('uint8')
        return Image.fromarray(rgba).resize((W//2, H//2), Image.Resampling.LANCZOS)


def tuft(m, x, y, z, size, palette):
    for i, angle in enumerate([72, -65, 12, 49, -32]):
        length = size*(.72+.26*(i % 3)/2)
        m.oval(x+sin(radians(angle))*length/2, y+cos(radians(angle))*length/2,
               z+i*.55, size*.135, length*.6, palette[1+i%3], -angle, taper=.36)


def mushroom(m, x, y, z, r, color):
    m.oval(x, y+r*.47, z, .37*r, .72*r, 'ffdfaa', taper=.2)
    m.oval(x, y+r*1.1, z, r, .62*r, color, taper=.22)
    for dx, dy, size in [(-.45, .19, .14), (.06, .37, .1), (.48, .1, .13)]:
        m.oval(x+dx*r, y+r*(1.1+dy), z+.61*r, size*r, size*r*.64, 'ffedbc')


def daisy(m, x, y, z, r, color):
    for a in range(0, 360, 60):
        m.oval(x+r*cos(radians(a)), y+.68*r*sin(radians(a)), z, r*.82, r*.67, color)
    m.oval(x, y+.15*r, z+r*.6, r*.76, r*.62, 'ffb431')


def miniature(i):
    m = Clay()
    rand = random.Random(705+i)
    p = [MOSS, SAGE, MOSS, GOLD][i % 4]
    if i < 8:
        # Buttress roots, curved forks, a knothole and a two-tier leafy crown.
        lean = rand.uniform(-7, 7)
        for j, a in enumerate([67, -70, -28]):
            m.oval(-sin(radians(a))*9, 3, j*3, 4, 12, 'be783e', a, taper=.31)
        m.oval(lean*.45, 28, 1, 8.7, 32, 'bc753b', -lean, taper=.48)
        for side in (-1, 1):
            m.oval(lean+side*9, 40, 0, 4.4, 18, 'ad6335', side*-40, taper=.3)
        m.oval(lean*.2-3, 17, 9.2, 2.5, 3.3, 'e29a50', -14)
        m.oval(lean*.2-3, 17, 10.2, 1.65, 2.25, '81411f')
        for side in (-1, 1):
            m.oval(lean+side*19, 51+rand.uniform(-4, 4), -2, 18, 19, p[1], side*24)
        m.oval(lean, 62, 1, 25, 27, p[2], taper=.13)
        for side in (-1, 1):
            m.oval(lean+side*14, 54+rand.uniform(-3, 4), 12, 17, 16, p[1 if side > 0 else 3])
        m.oval(lean-3, 70, 13, 19, 19, p[3], 12, taper=.15)
        m.oval(lean+3, 52, 21, 14, 12, p[2])
        for j in range(3):
            m.oval(lean-11+j*5, 71+(j%2)*4, 32, 2.4, 1.3, p[4], -24)
        tuft(m, 13, -2, 12, 14, SAGE)
        if i % 2:
            mushroom(m, -14, -2, 14, 5, 'f57848')
        else:
            daisy(m, 13, 3, 18, 2.5, 'fff3c8')
    elif i < 12:
        for j, (x, y, r) in enumerate([(0, 20, 19), (-15, 11, 12), (14, 12, 14), (0, 9, 12)]):
            m.oval(x, y, j*6, r*1.1, r, p[[2, 3, 1, 2][j]], taper=.12)
        tuft(m, -17, -2, 20, 15, SAGE)
        for j, (x, y) in enumerate([(-7, 16), (-2, 21), (3, 15)]):
            if i % 2:
                m.oval(x, y, 31, 3, 3.2, ['ff7961', 'e85749', 'ff9b55'][j])
            else:
                daisy(m, x, y, 31, 2, 'fffacd')
    elif i < 16:
        for j, (x, y, w, h) in enumerate([(-5, 10, 17, 15), (10, 7, 13, 9), (-14, 3, 9, 5)]):
            m.oval(x, y, j*9, w, h, ['ada986', 'd0c599', 'e8d6a5'][j], 13-j*16, taper=.12)
        tuft(m, 9, -1, 23, 16, p)
        mushroom(m, -4, -2, 25, 6, 'ed6849' if i%2 else 'ed9b33')
        mushroom(m, -12, -3, 26, 3.8, 'ffac50')
    elif i < 20:
        tuft(m, -3, 0, 0, 12, p)
        if i%2:
            daisy(m, -4, 5, 5, 2.3, 'fff7d9')
            daisy(m, 3, 2, 6, 1.6, 'ffd578')
        else:
            m.oval(4, 1, 5, 4, 2.8, 'dbcb9b')
    else:
        for j in range(3):
            m.oval(j*7-7, rand.uniform(-3, 3), j*2, 4-j*.7, 1.7-j*.25, 'dbc18f' if i%2 else p[2], j*12-16)
    return m.render()


def pack(frames, name):
    out = Image.new('RGBA', (8*W//2, (len(frames)+7)//8*H//2))
    for i, frame in enumerate(frames):
        l, t, r, b = frame.getbbox()
        assert l > 1 and t > 1 and r < frame.width-1 and b < frame.height-1, i
        out.paste(frame, (i%8*W//2, i//8*H//2))
    folder = Path('public/assets/map-2.5d')
    folder.mkdir(exist_ok=True)
    out.save(folder / (name+'.webp'), quality=93, method=6)


if __name__ == '__main__':
    pack([miniature(i) for i in range(24)], 'woodland')
