"""Verify Teacher Leaf RGBA renders and assemble a local comparison contact sheet."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json
import sys

GAME=Path(__file__).resolve().parents[1]
FOLDER=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else GAME/"docs/2.5d/teacher-v01"
names=("front","left","back","right")
images={}
measure={}
for name in names:
    p=FOLDER/(name+".png")
    with Image.open(p) as im:
        assert im.mode=="RGBA" and im.size==(512,512), (name,im.mode,im.size)
        a=im.getchannel("A")
        bbox=a.getbbox();mask=a.point(lambda n:255 if n>128 else 0)
        assert bbox and min(bbox[0],bbox[1],512-bbox[2],512-bbox[3])>=10,(name,bbox)
        for x,y in ((0,0),(511,0),(0,511),(511,511)):
            assert a.getpixel((x,y))==0,(name,x,y)
        ratio=(bbox[3]-bbox[1])/512
        assert .74<ratio<.92,(name,ratio)
        measure[name]={"bbox":bbox,"opaque":sum(mask.histogram()[1:]),"bytes":p.stat().st_size}
        assert p.stat().st_size<700_000
        images[name]=im.copy()
assert max(v["bbox"][3]-v["bbox"][1] for v in measure.values())-min(v["bbox"][3]-v["bbox"][1] for v in measure.values())<25
assert abs(measure["front"]["opaque"]-measure["back"]["opaque"])/measure["front"]["opaque"]<.14
assert abs(measure["left"]["opaque"]-measure["right"]["opaque"])/measure["left"]["opaque"]<.10
model=FOLDER/"Teacher-Leaf-v01.blend"
assert model.stat().st_size<5_000_000 and model.stat().st_size>10_000
sheet=Image.new("RGB",(1200,680),"#f3efe3")
draw=ImageDraw.Draw(sheet)
try:
    bold=ImageFont.truetype("arialbd.ttf",29)
    small=ImageFont.truetype("arial.ttf",19)
except OSError:
    bold=small=ImageFont.load_default()
draw.text((32,20),"TEACHER LEAF / 2.5D NPC REVIEW",font=bold,fill="#283747")
draw.text((32,60),"Four directions • editable Blender source • no live sprite replacement",font=small,fill="#4b5964")
def tile(x,y,im,title,size):
    draw.rounded_rectangle((x,y,x+size+20,y+size+39),radius=15,fill="#e8e4d7",outline="#d7d1c5")
    im=im.convert("RGBA");im.thumbnail((size,size),Image.Resampling.LANCZOS)
    sheet.paste(im,(x+10+(size-im.width)//2,y+5+(size-im.height)//2),im)
    draw.text((x+10,y+size+9),title,font=small,fill="#394650")
for i,name in enumerate(names):
    tile(24+i*292,99,images[name],name.title(),260)
with Image.open(GAME/"public/assets/sprites/npc_teacher.png") as original:
    tile(24,414,original,"Existing game sprite",198)
with Image.open(GAME/"docs/2.5d/hero-v01/front.png") as hero:
    tile(278,414,hero,"Current 2.5D hero style",198)
draw.text((540,454),"Design continuity",font=bold,fill="#283747")
draw.multiline_text((540,496),"Slate body • lime sprout • dark round spectacles\nWarm cheeks, large eyes and soft clay finish.\nReview concept only — existing gameplay is unchanged.",font=small,fill="#4b5964",spacing=8)
sheet.save(FOLDER/"comparison.png",optimize=True)
print(json.dumps({"renders":measure,"blend_bytes":model.stat().st_size,"sheet_bytes":(FOLDER/"comparison.png").stat().st_size},indent=2))
