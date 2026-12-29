"""Original wall miniatures for Redbok. Run python -B scripts/biome_models.py.
Rows contain tall, medium, low, verge and floor art. Two texels per game pixel.
"""
from pathlib import Path
from math import cos, sin, radians
import random
from PIL import Image, ImageDraw

from woodland_map import Clay, daisy, tuft, SAGE, GOLD

OUT = Path('public/assets/map-2.5d')
SNOW = 'e3f6ff'


def rocks(m, colors, size, snow=False):
    for i, (x, y, w, h, angle) in enumerate([
        (-.22, .42, .76, .64, 15), (.48, .29, .59, .49, -10),
        (-.73, .13, .39, .32, -4), (.05, .09, .43, .29, -7)
    ]):
        z = i * size * .45
        m.oval(x*size, y*size, z, w*size, h*size, colors[i % len(colors)], angle, taper=.18)
        if snow:
            m.oval(x*size, (y+h*.74)*size, z+1, w*size, .38*h*size, SNOW, angle)


def mesa(m, x, size, z):
    # Sandstone exposed in softer red and ochre seams, with an overhanging cap.
    m.oval(x, 22*size, z, 15*size, 27*size, 'ce643b', taper=.42)
    m.oval(x-3*size, 29*size, z+3, 10*size, 21*size, 'df7841', 4)
    for y, w, h, color in [(11, 17, 7, 'b64d34'), (15, 17, 4, 'ef9252'),
                            (33, 14, 4, 'f28d48'), (42, 16, 8, 'b95437'),
                            (47, 17, 7, 'fa9f54'), (51, 15, 4, 'ffcd81')]:
        m.oval(x, y*size, z, w*size, h*size, color, 5, thickness=w*size)
    m.oval(x-9*size, 9*size, z+10*size, 9*size, 13*size, 'e27a45', -20, taper=.55)


def cactus(m, x, size, z, blossom):
    # Fluted stem with an asymmetric pair of elbows.
    for side, h in [(-1, 38), (1, 30)]:
        m.oval(x+side*11*size, (h-13)*size, z, 10*size, 5*size, '4e9d65', 14*side)
        m.oval(x+side*16*size, (h-6)*size, z, 5*size, 11*size, '72bd64')
    m.oval(x, 24*size, z+1, 9*size, 29*size, '428458')
    for i in range(-1, 2):
        m.oval(x+4*i*size, 24*size, z+(7-2*i*i)*size, 4*size, 28*size,
               ['90c650', '64b350', '529950'][i+1])
        for j in range(4):
            m.oval(x+(4*i-.7)*size, (9+10*j+3*i*i)*size, z+(11-2*i*i)*size,
                   .8*size, 1.2*size, 'f2e494')
    daisy(m, x-2*size, 52*size, z+6*size, 3.6*size, blossom)


