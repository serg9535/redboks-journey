"""Original pixel-art assets for the Time Grove; deterministic, no external textures."""
from pathlib import Path
from PIL import Image, ImageDraw
import random, math
ROOT=Path(__file__).resolve().parents[1]
SPRITES=ROOT/"public/assets/sprites"; BACK=ROOT/"public/assets/backgrounds"
INK="#302945"; GOLD="#F4BE59"; YELLOW="#FFE28D"; SHADE="#B56F4A"; BLUE="#91D7E8"; NIGHT="#505081"
def canvas():
    im=Image.new("RGBA",(64,64));return im,ImageDraw.Draw(im)
def face(d,x=32,y=35):
    for dx in (-8,8):
        d.ellipse((x+dx-3,y-4,x+dx+3,y+3),fill=INK);d.rectangle((x+dx-1,y-3,x+dx,y-1),fill="#fff9df")
        d.ellipse((x+dx-5,y+5,x+dx+3,y+7),fill="#f7918b")
    d.arc((x-5,y+2,x+5,y+9),0,180,fill=INK,width=2)
def ellipse(d,coords,fill,outline=INK,width=2):d.ellipse(coords,fill=fill,outline=outline,width=width)
def roundbox(d,b,fill,r=4):d.rounded_rectangle(b,r,fill=fill,outline=INK,width=2)
def clock(d,cx=32,cy=32,r=22,boss=False):
    ellipse(d,(cx-r,cy-r,cx+r,cy+r),GOLD)
    ellipse(d,(cx-r+5,cy-r+5,cx+r-5,cy+r-5),"#fff0c3",SHADE,2)
    for a in range(12):
        t=a*math.pi/6; x=cx+math.sin(t)*(r-8);y=cy-math.cos(t)*(r-8)
        d.rectangle((round(x)-1,round(y)-1,round(x)+1,round(y)+1),fill=INK)
    d.line((cx,cy,cx-7,cy-7),fill=INK,width=3);d.line((cx,cy,cx+8,cy-8),fill=INK,width=2)
    d.ellipse((cx-2,cy-2,cx+2,cy+2),fill=SHADE)
    face(d,cx,cy+6)
def save(im,name):im.resize((256,256),Image.Resampling.NEAREST).save(SPRITES/(name+".png"),optimize=True)
# clock
im,d=canvas();roundbox(d,(15,47,24,58),SHADE);roundbox(d,(40,47,49,58),SHADE);clock(d,32,31,24);save(im,"time_00")
# watch
im,d=canvas();roundbox(d,(22,2,42,61),"#8866a3",4);d.rectangle((29,6,35,12),fill="#cfa7ea");d.rectangle((29,52,35,57),fill="#cfa7ea");clock(d,32,32,19);save(im,"time_01")
# hourglass
im,d=canvas();roundbox(d,(11,4,53,13),GOLD,3);roundbox(d,(11,51,53,60),GOLD,3)
d.polygon([(17,13),(47,13),(44,24),(36,32),(44,40),(47,51),(17,51),(20,40),(28,32),(20,24)],fill=BLUE,outline=INK,width=2)
d.polygon([(20,16),(44,16),(40,23),(34,29),(30,29),(24,23)],fill=YELLOW)
d.polygon([(21,48),(43,48),(32,38)],fill=GOLD);d.line((32,29,32,38),fill=GOLD,width=2);face(d,32,18);save(im,"time_02")
# calendar
im,d=canvas();roundbox(d,(7,12,57,58),"#fff0c3",6);d.rounded_rectangle((7,12,57,25),5,fill="#e77a77",outline=INK,width=2)
for x in (20,44):roundbox(d,(x-3,5,x+3,18),GOLD,2)
for x in range(14,53,10):
    for y in range(29,51,9):d.rectangle((x,y,x+5,y+5),fill="#9fb4bc")
d.rectangle((34,38,39,43),fill="#f29c6e");face(d,32,49);save(im,"time_03")
# Four periods in consistent landscape frames.
def period(name,sky,ground,sun_y,moon=False,stars=False):
    im,d=canvas();roundbox(d,(4,8,60,55),sky,8)
    if stars:
        for x,y in [(15,16),(45,14),(51,25),(11,31),(28,13)]:
            d.line((x-2,y,x+2,y),fill=YELLOW,width=1);d.line((x,y-2,x,y+2),fill=YELLOW,width=1)
    if moon:
        ellipse(d,(24,sun_y-9,43,sun_y+9),YELLOW,INK,1)
        d.ellipse((31,sun_y-12,46,sun_y+4),fill=sky)
    else:
        ellipse(d,(21,sun_y-10,43,sun_y+12),YELLOW,SHADE,1)
        for t in range(0,360,45):
            a=math.radians(t);d.line((32+math.cos(a)*13,sun_y+math.sin(a)*13,32+math.cos(a)*16,sun_y+math.sin(a)*16),fill=YELLOW,width=2)
    d.polygon([(6,44),(15,36),(25,42),(38,33),(58,45),(58,53),(6,53)],fill=ground,outline=INK)
    save(im,name)
period("time_04","#f8b8a4","#91b777",34)
period("time_05","#91d7e8","#76b882",19)
period("time_06","#d38eac","#77759f",39)
period("time_07","#505081","#6a7197",23,True,True)
# Friendly clock guardian with small crown and arms.
im,d=canvas()
roundbox(d,(4,37,13,48),SHADE);roundbox(d,(51,37,60,48),SHADE)
roundbox(d,(14,50,24,60),SHADE);roundbox(d,(40,50,50,60),SHADE)
clock(d,32,35,25,True)
d.polygon([(18,13),(14,3),(25,8),(32,1),(39,8),(50,3),(46,13)],fill=YELLOW,outline=INK,width=2)
d.rectangle((19,11,45,15),fill=GOLD,outline=INK,width=1);ellipse(d,(29,6,35,12),"#ed7789",INK,1)
save(im,"boss_time")
# Tileable diffuse lilac floor; small clockwork stars and rings, quiet behind sprites.
rng=random.Random(938)
im=Image.new("RGB",(128,128),"#a59bc4");d=ImageDraw.Draw(im)
for y in range(0,128,16):
    for x in range(0,128,16):
        choice=rng.choice(("#b2a7ce","#9f96bd","#aaa0c8","#b9afd4"))
        d.rectangle((x,y,x+15,y+15),fill=choice)
        if (x+y)%32==0:
            d.arc((x+3,y+3,x+12,y+12),0,360,fill="#c7bbd9",width=1)
            d.line((x+7,y+7,x+7,y+4),fill="#c7bbd9",width=1)
        else:
            d.line((x+7,y+5,x+7,y+10),fill="#c3b9d7");d.line((x+5,y+7,x+10,y+7),fill="#c3b9d7")
im.resize((512,512),Image.Resampling.NEAREST).save(BACK/"background_time.png",optimize=True)
