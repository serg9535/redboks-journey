"""Original pixel-art pet alternatives for optional review only."""
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/"docs/art/pet-review-v01";OUT.mkdir(parents=True,exist_ok=True)
INK="#362a3b"
def start():
 im=Image.new("RGBA",(48,48));return im,ImageDraw.Draw(im)
def oval(d,b,fill,w=2):d.ellipse(b,fill=fill,outline=INK,width=w)
def poly(d,pts,fill):d.polygon(pts,fill=fill,outline=INK,width=2)
def face(d,x=24,y=18):
 for dx in (-6,6):
  oval(d,(x+dx-2,y-3,x+dx+2,y+2),INK,1)
  d.rectangle((x+dx-1,y-2,x+dx,y-1),fill="#fff2d6")
 d.ellipse((x-3,y+3,x+3,y+6),fill=INK);d.arc((x-4,y+4,x+4,y+9),0,180,fill=INK,width=1)
def save(im,key):
 p=OUT/(key+".png");im.resize((192,192),Image.Resampling.NEAREST).save(p,optimize=True)
# Puppy: floppy ears, upright tail, red collar, strong silhouette at map size.
im,d=start();oval(d,(28,27,42,38),"#a97649");oval(d,(9,24,39,41),"#bd895a")
oval(d,(12,33,23,45),"#ad784d");oval(d,(26,33,37,45),"#ad784d")
oval(d,(3,6,16,27),"#795136");oval(d,(32,6,45,27),"#795136")
oval(d,(10,4,38,32),"#c7925c");d.ellipse((16,18,32,31),fill="#f7d7a5")
face(d,24,16);d.rounded_rectangle((13,29,35,34),2,fill="#db7166",outline=INK,width=1)
oval(d,(22,32,26,36),"#ffd46c",1);save(im,"pet_puppy")
# Kitten: large ears, curved tail, cream chest, striped forehead.
im,d=start();oval(d,(27,28,44,40),"#d28548");oval(d,(10,24,38,41),"#eea457")
oval(d,(13,35,23,45),"#e79b54");oval(d,(26,35,36,45),"#e79b54")
poly(d,[(8,20),(9,2),(22,12)],"#eea457");poly(d,[(26,12),(39,2),(40,20)],"#eea457")
poly(d,[(12,7),(13,15),(18,13)],"#f5b5a3");poly(d,[(35,7),(30,13),(36,15)],"#f5b5a3")
oval(d,(8,9,40,33),"#f3ac5d");d.ellipse((17,22,31,32),fill="#ffe4ae")
for x in [20,24,28]:d.line((x,10,x,13),fill="#bb7541",width=1)
face(d,24,19);d.line((9,25,15,24),fill=INK,width=1);d.line((33,24,39,25),fill=INK,width=1);save(im,"pet_kitten")
# Chick: round small wings, shell-like belly, bright orange feet.
im,d=start();oval(d,(5,25,19,37),"#df9f41");oval(d,(29,25,43,37),"#df9f41")
oval(d,(11,16,37,42),"#f7cf64");d.ellipse((15,24,33,40),fill="#ffe49a")
oval(d,(9,4,39,30),"#ffe18a");poly(d,[(19,6),(23,1),(24,7),(29,3),(29,9)],"#ffe18a")
for dx in (-6,6):
 oval(d,(24+dx-2,16,24+dx+2,20),INK,1);d.rectangle((24+dx-1,16,24+dx,17),fill="#fff5ce")
poly(d,[(20,23),(24,27),(28,23)],"#ec9750");d.ellipse((12,22,17,25),fill="#f2a58b");d.ellipse((31,22,36,25),fill="#f2a58b")
for x in (19,29):poly(d,[(x-4,41),(x+1,41),(x+5,45),(x-5,45)],"#df9647")
save(im,"pet_chick")
# Comparison sheet, original sprites retained.
sheet=Image.new("RGB",(900,435),"#eee8dd");d=ImageDraw.Draw(sheet)
try: large=ImageFont.truetype("arialbd.ttf",26);small=ImageFont.truetype("arial.ttf",18)
except OSError: large=small=ImageFont.load_default()
d.text((24,18),"PET REVIEW / original pixel alternatives",font=large,fill="#302945")
d.text((24,57),"Top: existing icons • Bottom: full-body draft, not installed in game",font=small,fill="#60566b")
for i,key in enumerate(("pet_puppy","pet_kitten","pet_chick")):
 x=52+i*295
 for y,path,size in [(98,ROOT/"public/assets/sprites"/(key+".png"),124),(260,OUT/(key+".png"),124)]:
  d.rounded_rectangle((x,y,x+242,y+137),12,fill="#dcd8cc")
  with Image.open(path) as src:
   im=src.convert("RGBA");im.thumbnail((size,size),Image.Resampling.NEAREST)
   sheet.paste(im,(x+(242-im.width)//2,y+(137-im.height)//2),im)
 d.text((x+86,405),key.replace("pet_","").title(),font=small,fill="#302945")
sheet.save(OUT/"comparison.png",optimize=True)
