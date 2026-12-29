"""Pack checked Teacher Leaf v01 views and paint a little post office, entirely offline."""
from pathlib import Path
import random
from PIL import Image, ImageDraw, ImageFont

root = Path('public/assets')
out = Path('docs/2.5d/mail-v01')
out.mkdir(exist_ok=True)
(root/'mail').mkdir(exist_ok=True)
teacher = Image.new('RGBA', (1280,320))
# The Blender names describe the view. Frame 1 in Phaser must look screen-left.
for i, pose in enumerate(('front', 'right', 'back', 'left')):
    frame = Image.open('docs/2.5d/teacher-v01/'+pose+'.png')
    assert frame.mode=='RGBA' and frame.size==(512,512)
    teacher.paste(frame.resize((320,320),Image.Resampling.LANCZOS),(320*i,0))
teacher.save(root/'characters-2.5d/teacher.webp', lossless=True, method=6)
teacher = Image.open(root/'characters-2.5d/teacher.webp')
strip = Image.new('RGB',(800,290),'#f8e6bf')
ImageDraw.Draw(strip).rectangle((0,206,800,290),fill='#84ac55')
for i in range(4):
    face=teacher.crop((320*i,0,320*(i+1),320))
    for size,top in ((200,0),(58,218)):
        icon=face.resize((size,size),Image.Resampling.LANCZOS)
        strip.paste(icon,(200*i+(200-size)//2,top),icon)
strip.save(out/'teacher.png')

rng = random.Random(216)
office=Image.new('RGB',(1920,1280),'#18354a')
draw=ImageDraw.Draw(office)
def rect(x,y,w,h,tint,r=6):
    draw.rounded_rectangle((x*2,y*2,(x+w)*2,(y+h)*2),r*2,fill='#'+tint)


def envelope(x,y,color):
    rect(x,y+3,64,40,'3e3341',4)
    rect(x,y,64,40,color,4)
    draw.polygon([((x+1)*2,(y+2)*2),((x+63)*2,(y+2)*2),((x+32)*2,(y+27)*2)],'#fff0cc')
    rect(x+27,y+20,10,10,'bd4937',5)


for i in range(14):
    x=i*72-21
    rect(x,0,70,308,'246064')
    rect(x+3,0,2,310,'41817d')
for x in (4,714):
    rect(x,70,242,234,'54313a',10)
    rect(x+2,74,238,222,'c27944',10)
    for i in range(3):
        for j in range(3):
            u,v=x+7+76*j,86+i*71
            rect(u,v,74,66,'f8bd73')
            rect(u,v,74,62,'4e3334')
            rect(u+2,v+6,70,54,'794638')
            if rng.random()<.85:
                envelope(u+5,v+21,rng.choice(['f6b162','bce1bf','dd7461']))
    rect(x-6,64,254,12,'f8bb69')
for x in (258,688):
    rect(x,0,12,210,'472333')
    rect(x+2,0,4,210,'d09a56')
rect(219,131,522,172,'4d2730',22)
rect(219,125,522,170,'ca7938',22)
rect(221,122,518,168,'ffefc7',20)
for x in (257,687):
    rect(x,133,14,14,'92532c')
    rect(x+2,133,9,9,'ffcb69')
for i in range(5):
    y=300+i*72
    rect(0,y,960,71,'87412e',0)
    rect(0,y,960,66,['c17346','d3844d'][i%2],0)
    rect(0,y+1,960,5,'edab62',2)
    for j in range(90):
        x=rng.randrange(960)
        rect(x,y+rng.randint(9,65),rng.randint(14,80),rng.choice([1,2]),rng.choice(['b66241','de9057']))
rect(18,311,924,250,'763b31',30)
rect(18,305,924,250,'153b46',30)
rect(20,306,920,240,'287673',29)
for x in range(50,917,19):
    for y in (313,536):
        rect(x,y,11,2,'99c496',1)
for x in (48,842):
    envelope(x,381,'e8ae62')
    envelope(x+6,401,'eca698')
for x in (835,125):
    rect(x-66,282,132,15,'683636',8)
office=office.resize((960,640),Image.Resampling.LANCZOS)
office.save(root/'mail/office.png',optimize=True)

# Layout study only. Labels, buttons, hit areas and speech are created in Phaser.
def place(file,x,y,size,frame=None):
    im=Image.open(root/file).convert('RGBA')
    if frame:
        im=im.crop((0,0,frame,frame))
    k=size/max(im.size)
    im=im.resize((round(im.width*k),round(im.height*k)),Image.Resampling.LANCZOS)
    card.paste(im,(x-im.width//2,y-im.height//2),im)


def label(x,y,txt,size,light=False):
    font=ImageFont.truetype('arialbd.ttf',size)
    draw.text((x,y),txt,'#fff5ce' if light else '#46283c',font,anchor='mm',stroke_width=4 if light else 0,stroke_fill='#322238')


pictures=[('bedtime/book.png',252,0,-6),('breakfast/cup.png',294,-25,-17),('bedtime/lamp.png',232,0,-2)]
for i in range(2):
    card=office.copy()
    draw=ImageDraw.Draw(card)
    place('characters-2.5d/teacher.webp',130,212,170,320)
    place('characters-2.5d/'+['rabbit','bee'][i]+'.webp',830,212,164,320)
    for x,w,txt,color in [(102,176,'‹ Назад','#fff5d5'),(471,532,['Find the book.','Find the cup.'][i],'#ffca42'),(851,192,'Помоги','#62c9ff')]:
        draw.rounded_rectangle((x-w//2,8,x+w//2,118),17,color,'#322238',3)
        label(x,62,txt,32)
    label(480,161,'Почта Учителя Листа',32)
    label(480,211,['Кролику — читать перед сном','Пчёлке — пить чай с мёдом'][i],25)
    for j in range(3):
        x=404+76*j
        draw.rounded_rectangle((x-28,243,x+28,281),6,'#84cb47' if j<i else '#e9d3a8','#362038',3)
        draw.polygon([(x-24,246),(x+24,246),(x,266)],'#fff6de')
    order=[1,0] if not i else [0,1,2]
    for j,n in enumerate(order):
        x=round(480+(j-(len(order)-1)/2)*292)
        draw.rounded_rectangle((x-126,326,x+126,540),25,'#e0f3f8','#392338',3)
        file,size,dx,dy=pictures[n]
        place(file,x+dx,433+dy,size)
    label(480,605,['Выбери, что отправить','Первая посылка в пути!'][i],29,True)
    card.save(out/('letter-'+str(i+1)+'.png'))