def desert(m, i):
    sand = ['cb7848', 'f19c55', 'ffbd6d', 'ec9058']
    if i in (0, 4):
        cactus(m, 0, 1 if i == 0 else .59, 0, 'ff5670')
        rocks(m, sand, 7)
    elif i in (1, 3, 5):
        s = [1, .84, .6][i//2]
        mesa(m, -5*s, s, 0)
        if i == 3:
            mesa(m, 14, .53, 12)
        tuft(m, -14*s, -2, 17, 14*s, GOLD)
        tuft(m, 11*s, -1, 19, 10*s, SAGE)
    elif i in (2, 6, 9):
        s = {2: 1, 6: .65, 9: .4}[i]
        for j, (x, y, a) in enumerate([(-7, 29, 34), (11, 25, -30), (5, 43, -14), (0, 11, 0)]):
            m.oval(x*s, y*s, j*3, 9*s, 13*s, ['48a273', '6fc178', '94cd62', '6bb158'][j], a)
            for dx, dy in [(-3, 2), (1, 6), (2, -3)]:
                m.oval((x+dx)*s, (y+dy)*s, j*3+9*s, .95*s, 1.1*s, 'f9efac')
        daisy(m, -14*s, 39*s, 10, 3*s, 'ff6551')
        daisy(m, 8*s, 55*s, 13, 3*s, 'ff6290')
    elif i in (7, 8, 10):
        rocks(m, sand[::-1] if i == 10 else sand, {7: 22, 8: 15, 10: 11}[i])
        tuft(m, 8, 0, 23, 12, GOLD)
    elif i in (11, 12):
        tuft(m, 0, 0, 0, 19 if i == 11 else 9, SAGE)
        daisy(m, -4, 5, 7, 2.8, 'ff773a')
    else:
        crumbs(m, i, sand)


def berries(m, x, y, z, s):
    for j, (dx, dy) in enumerate([(-3, 0), (3, 1), (0, -4)]):
        m.oval(x+dx*s, y+dy*s, z+j, 3.3*s, 3.5*s, 'fa4147')
        m.oval(x+(dx-.8)*s, y+(dy+1)*s, z+j+3*s, .8*s, .7*s, 'ffd5ba')


def pine(m, s, color):
    m.oval(0, 10*s, 0, 4*s, 13*s, '80504a')
    for j, w in enumerate([23, 17, 11]):
        y, z = (17+j*15)*s, j*8
        m.oval(0, y+3*s, z, w*s, 13*s, color, taper=.52)
        # Scalloped snowy boughs, lifting towards the tip.
        for k in [-2, 2, -1, 1, 0]:
            x = k*.4*w*s
            m.oval(x, y+(4-abs(k))*s, z+10-abs(k)*3,
                   .46*w*s, 7*s, SNOW, -18*k, taper=.26)
        m.oval(0, y+7*s, z+8, .71*w*s, 10*s, 'f1faff', taper=.42)


def winter(m, i):
    blue = ['5984b1', '739bcc', '95c9dc', '5894b7']
    if i in (0, 2, 4):
        s = {0: 1, 2: .85, 4: .58}[i]
        pine(m, s, '196573' if i == 0 else '32948d')
        if i == 2:
            berries(m, 5, 13, 25, .75)
        m.oval(-2, 0, 10, 12*s, 4*s, 'c1e4ff')
    elif i in (1, 5, 8):
        s = {1: 1, 5: .63, 8: .4}[i]
        m.oval(0, 19*s, 0, 4*s, 24*s, '885653', taper=.4)
        for j, (dx, y) in enumerate([(-15, 32), (14, 28), (3, 48)]):
            m.oval(dx*s/2, (y-7)*s, 1, 2.3*s, 14*s, '734455', -dx*3)
            for k in [-1, 1, 0]:
                m.oval((dx+7*k)*s, (y+2-abs(k)*3)*s, 3, 8*s, 9*s, '287478')
                m.oval((dx+7*k)*s, (y+7-abs(k)*3)*s, 7, 8*s, 6*s, SNOW)
            berries(m, (dx-2)*s, (y-3)*s, 13, s)
        rocks(m, blue, s*9, True)
    elif i in (3, 6, 9, 10):
        s = {3: 23, 6: 18, 9: 15, 10: 11}[i]
        rocks(m, blue, s, True)
        if i == 3:
            pine(m, .74, '207689')
        elif i == 10:
            berries(m, 8, 3, 25, .7)
    elif i in (7, 11, 12):
        s = {7: 1, 11: .72, 12: .32}[i]
        for j, a in enumerate([-39, 38, -14, 19, 0]):
            m.oval(sin(radians(a))*s*18, 8*s, j*3, 6*s, 13*s, '347e8e', -a, taper=.4)
        m.oval(1, 1, 16, 16*s, 5*s, 'bcdafa')
        m.oval(0, 14*s, 16, 11*s, 5*s, 'edfaff')
        if i != 12:
            berries(m, -3*s, 11*s, 20, s)
    else:
        crumbs(m, i, ['a9cfee', 'edfaff', 'bfdef3'])


def crumbs(m, i, palette):
    for j in range(2 if i == 14 else 3):
        m.oval(-6+6*j, 2*((i+j)%3)-2, j*2, 3.6-j*.7, 1.8-j*.3, palette[j], 17*j-20)


def crystals(image, i):
    # Faceted quartz. Paint cut faces over the clay plinth in 2x coordinates.
    cyan = ['347da7', '54d5de', 'd4fff8', '92fff5', '2883bf']
    lilac = ['6b4cb7', 'c28dfb', 'ffe4ff', 'e2b9ff', '8a62dc']
    scale = {0: 1, 2: .85, 4: .56, 6: .61, 8: .36, 12: .17}[i]
    d = ImageDraw.Draw(image)
    for x, h, a, w in [(8, 39, 23, 8), (-3, 60, -8, 10), (-11, 27, -32, 6), (3, 22, 9, 6)]:
        p = cyan if (i in (0, 6, 12)) == (h > 30) else lilac
        c, s = cos(radians(a)), sin(radians(a))
        def point(dx, dy):
            return (round(64+2*scale*(x+dx*c+dy*s)), round(142-2*scale*(dy*c-dx*s)))
        tip, ridge = point(0, h), point(-.28*w, h-1.6*w)
        left, right = point(-w, h-1.35*w), point(w, h-1.05*w)
        base = point(-.2*w, -2)
        d.polygon([left, ridge, base, point(-w, 0)], '#'+p[1])
        d.polygon([right, ridge, base, point(w, 0)], '#'+p[0])
        d.polygon([tip, left, ridge], '#'+p[2])
        d.polygon([tip, right, ridge], '#'+p[3])
        d.polygon([right, point(w, 0), point(0, 3)], '#'+p[4])
        d.line([left, ridge, right], fill='#ffffff', width=2)
        d.line([ridge, point(-.2*w, .48*h)], fill='#'+p[2], width=2)


def cave(m, i):
    slate = ['51467c', '413662', '69619c', '443d70']
    if i in (0, 2, 4, 6, 8, 12):
        rocks(m, slate, {0: 20, 2: 20, 4: 15, 6: 16, 8: 10, 12: 5}[i])
    elif i in (1, 5, 9):
        s = {1: 1, 5: .65, 9: .41}[i]
        for j, (x, h, w) in enumerate([(-8, 45, 16), (12, 31, 12), (-3, 16, 8)]):
            z = j*10
            m.oval(x*s, h*s/2, z, w*.28*s, h*.58*s, '8e82bf', taper=.3)
            m.oval(x*s, h*s, z+1, w*s, w*.7*s, '34bdbb' if j != 1 else 'f69a56', taper=.35)
            m.oval(x*s, (h-6)*s, z+3, w*s, w*.22*s, 'ffefac')
            for k in [-1, 0, 1]:
                m.oval((x+k*.47*w)*s, (h+4-abs(k)*3)*s, z+w*.73*s,
                       1.7*s, 1.3*s, 'f3fff2')
    elif i in (3, 7, 10, 11):
        if i == 3:
            for j, (x, h) in enumerate([(-6, 27), (11, 19), (0, 11)]):
                m.oval(x, h, 5*j, 8, h, slate[j], 6-j*12, taper=.62)
        rocks(m, slate, {3: 20, 7: 22, 10: 13, 11: 10}[i])
        if i in (7, 11):
            tuft(m, -5, 0, 26, 13, ['293b62', '2b819e', '60dbd0', '8adacc'])
    else:
        crumbs(m, i, ['766792', '8f83ae', '55bfc7'])


def surface(name, index):
    """Translucent brush marks on the floor, no outlines like the actors'."""
    tile = Image.new('RGBA', (128, 160))
    d = ImageDraw.Draw(tile)
    rand = random.Random(705 + index)
    if name == 'cave':
        for x, y, w in [(60, 75, 35), (87, 108, 24), (28, 112, 16), (90, 43, 16)][:4-index%3]:
            poly = []
            for k in range(8):
                angle = k*.785 + rand.uniform(-.18, .18)
                radius = rand.uniform(.75, 1.12)*w
                poly.append((x+cos(angle)*radius, y+sin(angle)*radius*.56))
            d.polygon(poly, (28, 18, 60, 61))
            d.polygon([(u, v-3) for u, v in poly], (171, 151, 221, 39))
            d.line(poly[4:7], (120, 213, 230, 60), 2)
    else:
        snow = name == 'winter'
        for j in range(1+index%3):
            x, y, w = rand.randint(49, 79), 56+19*j, rand.randint(22, 46)
            arc = [(x+k, y+6*sin(k*.05+index)+k*.08) for k in range(-w, w)]
            band = [(u, v+6*(1-((u-x)/w)**2)) for u, v in reversed(arc)]
            d.polygon(arc+band, (76, 158, 225, 47) if snow else (208, 112, 31, 49))
            d.line(arc, (255, 255, 230, 154), 3)
    for j in range(7):
        x, y = rand.randint(10, 112), rand.randint(25, 137)
        color = {'desert': (178, 98, 43, 105), 'cave': (163, 227, 255, 105),
                 'winter': (65, 155, 222, 90)}[name]
        w = rand.randint(2, 6)
        d.ellipse((x, y, x+w, y+3), color)
        d.ellipse((x, y-2, x+w, y), (255, 255, 244, 154))
    tile.putalpha(tile.getchannel('A').point(lambda alpha: alpha*.68))
    return tile


def pack(name, draw, floor=surface):
    atlas = Image.new('RGBA', (512, 800))
    for i in range(16):
        model = Clay()
        draw(model, i)
        tile = model.render().crop((32, 68, 160, 228))
        if name == 'cave' and i in (0, 2, 4, 6, 8, 12):
            crystals(tile, i)
        l, t, r, b = tile.getbbox()
        assert l > 0 and t > 0 and r < 128 and b < 160, (name, i, tile.getbbox())
        atlas.paste(tile, (128*(i % 4), 160*(i//4)))
    for i in range(4):
        atlas.paste(floor(name, i), (128*i, 640))
    path = OUT / (name+'.webp')
    atlas.save(path, quality=94, method=6)
    print(path, path.stat().st_size)


if __name__ == '__main__':
    for key, draw in [('desert', desert), ('cave', cave), ('winter', winter)]:
        pack(key, draw)
