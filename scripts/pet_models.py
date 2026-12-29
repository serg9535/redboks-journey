"""Original companion maquettes. Run from game/ with Python, numpy and Pillow."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageColor, ImageDraw, ImageFont, ImageFilter

OUT = Path('docs/art/pet-review-v02')
SIZE = 160
N = SIZE * 3
WHITE, INK, PINK = 'fff4d8', '301d32', 'ff8581'


class Studio:
    # Orthographic camera, y up, z toward the viewer. Small parts are ellipsoids
    # cut analytically by parallel rays, so markings stay attached as we turn.
    def __init__(self, angle):
        a, b = np.radians([angle, 11])
        c, s, u, v = np.cos(a), np.sin(a), np.cos(b), np.sin(b)
        self.view = np.array([[c, 0, s], [-v*s, u, v*c], [-u*s, -v, u*c]])
        self.z = np.full((N, N), -100.)
        self.rgba = np.zeros((N, N, 4), dtype=np.uint8)

    def bead(self, pos, radii, hexcolor, roll=0):
        c, s = np.cos(np.radians(roll)), np.sin(np.radians(roll))
        basis = self.view @ [[c, -s, 0], [s, c, 0], [0, 0, 1]]
        x, y, z = self.view @ pos
        extent = max(radii)
        def span(p):
            return slice(max(0, int((50+p-extent)*N/100)), min(N, int((50+p+extent)*N/100)+1))
        box = span(-y), span(x)
        row, col = np.mgrid[box]
        dx, dy = (col+.5)*100/N-50-x, 50-(row+.5)*100/N-y
        q = (basis / np.square(radii)) @ basis.T
        b = dx*q[0, 2]+dy*q[1, 2]
        d = b*b-q[2, 2]*(q[0, 0]*dx*dx+2*q[0, 1]*dx*dy+q[1, 1]*dy*dy-1)
        dz = (np.sqrt(np.maximum(0, d))-b)/q[2, 2]
        keep = (d >= 0) & (dz+z > self.z[box])
        self.z[box][keep] = dz[keep]+z
        normal = q @ np.array([dx[keep], dy[keep], dz[keep]])
        nx, ny, nz = normal/np.linalg.norm(normal, axis=0)
        light = (-.46*nx+.68*ny+.57*nz).clip(-1, 1)
        rim = (1-nz)**3 * np.maximum(0, ny+nx)
        rgb = np.array(ImageColor.getrgb('#'+hexcolor))
        diffuse = .78+.27*light
        color = rgb*diffuse[:, None] + (rim*48+14*light.clip(0)**7)[:, None]
        self.rgba[box][keep] = np.column_stack((color.clip(0, 255), np.full(len(nx), 255)))

    def finish(self, size=SIZE):
        # Screen-space contact shading around the feet, chin, ears and muzzle.
        occlusion = np.zeros_like(self.z)
        for radius in (4, 12, 26):
            for i, j in ((1, 0), (0, 1), (-1, 0), (0, -1), (1, 1), (-1, -1), (1, -1), (-1, 1)):
                delta = np.roll(self.z, (i*radius, j*radius), (0, 1))-self.z
                occlusion += (delta/(radius*.52)).clip(0, 1)*np.exp(-abs(delta)/20)
        self.rgba[:, :, :3] = self.rgba[:, :, :3]*(1-occlusion[:, :, None]*.041)
        image = Image.fromarray(self.rgba)
        contour = Image.new('RGBA', image.size, '#633843')
        contour.putalpha(image.getchannel('A').filter(ImageFilter.MaxFilter(9)))
        contour.alpha_composite(image)
        return contour.resize((size, size), Image.Resampling.LANCZOS)


def model(kind, angle):
    studio = Studio(angle)
    ball = studio.bead
    dog, cat, chick = kind == 'puppy', kind == 'kitten', kind == 'chick'
    fur = dict(puppy='e9a365', kitten='ff9d47', chick='ffe45c')[kind]
    dark = '914b36' if dog else 'b54e24'
    for k in (-1, 1):
        ball((k*11, -37, 5), (8, 5 if chick else 7, 11), 'ff942b' if chick else WHITE)
        if chick:
            ball((21*k, -19, 0), (8, 13, 10), 'ffb92c', k*27)
        else:
            ball((13*k, -25, 4), (7, 12, 10), fur, k*12)
    if not chick:
        for i in range(24):
            t = i/23
            ball((30*np.sin(1.7*t), -29+23*t*t, -13-10*t), (5, 5, 5),
                 WHITE if i > 18 else dark if cat and i//5 % 2 else fur)
    ball((0, -21, -2), (23, 19, 21), fur)
    ball((0, -23, 10), (14, 14, 10), 'fff1a3' if chick else WHITE)
    if dog:
        ball((0, -15, 0), (23, 7, 23), 'f44345')
        ball((0, -19, 22), (5, 5, 2), 'ffbd29')
    ball((0, 10, 4), (30, 26, 24), fur)
    if chick:
        for k in (-1, 1):
            ball((k*4, 35, 3), (4, 9-k*2, 5), 'ffb128', k*-37)
        ball((0, 3, 29), (8, 4, 7), 'ff9021')
        ball((0, 0, 28), (5, 4, 5), 'ef6518')
    else:
        for k in (-1, 1):
            if dog:
                ball((k*28, 12, 5), (12, 23, 14), dark, k*14)
                ball((k*13, 20, 24), (5, 2.3, 3), WHITE, -k*12)
            else:
                for i in range(28):
                    r = 12-.37*i
                    ball((k*(17+.24*i), 17+i*.92, 3), (r, r, r*.8), fur)
                    if i < 21:
                        ball((k*(18+.24*i), 21+i*.84, 3+r*.38), (r*.64, r*.64, r*.52), PINK)
                for j in range(2):
                    ball((k*26, 6+6*j, 13), (4, 1.6, 6), dark, k*15)
            ball((k*5, 1, 25), (9, 7, 6), WHITE)
            for i in range(12):
                t = i/11
                ball((k*6*t, 1-2*np.sin(t*3), 30.7), (.85, .85, .85), INK)
        ball((0, 5, 31), (5, 3.6, 3), INK if dog else 'da5658')
        if cat:
            for k in (-1, 0, 1):
                ball((k*7, 27, 16), (2.3, 6-abs(k), 5), dark, -k*14)
    for k in (-1, 1):
        ball((k*12, 11, 25), (5.6, 7, 4), INK)
        ball((k*12-1.6, 13.5, 28.5), (1.95, 2, 1), 'ffffff')
        ball((k*19, 3, 22), (4.4, 2.4, 2.5), 'ff927b')
    return studio.finish()


if __name__ == '__main__':
    OUT.mkdir(exist_ok=True)
    hero = Image.open('public/assets/redbok-v02.webp').crop((0, 0, 224, 224)).resize((74, 74))
    page = Image.new('RGB', (950, 565), '#fff3d9')
    pen = ImageDraw.Draw(page)
    font = ImageFont.load_default(size=17)
    for x, label in zip((34, 196, 356, 516, 666, 810), ('Front', 'Left', 'Back', 'Right', 'Map 40 / 62', 'Shop 96')):
        pen.text((x, 16), label, '#432944', font=font)
    for row, name in enumerate(('puppy', 'kitten', 'chick')):
        top = 50+row*170
        strip = Image.new('RGBA', (SIZE*4, SIZE))
        for col, yaw in enumerate((0, -73, 180, 73)):
            img = model(name, yaw)
            strip.paste(img, (col*SIZE, 0))
            page.paste(img, (col*SIZE, top), img)
        strip.save(OUT/(name+'.png'))
        strip.save('public/assets/characters-2.5d/'+name+'.webp', lossless=True, method=6)
        face = strip.crop((0, 0, SIZE, SIZE))
        for i, bg in enumerate(('#accc77', '#435776')):
            y = top+80*i
            pen.rounded_rectangle((648, y, 782, y+76), 14, fill=bg)
            page.paste(hero, (652, y), hero)
            pet = face.resize((40, 40))
            page.paste(pet, (717, y+25), pet)
        card = face.resize((96, 96))
        page.paste(card, (808, top+30), card)
    page.save(OUT/'contact.png')
