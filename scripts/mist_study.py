"""Offline rendering study. From the game root: python -B scripts/mist_study.py"""
import base64
import json
import subprocess
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ASSETS = Path('public/assets')
OUT = Path('docs/2.5d/mist-v01')
EXPORT = """
import { getLocation } from './src/data/locations.js';
import { secretPassage } from './src/data/secrets.js';
import { biomePlan, paintBiome, density } from './src/world/biomePlan.js';
import { woodlandPlan, paintGround, groundScale } from './src/world/woodlandPlan.js';
import { FogOfWar } from './src/world/FogOfWar.js';
import { createMistField, TEXELS } from './src/world/atmosphericMist.js';
const [key,x,y,r] = process.argv.slice(1);
const {map,words} = getLocation(key,0);
const {layout,door} = secretPassage(map.layout);
const forest = key==='forest', scale = forest ? 1/groundScale : density;
const plan = forest ? woodlandPlan(layout,0,[door]) : biomePlan(key,layout,0,[door]);
const w = plan.width*scale, h = plan.height*scale;
const soil = new Uint8ClampedArray(w*h*4);
(forest ? paintGround : paintBiome)(plan,soil);
const g = {setDepth(){return g},clear(){return g},fillStyle(){return g},fillRect(){}};
const fog = new FogOfWar({add:{graphics:()=>g},events:{once(){}}},{add(){}},layout,[],+r);
fog.reveal(+x,+y,true);
const fw = layout[0].length*TEXELS, fh = layout.length*TEXELS;
const mask = new Uint8ClampedArray(fw*fh*4);
createMistField(key,0,fog,mask)();
const encode = data=>Buffer.from(data).toString('base64');
const props = forest ? [...plan.flecks,...plan.props.sort((a,b)=>a.depth-b.depth)] : plan.props;
console.log(JSON.stringify({w,h,fw,fh,scale,props,ground:encode(soil),mist:encode(mask),
  actors:map.monsterTiles.map((t,i)=>[t.col,t.row,words[i].sprite])}));
"""


def render(key, col, row, radius, before=False):
    data = json.loads(subprocess.check_output(
        ['node', '--input-type=module', '-e', EXPORT, key, str(col), str(row), str(radius)]))
    forest = key == 'forest'
    ground = Image.frombytes('RGBA', (data['w'], data['h']), base64.b64decode(data['ground']))
    scale = data['scale']
    size = tuple(round(n / scale) for n in ground.size)
    if forest:
        ground = ground.resize(size, Image.Resampling.BILINEAR)
        scale = 1
    atlas = Image.open(ASSETS / 'map-2.5d' / ('woodland.webp' if forest else key+'.webp'))
    w, h, count = (192, 240, 8) if forest else (128, 160, 4)
    for prop in data['props']:
        i = prop['frame']
        x, y = i % count*w, i//count*h
        s = prop['scale']*scale
        frame = atlas.crop((x, y, x+w, y+h)).resize((round(w*s/2), round(h*s/2)), Image.Resampling.LANCZOS)
        foot = 104 if forest else 40 if i >= 16 else 70
        ground.alpha_composite(frame, (round(prop['x']*scale-w*s/4), round(prop['y']*scale-foot*s)))
    art = ground.resize(size, Image.Resampling.LANCZOS)

    def actor(c, r, image, length, offset=0):
        x, y = c*48+24, r*48+24
        shadow = Image.new('RGBA', (38, 13))
        ImageDraw.Draw(shadow).ellipse((0, 0, 37, 12), fill=(20, 10, 40, 75))
        art.alpha_composite(shadow, (x-19, y+14))
        sprite = image.convert('RGBA').resize((length, length), Image.Resampling.LANCZOS)
        art.alpha_composite(sprite, (x-length//2, round(y+offset-length/2)))

    for c, r, sprite in data['actors']:
        if sprite == 'forest_04':
            image = Image.open(ASSETS/'characters-2.5d/leaf.webp').crop((960, 0, 1280, 320))
        else:
            image = Image.open(ASSETS/'sprites'/(sprite+'.png'))
        actor(c, r, image, 58)
    motion = json.loads(Path('src/data/redbokMotion.json').read_text(encoding='utf8'))
    length = round(62*motion['field']/motion['baseField'])
    hero = Image.open(ASSETS/'redbok-v02.webp').crop((0, 0, motion['size'], motion['size']))
    actor(col, row, hero, length, 22-(motion['floor']-.5)*length)
    if before:
        mask = Image.new('RGBA', (size[0]//24, size[1]//24), (36, 56, 69, 230))
        ImageDraw.Draw(mask).rectangle(((col-radius)*2, (row-radius)*2,
                                        (col+radius)*2+1, (row+radius)*2+1), fill=(36, 56, 69, 0))
    else:
        mask = Image.frombytes('RGBA', (data['fw'], data['fh']), base64.b64decode(data['mist']))
    art.alpha_composite(mask.resize(size, Image.Resampling.BILINEAR))
    x, y = col*48+24, row*48+24
    return art.crop((x-258, y-186, x+258, y+186)).resize((688, 496), Image.Resampling.LANCZOS)


def study():
    OUT.mkdir(parents=True, exist_ok=True)
    sheet = Image.new('RGB', (1464, 1832), '#f8f3e8')
    draw = ImageDraw.Draw(sheet)

    def label(x, y, caption, size=22, bold=True):
        font = ImageFont.truetype('arialbd.ttf' if bold else 'arial.ttf', size)
        draw.text((x, y), caption, fill='#243e46', font=font)

    label(32, 24, "Redbok’s Journey    /    Light in the mist", 36)
    label(33, 75, 'Offline compositions from the map renderer and game art. These are not gameplay screenshots.', 21, False)
    for i, (title, key, c, r, radius) in enumerate([
        ('Forest    /    Before', 'forest', 11, 5, 2),
        ('Forest    /    Morning mist', 'forest', 11, 5, 2),
        ('Desert    /    Sand haze', 'desert', 14, 8, 2),
        ('Winter    /    Snow clouds', 'winter', 15, 5, 2),
        ('Cave    /    Without a torch', 'cave', 16, 5, 1),
        ('Cave    /    With a torch', 'cave', 16, 5, 3),
    ]):
        x, y = 32 + 712*(i % 2), 126 + 553*(i//2)
        label(x, y, title)
        sheet.paste(render(key, c, r, radius, i == 0), (x, y+36))
    label(32, 1786, 'Staged encounters on the first layouts. Approximate poses, shadows and filtering. HUD and weather omitted.', 18, False)
    sheet.save(OUT/'study.png')


if __name__ == '__main__':
    study()
