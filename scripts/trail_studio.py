"""Clay studio for the 20-frame adventure sheets. Coordinates are in game pixels."""
from math import atan2, cos, degrees, hypot, pi, sin
from pathlib import Path
from PIL import Image, ImageDraw
from biome_models import pack
from biome_studies import compose, frame
from island_models import block
from island_studies import label

MILK, GOLD, RED, BLUE = 'fff4d6', 'ffbb37', 'e44946', '3b83c6'
INK, WOOD, TEAL, LEAF = '293451', 'a45832', '24b3ab', '83bc39'
PINK, VIOLET, SKY, PEACH = 'ff7296', '8955b9', '9ae7ff', 'ffb577'


class Mini:
    def __init__(self, clay, scale):
        self.clay, self.s = clay, scale

    def oval(self, x, y, z, w, h, color, angle=0, taper=0, depth=None):
        s = self.s
        self.clay.oval(x*s, y*s, z*s, w*s, h*s, color, angle,
                       thickness=None if depth is None else depth*s, taper=taper)

    def disc(self, x, y, z, radius, color, depth=2):
        self.oval(x, y, z, radius, radius, color, depth=depth)

    def box(self, x, y, z, w, h, color, bevel=2, angle=0):
        s = self.s
        block(self.clay, x*s, y*s, z*s, w*s, h*s, min(w,h,bevel)*s, color, angle)

    def rod(self, x, y, u, v, z, r, color):
        self.box((x+u)/2, (y+v)/2, z, hypot(x-u,y-v)/2+r, r, color, r,
                 degrees(atan2(v-y,u-x)))

    def arc(self, x, y, z, w, h, r, color, start=0, end=360):
        prev = None
        for i in range(25):
            a = (start+(end-start)*i/24)*pi/180
            pt = x+w*cos(a), y+h*sin(a)
            if prev:
                self.rod(*prev, *pt, z, r, color)
            prev = pt

    def heart(self, x, y, z, size, color):
        for side in (-1, 1):
            self.oval(x+side*size*.34, y, z, size*.64, size, color, -side*35, -.28)

    def flower(self, x, y, z, r, color):
        for j in range(5):
            a = pi*(.5+j*.4)
            self.disc(x+.57*r*cos(a), y+.57*r*sin(a), z, .46*r, color, r*.28)
        self.disc(x, y, z+r*.26, r*.35, GOLD, r*.22)


def trail(pattern, ink, i):
    # Small, pale impressions in the trail. Keep the centre free of token-like objects.
    tile = Image.new('RGBA', (128,160))
    d = ImageDraw.Draw(tile)
    tint = tuple(bytes.fromhex(ink))+(50,)
    for j in range(2+i%2):
        x, y = 44+((i*17+j*31)%43), 49+30*j+i*4
        for light in (True, False):
            p = (255,255,239,130) if light else tint
            v = y+(3 if light else 0)
            if pattern == 'tracks':
                for t in (-10,10):
                    d.line((x+t-4,v-10,x+t+4,v+10),p,4)
            elif pattern == 'stitches':
                for t in (-20,0,20):
                    d.line((x+t-6,v-3,x+t+6,v+3),p,4)
            elif pattern == 'checks':
                for t in (-1,1):
                    d.polygon([(x+t*11+u,v+w) for u,w in [(0,-9),(11,0),(0,9),(-11,0)]],p)
            elif pattern == 'rings':
                d.ellipse((x-18,v-8,x+18,v+8),outline=p,width=3)
            elif pattern == 'steps':
                d.ellipse((x-6,v-9,x+6,v+4),p)
                d.ellipse((x-5,v+6,x+5,v+12),p)
            elif pattern == 'grain':
                d.arc((x-33,v-7,x+33,v+11),180,352,p,3)
                d.ellipse((x-8,v-1,x+8,v+4),outline=p,width=2)
            else:
                for t in (-1,0,1):
                    d.ellipse((x+12*t-3,v-4*t*t,x+12*t+3,v+4-4*t*t),p)
    return tile


def build(models, phase):
    """Render, decode and check, then show the real layout and arrival fog beside each kit."""
    out = Path('docs/2.5d') / phase
    out.mkdir(exist_ok=True, parents=True)
    Path('raw').mkdir(exist_ok=True)
    sheet = Image.new('RGB', (1570, 100+305*len(models)), '#fff8ec')
    for x, title in [(32,'Clay miniatures'), (565,'Trail study   /   first layout'), (1145,'Arrival   /   mist')]:
        label(sheet, x, 27, title, 23)
    for n, (draw, title, pattern, ink) in enumerate(models):
        key = draw.__name__

        def miniature(clay, i):
            # Eight different designs. Reprise four as low cover and four as verge fragments.
            motif = i if i < 8 else i-8
            scale = [1, 1, .39, .17][i//4]
            draw(Mini(clay, scale), motif)

        pack(key, miniature, lambda _, i: trail(pattern, ink, i))
        art, atlas, start, mist = compose(key, with_mist=True)
        y = 80+n*305
        label(sheet, 32, y+5, key.upper()+'    /    '+title, 19, '#'+ink)
        for i in range(20):
            tile = frame(atlas,i)
            l,t,r,b = tile.getbbox()
            assert 0 < l < r < 128 and 0 < t < b < 160, (key,i,tile.getbbox())
            if i < 12:
                assert t >= 140-2*[66,41,27][i//4], (key,i,t)
            if i < 8:
                sheet.paste(tile, (24+128*(i%4), y+(24 if i<4 else 127)), tile)
        x, v = 48*start['col']+24, 48*start['row']+24
        cx = min(1255,max(280,x+(-175 if x>768 else 175)))
        cy = min(819,max(140,v+(65 if v<480 else -65)))
        sheet.paste(art.crop((cx-278,cy-140,cx+278,cy+140)), (565,y))
        art.alpha_composite(mist)
        x, v = max(200,min(x,art.width-200)), max(140,min(v,art.height-140))
        sheet.paste(art.crop((x-200,v-140,x+200,v+140)), (1145,y))
    sheet.save(out/'contact.webp', quality=94, method=6)
    Image.open(out/'contact.webp').save('raw/'+phase+'.png')
