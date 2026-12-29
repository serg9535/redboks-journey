"""Directional adventure models. Rebuild with python -B scripts/island_actors.py."""
from math import sin, cos, pi
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from pet_models import Studio, INK, PINK, WHITE

SIZE = 224
OUT = Path('public/assets/characters-2.5d')
DOC = Path('docs/2.5d/biomes-v02')
SNOW, SPOT, GOLD = 'fffafa', '363349', 'ffb32a'
WOOD = '974229'


def eye(ball, x, y, z, r=5, color=INK):
    ball((x, y, z), (r, r*1.25, r*.82), color)
    ball((x-r*.26, y+r*.47, z+r*.72), (r*.37, r*.38, r*.21), 'ffffff')
    ball((x+r*.34, y-r*.34, z+r*.74), (r*.15, r*.15, r*.16), 'fff9db')


def cow(ball):
    ball((0, -17, -4), (25, 21, 26), SNOW)
    for k in (-1, 1):
        for d in (-1, 1):
            ball((13*k, -30, d*14-4), (8, 12, 8), SNOW)
            ball((13*k, -39, d*14-4), (8, 5, 9), SPOT)
        ball((k*21, -17, -9), (5, 10, 11), SPOT, k*12)
        ball((k*12, -14, -25), (7, 7, 5), SPOT)
    for j in range(16):
        t = j/15
        ball((10*sin(3*t), -12-18*t, -27-8*t), (2, 2, 2), SNOW)
    ball((1, -32, -35), (4, 6, 4), SPOT, -10)
    ball((0, -10, 1), (23, 6, 24), 'e54334')
    ball((0, -18, 26), (6, 7, 5), GOLD)
    ball((0, -22, 26), (8, 3, 6), GOLD)
    ball((0, -25, 26), (3, 3, 3), WOOD)
    ball((0, 10, 6), (30, 25, 25), SNOW)
    # Piebald coat with one eye patch and a forelock.
    ball((-12, 14, 24), (12, 13, 6), SPOT, 16)
    ball((13, 23, -8), (12, 10, 10), SPOT)
    for k in (-1, 1):
        ball((32*k, 19, 3), (12, 7, 7), SPOT, 13*k)
        ball((34*k, 19, 8), (8, 4, 3), PINK, 13*k)
        for j in range(14):
            r = 5-j*.29
            ball((k*(17+6*sin(j*.14)), 26+j*1.32, 1), (r, r, r), 'ffda88')
        ball((k*4, 31, 16), (5, 7, 5), SNOW, k*-42)
        ball((k*12, 12, 28), (6, 7.5, 3), SNOW)
        eye(ball, k*12, 12, 30)
        ball((k*19, 4, 24), (5, 2.8, 3), 'ffa8a5')
    ball((0, 0, 30), (18, 11, 10), 'ff9696')
    for k in (-1, 1):
        ball((k*7, 2, 39), (2.1, 3, 1.4), '98364a', -k*20)
    for j in range(17):
        t = j/16
        ball((12*t-6, -2-2.8*sin(pi*t), 39.1), (1, 1, 1.2), INK)


SHELL, CLAW = 'ed4530', 'ff673a'


def crab(ball):
    # Four walking legs per side. The two open chelae sit in front of them.
    for k in (-1, 1):
        for j in range(4):
            x, z = 22+5*j, 15-j*10
            ball((k*(x-6), -13, z), (12, 4.7, 4.7), SHELL, 18*k)
            ball((k*(x+3), -19, z), (4.4, 11, 4.3), CLAW, 29*k)
            ball((k*(x+7), -27, z), (3.4, 4, 3.4), SHELL, 32*k)
        ball((k*26, -3, 10), (6, 16, 6), SHELL, -42*k)
        ball((k*35, 10, 16), (12, 11, 11), SHELL)
        ball((k*42, 23, 16), (5.7, 14, 7), CLAW, 7*k)
        ball((k*27, 21, 17), (4.3, 10, 6), CLAW, 15*k)
        ball((k*37, 15, 25), (3, 4, 1.8), 'ff9962')
    ball((0, -5, 0), (29, 20, 23), SHELL)
    ball((0, -14, 12), (21, 10, 13), 'ffbd64')
    for k in (-1, 1):
        ball((12*k, 11, 6), (6, 13, 6), SHELL, -9*k)
        ball((13*k, 18, 8), (10, 11, 10), CLAW)
        ball((13*k, 19, 11), (9, 10, 9), WHITE)
        eye(ball, 12*k, 19, 18, 5.5)
        ball((16*k, -2, 19), (5, 3, 2), 'ff9090')
        for j in range(3):
            ball((k*(6+j*5), 6-2*j, -20+j), (2, 2, 3), 'ff9852')
    for j in range(17):
        t = j/16
        ball((14*t-7, -1-3*sin(pi*t), 23), (1.3, 1.3, 1.3), INK)


