"""Print studies, not game screenshots. From root: python -B scripts/biome_studies.py"""
import base64
import json
from pathlib import Path
import subprocess
from PIL import Image, ImageDraw, ImageFont

ASSETS = Path('public/assets')
OUT = Path('docs/2.5d/biomes-v01')
# Export the production plan and RGBA field in memory. No game data gets
# rewritten. Pillow approximates canvas filtering, actors and shadows.
EXPORT = """
import { getLocation } from './src/data/locations.js';
import { secretPassage } from './src/data/secrets.js';
import { BIOME_ART, biomePlan, paintBiome, density } from './src/world/biomePlan.js';
import { FogOfWar } from './src/world/FogOfWar.js';
import { createMistField, TEXELS } from './src/world/atmosphericMist.js';
import { CHARACTER_MODELS } from './src/ui/characterArt.js';
const key = process.argv[1];
const {map, words} = getLocation(key,0);
const {layout,door} = secretPassage(map.layout);
const plan = biomePlan(key,layout,0,[door]);
const {props,width,height} = plan;
const pixels = new Uint8ClampedArray(width*height*4*density**2);
paintBiome(plan,pixels);
const g = {setDepth(){return g},clear(){return g},fillStyle(){return g},fillRect(){}};
const fog = new FogOfWar({add:{graphics:()=>g},events:{once(){}}},{add(){}},layout,[],key==='cave'?1:2);
fog.reveal(map.playerStart.col,map.playerStart.row,true);
const size = [layout[0].length*TEXELS,layout.length*TEXELS];
const mask = new Uint8ClampedArray(size[0]*size[1]*4);
createMistField(key,0,fog,mask)();
console.log(JSON.stringify({map,words,props,width,height,density,edge:BIOME_ART[key].edge,
                            walls:plan.walls,size,mist:Buffer.from(mask).toString('base64'),models:CHARACTER_MODELS,
                            rgba:Buffer.from(pixels).toString('base64')}));
"""


def frame(sheet, index):
    x, y = index % 4 * 128, index // 4 * 160
    return sheet.crop((x, y, x+128, y+160))


def compose(key, with_mist=False):
    data = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', EXPORT, key]))
    w, h, d = data['width'], data['height'], data['density']
    ground = Image.frombytes('RGBA', (round(w*d), round(h*d)), base64.b64decode(data['rgba']))
    atlas = Image.open(ASSETS / 'map-2.5d' / (key+'.webp')).convert('RGBA')
    mask = Image.new('L', ground.size)
    for prop in data['props']:
        s = prop['scale']*d
        tile = frame(atlas, prop['frame']).resize((round(64*s), round(80*s)), Image.Resampling.LANCZOS)
        floor = prop['frame'] >= 16
        at = (round(prop['x']*d-32*s), round(prop['y']*d-(40 if floor else 70)*s))
        ground.alpha_composite(tile, at)
        if not floor:
            mask.paste(255, at + (at[0]+tile.width, at[1]+tile.height), tile.getchannel('A'))
    m = data['map']
    for r, line in enumerate(data['walls']):
        for c, blocked in enumerate(line):
            if not blocked:
                x, y = round((48*c+24)*d), round((48*r+24)*d)
                assert mask.crop((x-8, y-8, x+8, y+8)).getextrema()[1] < 16, (key, c, r)
    art = ground.resize((w, h), Image.Resampling.LANCZOS)

    def actor(tile, sprite, size, offset=0):
        x, y = tile['col']*48+24, tile['row']*48+24
        scale = size / max(sprite.size)
        sprite = sprite.resize(tuple(round(a*scale) for a in sprite.size), Image.Resampling.LANCZOS)
        shadow = Image.new('RGBA', (38, 13))
        ImageDraw.Draw(shadow).ellipse((0, 0, 37, 12), fill=(20, 10, 40, 75))
        art.alpha_composite(shadow, (x-19, y+14))
        art.alpha_composite(sprite, (x-sprite.width//2, round(y+offset-sprite.height/2)))

    for tile, word in zip(m['monsterTiles'], data['words']):
        name = data['models'].get(word['sprite'])
        if with_mist and name:
            strip = Image.open(ASSETS / 'characters-2.5d' / (name+'.webp'))
            sprite = strip.crop((0, 0, strip.height, strip.height))
        else:
            sprite = Image.open(ASSETS / 'sprites' / (word['sprite']+'.png'))
        actor(tile, sprite.convert('RGBA'), 58)
    motion = json.loads(Path('src/data/redbokMotion.json').read_text(encoding='utf8'))
    size = 62*motion['field']/motion['baseField']
    hero = Image.open(ASSETS / 'redbok-v02.webp').crop((0, 0, motion['size'], motion['size']))
    actor(m['playerStart'], hero, size, 22-(motion['floor']-.5)*size)
    if with_mist:
        mist = Image.frombytes('RGBA', tuple(data['size']), base64.b64decode(data['mist']))
        return art, atlas, m['playerStart'], mist.resize(art.size, Image.Resampling.BILINEAR)
    return art, atlas, m['playerStart'], '#%06x' % data['edge']


def study():
    OUT.mkdir(exist_ok=True, parents=True)
    sheet = Image.new('RGB', (1432, 1146), '#faf3e6')
    draw = ImageDraw.Draw(sheet)

    def label(x, y, text, size, color='#342e4c', bold=True):
        font = ImageFont.truetype('arialbd.ttf' if bold else 'arial.ttf', size)
        draw.text((x, y), text, fill=color, font=font)

    label(32, 22, "Redbok’s Journey    /    Adventure map studies", 33)
    label(33, 68, 'Original 2.5D miniatures     •     First layouts     •     Offline compositions, not gameplay screenshots', 19, bold=False)
    label(302, 113, 'Terrain study    /    fog removed for review', 18)
    label(1024, 113, 'Starting sight    /    fog approximation', 18)
    for i, (key, title, caption, center, color) in enumerate([
        ('desert', 'Sunlit dunes', 'Sandstone & cactus', (762, 314), '#93462a'),
        ('cave', 'Crystal cave', 'Quartz & lantern caps', (1036, 244), '#52428c'),
        ('winter', 'Frost valley', 'Snow firs & rowan', (702, 215), '#1f6483'),
    ]):
        y = 150+i*324
        art, atlas, start, edge = compose(key)
        label(33, y+7, '0'+str(i+1)+'    /    '+key.upper(), 16, color)
        label(32, y+42, title, 26)
        label(33, y+80, caption, 18, bold=False)
        for j in range(3):
            tile = frame(atlas, j).resize((84, 105), Image.Resampling.LANCZOS)
            sheet.paste(tile, (28+j*80, y+130), tile)
        radius = 1 if key == 'cave' else 2
        label(33, y+270, 'No torch   •   radius 1' if radius == 1 else 'Sight radius 2', 17, color)
        cx, cy = center
        sheet.paste(art.crop((cx-350, cy-150, cx+350, cy+150)), (302, y))
        x, v = start['col']*48+24, start['row']*48+24
        crop = Image.new('RGB', (376, 300), edge)
        fog = Image.new('L', art.size, 230)
        b = radius*48+24
        ImageDraw.Draw(fog).rectangle((x-b, v-b, x+b-1, v+b-1), fill=0)
        art.paste('#1b1530', (0, 0, *art.size), fog)
        crop.paste(art, (188-x, 150-v))
        sheet.paste(crop, (1024, y))
    label(33, 1120, 'Approximate actors and shadows. HUD, weather, doors, chests and challenge markers omitted.', 15, bold=False)
    sheet.save(OUT / 'contact.png')


if __name__ == '__main__':
    study()
