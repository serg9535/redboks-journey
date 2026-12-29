"""Validate renders. Build review sheets from the untouched PNGs using Pillow."""
import argparse
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

GAME = Path(__file__).resolve().parents[2]
NAMES = {
    "elder": ("Elder Moss", "Старейшина Мосс", "#598437"),
    "merchant": ("Merchant Bubble", "Торговец Пузырь", "#245aa8"),
    "rabbit": ("Clover", "Кролик Клевер", "#6556a3"),
    "bee": ("Zhuzha", "Пчёлка Жужа", "#985424"),
    "butterfly": ("Iskra", "Бабочка Искра", "#8d4084"),
    "melon": ("Gardener Melon", "Огородник Дыня", "#a53731"),
    "forest": ("Forest King", "Лесной Король", "#7d4a2d"),
}
VIEWS = ("front", "left", "back", "right")
LIGHT, DARK, PAPER, INK = "#f4eddc", "#223342", "#fffbf2", "#203441"


def pictures(folder, key):
    scene = folder / (key.title()+"-v01.blend")
    assert scene.stat().st_size > 10000 and not list(folder.glob("*.blend1"))
    sprite = "boss_forest" if key == "forest" else "npc_"+key
    src = GAME / "public/assets/sprites" / (sprite+".png")
    data = "bosses" if key == "forest" else "npcs"
    record = (GAME/"src/data"/(data+".js")).read_text(encoding="utf-8").split("'"+sprite+"'",1)[1]
    assert NAMES[key][1] in record[:120]
    imgs = [Image.open(src).convert("RGBA")]
    heights, areas = [], []
    for view in VIEWS:
        p = folder/(view+".png")
        with Image.open(p) as im:
            assert im.format == "PNG" and im.size == (512,512) and im.mode == "RGBA", p
            a = im.getchannel("A")
            x, y, r, b = a.getbbox()
            assert min(x, y, 512-r, 512-b) >= 10, (p, a.getbbox())
            assert 352 < b-y < 486 and a.getextrema() == (0,255), p
            mask = a.point(lambda v: 255 if v >= 128 else 0)
            areas.append(mask.histogram()[255])
            heights.append(b-y)
            imgs.append(im.copy())
            print(key, view, a.getbbox(), areas[-1], "pixels at 50%")
    assert len({im.tobytes() for im in imgs[1:]}) == 4
    assert max(heights)-min(heights) <= 35, heights
    for i in range(2):
        assert .85 < areas[i]/areas[i+2] < 1.15, areas
    print(scene.name, scene.stat().st_size, "bytes")
    return imgs


def label(sheet, x, y, text, size, tint=INK, font="segoeuib", anchor="lm"):
    try:
        face = ImageFont.truetype(font+".ttf", size)
    except OSError:
        face = ImageFont.truetype("DejaVuSans.ttf", size)
    ImageDraw.Draw(sheet).text((x,y), text, fill=tint, font=face, anchor=anchor)


