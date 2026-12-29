"""Generate Android launcher and splash art from the project's original Redbok render."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
ROOT=Path(__file__).resolve().parents[1]
P=ROOT/"android/app/src/main/res"
hero=Image.open(ROOT/"docs/2.5d/hero-v01/front.png").convert("RGBA")
hero=hero.crop(hero.getchannel("A").getbbox())
NAVY="#1b1530"
def paste_scaled(im,radius):
    w,h=im.size
    art=hero.copy();art.thumbnail((int(min(w,h)*radius),int(min(w,h)*radius)),Image.Resampling.LANCZOS)
    im.alpha_composite(art,((w-art.width)//2,(h-art.height)//2))
for folder in P.glob("mipmap-*"):
    for file in folder.glob("ic_launcher*.png"):
        w,h=Image.open(file).size
        is_foreground="foreground" in file.stem
        im=Image.new("RGBA",(w,h),(0,0,0,0) if is_foreground else NAVY)
        paste_scaled(im,.60 if is_foreground else .82)
        if file.stem.endswith("_round"):
            mask=Image.new("L",(w,h));ImageDraw.Draw(mask).ellipse((0,0,w-1,h-1),fill=255);im.putalpha(mask)
        im.save(file,optimize=True)
for path in P.glob("drawable*/splash.png"):
    w,h=Image.open(path).size
    im=Image.new("RGBA",(w,h),NAVY);paste_scaled(im,.36)
    im.save(path,optimize=True)
print("Created original native Android launcher and splash visuals.")