def robot(ball):
    red, steel, glass = 'ed4330', '415676', '142341'
    ball((0, -17, 0), (22, 19, 16), red)
    ball((0, -16, 13), (15, 12, 6), steel)
    ball((0, -16, 18), (9, 9, 3), GOLD)
    ball((0, -16, 21), (6, 6, 2), '51eeee')
    ball((0, -16, -14), (13, 13, 5), steel)
    for j in range(3):
        ball((0, -21+5*j, -19), (8, 1.4, 1.4), glass)
    for k in (-1, 1):
        ball((13*k, -31, 0), (7, 11, 7), steel)
        ball((13*k, -39, 3), (11, 6, 13), glass)
        ball((13*k, -36, 4), (11, 7, 13), red)
        ball((24*k, -9, 0), (9, 9, 9), GOLD)
        for j in range(4):
            ball(((26+j*2)*k, -10-j*3, 2+j), (7, 4, 7), steel, k*30)
        ball((35*k, -22, 7), (9, 10, 10), red)
        ball((29*k, -23, 13), (5, 6, 5), red)
    ball((0, 15, 0), (34, 22, 23), red)
    ball((0, 14, 12), (31, 19, 16), 'fda542')
    ball((0, 14, 14), (30, 17, 16), glass)
    for k in (-1, 1):
        ball((32*k, 14, 0), (8, 12, 12), steel)
        ball((38*k, 14, 0), (4, 8, 8), GOLD)
        eye(ball, 12*k, 15, 26.4, 4.7, '5df9ff')
        ball((19*k, 10, 26), (3, 1.4, 1.6), PINK)
    for j in range(13):
        t = j/12
        ball((12*t-6, 10-3*sin(pi*t), 29.5), (1.3, 1.3, 1.3), '76fffe')
    ball((0, 36, 0), (9, 4, 8), steel)
    ball((0, 39, 0), (6, 6, 6), 'ffbf3f')


def render():
    DOC.mkdir(parents=True, exist_ok=True)
    page = Image.new('RGB', (1100, 734), '#fff8ec')
    draw = ImageDraw.Draw(page)
    draw.text((24, 12), "Redbok’s Journey    /    Meet the neighbours", '#302e46', ImageFont.truetype('arialbd.ttf', 29))
    font = ImageFont.truetype('arialbd.ttf', 18)
    for i, label in enumerate(['Front', 'Left', 'Back', 'Right', 'Map 58']):
        draw.text((140+196*i, 65), label, '#574552', font)
    hero = Image.open('public/assets/redbok-v02.webp').crop((0, 0, 224, 224)).resize((74, 74))
    for row, (model, path) in enumerate([(cow, '#ffe4a0'), (crab, '#acf2e3'), (robot, '#c5dceb')]):
        name = model.__name__
        y = 110+row*205
        strip = Image.new('RGBA', (SIZE*4, SIZE))
        for i, yaw in enumerate([0, -62, 180, 62]):
            scene = Studio(yaw)
            # Leave a gutter for the texture sampler even at the tilted profiles.
            def part(pos, radii, color, roll=0):
                scene.bead([v*.95 for v in pos], [v*.95 for v in radii], color, roll)
            model(part)
            strip.paste(scene.finish(SIZE), (SIZE*i, 0))
        file = OUT/(name+'.webp')
        strip.save(file, quality=95, method=6)
        print(name, file.stat().st_size)
        decoded = Image.open(file).convert('RGBA')
        draw.text((22, y+76), name.upper(), '#473745', font)
        for i in range(4):
            art = decoded.crop((SIZE*i, 0, SIZE*(i+1), SIZE))
            l, t, r, b = art.getbbox()
            print(i, l, t, r, b)
            assert min(l, t, SIZE-r, SIZE-b) >= 2
            tile = art.resize((190, 190), Image.Resampling.LANCZOS)
            page.paste(tile, (114+196*i, y), tile)
            if i in (0, 1):
                v = y+9+i*86
                draw.rounded_rectangle((912, v, 1072, v+81), 13, fill=path if i == 0 else '#55506a')
                page.paste(hero, (918, v+4), hero)
                small = art.resize((58, 58), Image.Resampling.LANCZOS)
                page.paste(small, (1004, v+14), small)
    page.save(DOC/'actors.webp', quality=95, method=6)
    Path('raw/p6').mkdir(parents=True, exist_ok=True)
    Image.open(DOC/'actors.webp').save('raw/p6/actors.png')


if __name__ == '__main__':
    render()