def stamp(sheet, img, x, y, size, pixel=False, silhouette=None):
    f = Image.Resampling.NEAREST if pixel else Image.Resampling.LANCZOS
    im = img.resize(tuple(round(i*size/max(img.size)) for i in img.size), f)
    if silhouette:
        mask = im.getchannel("A")
        im = Image.new("RGBA", im.size, silhouette)
        im.putalpha(mask)
    sheet.paste(im, (x-im.width//2, y-im.height//2), im)


def compare(key, imgs):
    title, ru, accent = NAMES[key]
    sheet = Image.new("RGB",(1160,556),PAPER)
    pen = ImageDraw.Draw(sheet)
    label(sheet,30,31,"REDBOK    /    CHARACTER STUDIES     •     01",14,accent)
    label(sheet,29,77,title,36,INK,"georgiab")
    label(sheet,1128,74,ru,24,accent,"segoeuib","rm")
    pen.line((30,111,1130,111), "#ded7ca",2)
    for i,(img,caption) in enumerate(zip(imgs, ("Sprite",*VIEWS))):
        x = 132+224*i
        stamp(sheet,img,x,230,182 if i==0 else 222,i==0)
        label(sheet,x,358,caption.upper(),15,accent if not i else INK,anchor="mm")
    size = 78 if key=="forest" else 58
    label(sheet,30,401,f"MAP SIZE    /    {size} PX",15,accent)
    label(sheet,1130,401,"Original    •    Four views    •    Outline",16,INK,"segoeui","rm")
    for j,(bg,fg) in enumerate(((LIGHT,DARK),(DARK,LIGHT))):
        x = 28+j*562
        pen.rounded_rectangle((x,426,x+542,530),18,bg)
        for i,img in enumerate([*imgs,imgs[1]]):
            stamp(sheet,img,x+56+86*i,478,size,i==0,fg if i==5 else None)
    return sheet


def expressions(folder, key):
    pose_dir = folder / "poses"
    if not pose_dir.exists():
        return []
    assert (pose_dir/(key.title()+"-poses-v01.blend")).stat().st_size > 10000
    images = []
    for label in ("idle","listening","happy"):
        with Image.open(pose_dir/(label+".png")) as im:
            assert im.mode == "RGBA" and im.size == (512,512) and im.format == "PNG"
            alpha = im.getchannel("A")
            x,y,r,b = alpha.getbbox()
            assert min(x,y,512-r,512-b) >= 10 and alpha.getextrema() == (0,255)
            assert 352 < b-y < 486
            print(key,label,alpha.getbbox())
            images.append(im.copy())
    assert len({im.tobytes() for im in images}) == 3
    return images


def contact(rows, poses):
    width = 1680 if any(poses.values()) else 1200
    sheet = Image.new("RGB",(width,152+len(rows)*177),PAPER)
    pen = ImageDraw.Draw(sheet)
    label(sheet,32,29,"REDBOK     /     CHARACTER STUDIES     •     01",15,"#5b7467")
    label(sheet,30,79,"Forest friends",41,INK,"georgiab")
    for x,title in zip((305,470,635,800,965,1120),("SPRITE","FRONT","LEFT","BACK","RIGHT","MAP")):
        label(sheet,x,125,title,14,anchor="mm")
    if width > 1200:
        for i,title in enumerate(("IDLE","LISTENING","HAPPY")):
            label(sheet,1250+i*160,125,title,14,anchor="mm")
    label(sheet,width-30,55,"MAP    /    58 PX NPC     •     78 PX BOSS",15,"#5b7467",anchor="rm")
    for row,(key,imgs) in enumerate(rows):
        title,ru,accent = NAMES[key]
        y = 233+row*177
        pen.line((30,y-86,width-30,y-86),"#e6decb",2)
        label(sheet,30,y-34,f"{row+1:02}",15,accent)
        label(sheet,30,y,title,21,INK,"georgiab")
        label(sheet,30,y+32,ru,17,accent)
        for i,img in enumerate(imgs):
            stamp(sheet,img,305+i*165,y,134 if i==0 else 165,i==0)
        for j,bg in enumerate((LIGHT,DARK)):
            top = y-81+j*82
            pen.rounded_rectangle((1070,top,1170,top+80),11,bg)
            stamp(sheet,imgs[1],1120,top+40,78 if key=="forest" else 58)
        for i,img in enumerate(poses[key]):
            stamp(sheet,img,1250+160*i,y,154)
        if width > 1200 and key == "forest":
            label(sheet,1210,y-15,"Forest boss concept",22,accent,"georgiab")
            label(sheet,1210,y+19,"Four directions only",17,INK,"segoeui")
    return sheet


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("folder", type=Path)
    p.add_argument("key", nargs="?", choices=NAMES)
    args = p.parse_args()
    base = args.folder
    if args.key:
        compare(args.key, pictures(base, args.key)).save(base/"comparison.png")
    else:
        rows = [(k,pictures(base/k,k)) for k in NAMES if (base/k).is_dir()]
        assert rows, "No review folders"
        for k,imgs in rows:
            assert Image.open(base/k/"comparison.png").convert("RGB").tobytes() == compare(k,imgs).tobytes(), k
        poses = {k:expressions(base/k,k) for k,_ in rows}
        contact(rows,poses).save(base/"contact.png")
