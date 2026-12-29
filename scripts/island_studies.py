"""Print the P5 sheets and verify the decoded props. Run from the game root."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from biome_studies import compose, frame

OUT = Path('docs/2.5d/biomes-v02')
RAW = Path('raw/p5')
PALETTES = [
    ('ocean', 'Tide pools', 'Kelp & scallops', (994, 502), '#156576', '#acf2e3'),
    ('farm', 'Harvest hill', 'Wheat & sunflowers', (841, 600), '#775128', '#ffe4a0'),
    ('robots', 'Clockwork bay', 'Brass & enamel', (615, 677), '#314e77', '#c5dceb'),
    ('colors', 'Rainbow ridge', 'Brushes & crayons', (967, 663), '#774596', '#ffe1e7'),
]


def label(sheet, x, y, text, size, color='#302e46', bold=True):
    font = ImageFont.truetype('arialbd.ttf' if bold else 'arial.ttf', size)
    ImageDraw.Draw(sheet).text((x, y), text, fill=color, font=font)


def study():
    OUT.mkdir(exist_ok=True, parents=True)
    RAW.mkdir(exist_ok=True, parents=True)
    sheet = Image.new('RGB', (1488, 1510), '#fff9ef')
    models = Image.new('RGB', (1464, 878), '#fff9ef')
    for s, caption in [(sheet, 'Adventure maps'), (models, 'Clay miniatures')]:
        label(s, 30, 20, "Redbok’s Journey    /    "+caption, 34)
    label(sheet, 32, 77, 'Original art', 19)
    label(sheet, 305, 77, 'First layout   /   terrain without mist', 19)
    label(sheet, 1040, 77, 'Arrival   /   radius 2', 19)
    label(models, 31, 78, 'Tall silhouettes', 19)
    label(models, 508, 78, 'Banks', 19)
    label(models, 904, 78, 'Low cover', 19)
    label(models, 1260, 78, 'Verge & trail', 19)
    for n, (key, title, caption, (cx, cy), ink, path) in enumerate(PALETTES):
        art, atlas, start, mist = compose(key, with_mist=True)
        art.convert('RGB').save(RAW/(key+'.png'))
        y = 116+n*338
        label(sheet, 32, y+20, '0'+str(n+1)+'    /    '+key.upper(), 16, ink)
        label(sheet, 31, y+61, title, 30)
        label(sheet, 32, y+107, caption, 19, bold=False)
        my = 118+n*185
        models.paste(path, (1252, my, 1435, my+168))
        for j in range(20):
            tile = frame(atlas, j)
            l, t, r, b = tile.getbbox()
            assert 0 < l < r < 128 and 0 < t < b < 160, (key, j, tile.getbbox())
            if j < 12:
                assert t >= 140-2*[66, 41, 27][j//4], (key, j, t)
            if j < 3:
                thumb = tile.resize((87, 109), Image.Resampling.LANCZOS)
                sheet.paste(thumb, (24+86*j, y+159), thumb)
            if j < 12:
                x = [20, 489, 870][j//4]+[114, 94, 89][j//4]*(j % 4)
                models.paste(tile, (x, my), tile)
            else:
                tile = tile.resize((64, 80), Image.Resampling.LANCZOS)
                x = 1243+44*(j % 4)
                models.paste(tile, (x, my-10 if j < 16 else my+78), tile)
        sheet.paste(art.crop((cx-357, cy-159, cx+357, cy+159)), (305, y))
        x, v = start['col']*48+24, start['row']*48+24
        art.alpha_composite(mist)
        sheet.paste(art.crop((x-208, v-159, x+208, v+159)), (1040, y))
        print(key, '20 frames and walkable centres verified')
    label(sheet, 32, 1469, 'Offline compositions with approximate actors, shadows and filtering. HUD, weather, doors, chests and challenge markers omitted.', 17, bold=False)
    sheet.save(OUT/'contact.webp', quality=94, method=6)
    models.save(OUT/'models.webp', quality=95, method=6)
    for name in ('contact', 'models'):
        Image.open(OUT/(name+'.webp')).save(RAW/(name+'.png'))


if __name__ == '__main__':
    study()
