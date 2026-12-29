"""Generate readable contact sheets; full-square scale matches Phaser fitSprite."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
ROOT=Path(__file__).resolve().parents[3]
OUT=ROOT/'docs/2.5d/art-review-v02'
SRC=ROOT/'public/assets/sprites'
HERO=ROOT/'docs/2.5d/hero-v02/frames/front-rest-0.png'
FONT='C:/Windows/Fonts/segoeui.ttf'; BOLD='C:/Windows/Fonts/segoeuib.ttf'
INK='#1e3d31'; MUTE='#546d5d'; PALE='#f3f1e7'; CARD='#fbfaf3'; LINE='#d8ddd0'
RES=Image.Resampling.LANCZOS
def font(size,bold=False): return ImageFont.truetype(BOLD if bold else FONT,size)
def txt(d,xy,string,size=20,color=INK,bold=False,anchor=None):
    d.text(xy,string,font=font(size,bold),fill=color,anchor=anchor)
def panel(d,box,fill=CARD,r=22):d.rounded_rectangle(box,radius=r,fill=fill,outline=LINE,width=2)
def use(img,p,size,center,pixel=False,crop=False):
    a=Image.open(p).convert('RGBA')
    if crop:a=a.crop(a.getchannel('A').getbbox())
    a.thumbnail((size,size),Image.Resampling.NEAREST if pixel else RES)
    # Force source images to the declared full-square nominal size (upscale only when needed).
    if max(a.size)<size:
        scale=size/max(a.size);a=a.resize((round(a.width*scale),round(a.height*scale)),Image.Resampling.NEAREST if pixel else RES)
    img.alpha_composite(a,(round(center[0]-a.width/2),round(center[1]-a.height/2)))
def header(d,w,title,sub):
    txt(d,(34,24),'REDBOK  /  ART DIRECTION 02',19,'#729060',True)
    txt(d,(34,52),title,35,INK,True)
    txt(d,(35,102),sub,18,MUTE)
    d.line((34,137,w-35,137),fill=LINE,width=2)
def props():
    W,H=1400,1020
    im=Image.new('RGBA',(W,H),PALE);d=ImageDraw.Draw(im)
    header(d,W,'Small clay props, clear silhouettes','Original pixel forms / new sculpted review / in-game scale (hero 200 px, held 72–76 px, effect 34–44 px)')
    rows=[('sword','item_sword','Leaf sword','Short silver-leaf toy','sword','item_sword',34),
          ('crystal-wand','item_crystal_gun','Crystal wand','Amethyst + mint crystals','fx-crystal','fx_crystal',34),
          ('breeze-charm','item_blower','Breeze charm','Cloud bloom + curled air','fx-wind','fx_wind',44),
          ('berry-charm','item_berry_gun','Berry charm','Cinnamon branch + fruit','fx-berry','fx_berry',34)]
    for i,(key,old,label,note,fx,oldfx,fxsize) in enumerate(rows):
        x=24+i*344
        new=OUT/'props'/key/'front.png'
        eff=OUT/'props'/fx/'front.png'
        panel(d,(x,154,x+328,985))
        txt(d,(x+164,177),label,25,INK,True,'mt')
        txt(d,(x+164,213),note,15,MUTE,False,'mt')
        txt(d,(x+80,249),'Before',16,MUTE,True,'mt')
        txt(d,(x+238,249),'After',16,MUTE,True,'mt')
        d.rounded_rectangle((x+12,280,x+148,439),radius=15,fill='#dce8cb')
        d.rounded_rectangle((x+158,280,x+316,439),radius=15,fill='#dce8cb')
        use(im,SRC/(old+'.png'),128,(x+80,357),True)
        use(im,new,150,(x+237,357))
        txt(d,(x+164,465),'BATTLE 1:1',17,MUTE,True,'mt')
        d.rounded_rectangle((x+13,503,x+315,742),radius=16,fill='#b4c3a3')
        d.ellipse((x+33,695,x+204,719),fill='#8c9d77')
        use(im,HERO,200,(x+114,614))
        use(im,new,76,(x+199,656))
        use(im,eff,fxsize,(x+265,639))
        txt(d,(x+164,760),'Hero 200  ·  held 76  ·  FX '+str(fxsize),16,MUTE,False,'mt')
        txt(d,(x+164,802),'MAGIC EFFECT',16,MUTE,True,'mt')
        use(im,SRC/(oldfx+'.png'),70,(x+77,891),True)
        use(im,eff,106,(x+238,891))
        txt(d,(x+77,953),'pixel',14,MUTE,False,'mt');txt(d,(x+238,953),'clay',14,MUTE,False,'mt')
    im.convert('RGB').save(OUT/'props/comparison.png',optimize=True)

def vocabulary():
    W,H=1560,1110
    im=Image.new('RGBA',(W,H),PALE);d=ImageDraw.Draw(im)
    header(d,W,'First forest vocabulary trio','Preserve the word silhouette. Four orthographic directions. Pixel fallback unchanged; nominal runtime scale: map 58 px / battle 250 px.')
    names=[('forest_00','Sprout'),('forest_01','Mushroom'),('forest_04','Leaf')]
    cols=(105,285,467,649,831,1011,1323)
    for x,label in zip(cols,['ORIGINAL','FRONT','LEFT','BACK','RIGHT','MAP 58','BATTLE 250']):
        txt(d,(x,158),label,16,MUTE,True,'mt')
    for i,(key,label) in enumerate(names):
        y=200+i*285
        panel(d,(25,y,1534,y+265))
        txt(d,(38,y+12),label+'  /  '+key,21,INK,True)
        folder=OUT/'vocabulary'/key
        d.rounded_rectangle((33,y+48,933,y+245),radius=15,fill='#dce8cb')
        use(im,SRC/(key+'.png'),160,(cols[0],y+150),True)
        for cx,direction in zip(cols[1:5],('front','left','back','right')):
            use(im,folder/(direction+'.png'),174,(cx,y+151))
        d.rounded_rectangle((958,y+48,1064,y+139),radius=14,fill='#b4c3a3')
        d.rounded_rectangle((958,y+151,1064,y+243),radius=14,fill='#314d3d')
        use(im,folder/'front.png',58,(cols[5],y+94)); use(im,folder/'front.png',58,(cols[5],y+197))
        d.rounded_rectangle((1163,y+8,1518,y+256),radius=15,fill='#c5d3b1')
        use(im,folder/'front.png',250,(cols[6],y+132))
    im.convert('RGB').save(OUT/'vocabulary/comparison.png',optimize=True)
if __name__=='__main__':
    props(); vocabulary()
