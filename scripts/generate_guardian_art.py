"""Original pixel-art guardians for eight long-existing biomes (no external assets)."""
from PIL import Image,ImageDraw
from pathlib import Path
import math
P=Path(__file__).resolve().parents[1]/"public/assets/sprites"
INK="#362a3b"; GOLD="#ffd46c"; GOLD_D="#b66c43"; IVORY="#fff1d0"
def start():
 im=Image.new("RGBA",(64,64));return im,ImageDraw.Draw(im)
def oval(d,b,fill,outline=INK,w=2):d.ellipse(b,fill=fill,outline=outline,width=w)
def box(d,b,fill,r=4):d.rounded_rectangle(b,r,fill=fill,outline=INK,width=2)
def poly(d,pts,fill):d.polygon(pts,fill=fill,outline=INK,width=2)
def face(d,x=32,y=35):
 for dx in (-7,7):
  oval(d,(x+dx-3,y-4,x+dx+3,y+3),INK,INK,1)
  d.rectangle((x+dx-1,y-3,x+dx,y-1),fill=IVORY)
  d.ellipse((x+dx-5,y+5,x+dx+1,y+7),fill="#ed8585")
 d.arc((x-5,y+1,x+5,y+8),0,180,fill=INK,width=2)
def crown(d,x=32,y=7):
 poly(d,[(x-12,y+9),(x-16,y-1),(x-6,y+3),(x,y-4),(x+6,y+3),(x+16,y-1),(x+12,y+9)],GOLD)
 d.rectangle((x-11,y+7,x+11,y+10),fill=GOLD_D,outline=INK);oval(d,(x-3,y+1,x+3,y+6),"#ef8792",INK,1)
def save(im,key):
 p=P/("boss_"+key+".png");im.resize((256,256),Image.Resampling.NEAREST).save(p,optimize=True)
# Desert: cactus with sand shoulders and flowers.
im,d=start();box(d,(13,45,26,60),"#a96a47");box(d,(38,45,51,60),"#a96a47")
box(d,(4,25,20,47),"#7cad66",6);box(d,(44,25,60,47),"#7cad66",6)
box(d,(18,11,46,54),"#8fbd72",10);d.rounded_rectangle((24,16,30,51),4,fill="#b5d590")
for x,y in [(25,22),(40,22),(25,49),(39,47),(10,32),(53,33)]:d.line((x,y,x+2,y-2),fill="#f7e4a6",width=1)
face(d,32,33);crown(d,32,6);save(im,"desert")
# Cave: crystal cluster guardian on rocky legs.
im,d=start();oval(d,(8,39,28,58),"#756783");oval(d,(36,39,56,58),"#756783")
poly(d,[(5,40),(10,17),(22,7),(27,27),(24,49)],"#7999d8")
poly(d,[(38,48),(42,23),(52,10),(59,23),(59,49)],"#a986d4")
poly(d,[(19,45),(20,19),(31,3),(44,20),(46,45),(34,57)],"#a0d9eb")
poly(d,[(31,7),(31,31),(41,22)],"#d5f1ee")
poly(d,[(31,31),(44,25),(43,44),(33,54)],"#73a2cb")
face(d,32,34);save(im,"cave")
# Ocean: royal octopus, curved tentacles and shell clasp.
im,d=start()
for x,y in [(7,43),(16,47),(26,48),(38,48),(48,47),(57,43)]:
 oval(d,(x-6,y-6,x+6,y+12),"#b684cb")
oval(d,(11,13,53,51),"#c69cdb");oval(d,(18,20,45,43),"#debae7","#c69cdb",1)
for x,y in [(11,47),(19,51),(28,53),(37,53),(47,51),(54,47)]:oval(d,(x-2,y-2,x+2,y+2),"#f3d9ee","#915eaa",1)
face(d,32,33);crown(d,32,8);save(im,"ocean")
# Farm: friendly scarecrow in denim and straw hat.
im,d=start();box(d,(18,42,29,60),"#5c87b1");box(d,(35,42,46,60),"#5c87b1")
box(d,(5,31,20,41),"#e4b46a");box(d,(44,31,59,41),"#e4b46a");box(d,(18,31,46,53),"#6b9dc2",8)
oval(d,(15,13,49,41),"#f7d398");oval(d,(7,11,57,20),"#ba854d");box(d,(18,3,46,15),"#edba69",6)
d.rectangle((20,11,44,14),fill="#b77272");box(d,(28,40,36,49),"#e6bf73",2);face(d,32,28);save(im,"farm")
# Colors: floating rainbow creature, layered arcs and star.
im,d=start();oval(d,(5,13,59,58),"#bc98dd")
for i,col in enumerate(["#ef7f83","#f0b970","#f6e18e","#93ca88","#7ac7df","#a88cd5"]):
 d.arc((7+i*4,11+i*4,57-i*4,61-i*4),180,360,fill=col,width=4)
oval(d,(19,27,45,53),"#f4e2ed",INK,1);face(d,32,37);crown(d,32,7);save(im,"colors")
# Food: cupcake with fluffy frosting, cherry and wrapper ribs.
im,d=start();poly(d,[(12,33),(52,33),(46,58),(18,58)],"#dd907b")
for x in [20,27,34,41]:d.line((x,40,x+1,55),fill="#a65c68",width=2)
oval(d,(8,23,56,43),"#f5c2c0");oval(d,(15,13,49,36),"#ffe1cf");oval(d,(26,9,38,21),"#e87983")
d.line((32,10,37,5),fill="#69985f",width=2);face(d,32,34);save(im,"food")
# Winter: snow guardian in blue scarf and mittens.
im,d=start();oval(d,(6,38,20,52),"#7db7d6");oval(d,(44,38,58,52),"#7db7d6")
oval(d,(12,27,52,60),"#e4edf3");oval(d,(16,9,48,41),"#f5f7f8")
box(d,(13,33,51,42),"#7fc1d8",3);box(d,(39,39,48,51),"#7fc1d8",3)
for y in [46,53]:oval(d,(29,y-2,34,y+2),"#6c83a5",INK,1)
face(d,32,24);crown(d,32,6);save(im,"winter")
# Home: animated library book with lamp glow, folded-page motif.
im,d=start();box(d,(7,40,22,57),"#a35c77");box(d,(42,40,57,57),"#a35c77")
box(d,(11,20,53,57),"#ba7897",5);poly(d,[(16,17),(31,20),(32,50),(16,45)],IVORY);poly(d,[(32,20),(48,17),(48,45),(32,50)],"#f8dfb8")
for y in (28,33,38):d.line((20,y,28,y+1),fill="#c9a588");d.line((36,y+1,44,y),fill="#c9a588")
face(d,32,39);poly(d,[(24,7),(40,7),(45,19),(19,19)],GOLD);d.line((32,19,32,23),fill=GOLD_D,width=2);save(im,"home")
