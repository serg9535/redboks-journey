"""Non-runtime layout mock: identical game props/positions over old and proposed assets."""
from PIL import Image, ImageOps, ImageDraw, ImageFont, ImageFilter
from pathlib import Path
ROOT=Path(__file__).resolve().parents[3]
OUT=ROOT/'docs/2.5d/art-review-v02/woodland'
def font(size,bold=False):
    return ImageFont.truetype('C:/Windows/Fonts/'+('segoeuib.ttf' if bold else 'segoeui.ttf'),size)
ink=(45,30,62,255);cream=(255,246,224,255);gold=(255,201,60,255)
def center(draw,xy,s,f,fill):draw.text(xy,s,font=f,fill=fill,anchor='mm')
def sprite(pic,h):
    im=Image.open(ROOT/pic).convert('RGBA');im=im.crop(im.getbbox());return im.resize((round(im.width*h/im.height),h),Image.Resampling.LANCZOS)
def put(im,pic,h,cx,bottom):
    i=sprite(pic,h);im.alpha_composite(i,(round(cx-i.width/2),round(bottom-i.height)))
def roundrect(draw,box,r,fill,outline,width=3):draw.rounded_rectangle(box,r,fill,outline,width)
def mock(bg):
    i=ImageOps.fit(Image.open(bg).convert('RGB'),(960,640),Image.Resampling.LANCZOS).convert('RGBA')
    i=Image.alpha_composite(i,Image.new('RGBA',i.size,(27,21,48,77)))
    shadows=Image.new('RGBA',i.size);ds=ImageDraw.Draw(shadows)
    ds.ellipse((250-85,385-20,250+85,385+20),fill=(0,0,0,78));ds.ellipse((700-110,385-25,700+110,385+25),fill=(0,0,0,78))
    i=Image.alpha_composite(i,shadows.filter(ImageFilter.GaussianBlur(radius=4)))
    put(i,'docs/2.5d/hero-v02/frames/front-rest-0.png',190,250,391)
    put(i,'docs/2.5d/npc-review-v01/forest/front.png',265,700,390)
    put(i,'public/assets/sprites/item_sword.png',66,328,366)
    d=ImageDraw.Draw(i)
    for a0 in range(4):d.ellipse((214+24*a0,411,235+24*a0,432),fill=(252,107,105),outline=ink,width=2)
    for a0 in range(5):d.ellipse((647+30*a0,411,671+30*a0,435),fill=gold,outline=ink,width=2)
    roundrect(d,(204,17,756,69),18,cream,ink,3);center(d,(480,43),'\u0427\u0442\u043e \u043d\u0430 \u043a\u0430\u0440\u0442\u0438\u043d\u043a\u0435? \u0412\u044b\u0431\u0435\u0440\u0438 \u0441\u043b\u043e\u0432\u043e!',font(26,True),ink)
    d.ellipse((400,120,560,280),fill=cream,outline=ink,width=4)
    d.ellipse((563,227,584,248),fill=cream,outline=ink,width=2);d.ellipse((587,247,602,262),fill=cream,outline=ink,width=2)
    put(i,'public/assets/sprites/forest_00.png',115,480,264)
    for x,label in [(155,'shoes'),(480,'sprout'),(805,'arms')]:
        roundrect(d,(x-111,560,x+83,624),20,cream,ink,3)
        roundrect(d,(x+83,560,x+128,624),17,(138,218,244,255),ink,3)
        center(d,(x-14,592),label,font(23,True),ink)
        cx=x+104;cy=592
        d.rectangle((cx-13,cy-5,cx-7,cy+5), fill=ink)
        d.polygon([(cx-7,cy-5),(cx+2,cy-11),(cx+2,cy+11),(cx-7,cy+5)],fill=ink)
        d.arc((cx-1,cy-8,cx+12,cy+8),-70,70,fill=ink,width=2)
        d.arc((cx-3,cy-13,cx+18,cy+13),-70,70,fill=ink,width=2)
    return i.convert('RGB')
old=mock(ROOT/'public/assets/backgrounds/background_forest.png')
new=mock(OUT/'forest-arena.png')
old.save(OUT/'pixel-layout-mock.png');new.save(OUT/'woodland-layout-mock.png')
w=2024;h=780;sheet=Image.new('RGB',(w,h),(249,247,237));d=ImageDraw.Draw(sheet)
d.text((24,12),'Redbok  |  \u043b\u0435\u0441\u043d\u0430\u044f \u0431\u043e\u0435\u0432\u0430\u044f \u0430\u0440\u0435\u043d\u0430',font=font(35,True),fill=ink)
d.text((24,58),'\u041e\u0434\u043d\u0438 \u0438 \u0442\u0435 \u0436\u0435 \u0433\u0435\u0440\u043e\u0438, \u0442\u0435\u043d\u0438 \u0438 \u043f\u0440\u0438\u0431\u043b\u0438\u0436\u0451\u043d\u043d\u044b\u0435 \u043a\u043e\u043e\u0440\u0434\u0438\u043d\u0430\u0442\u044b \u0438\u0433\u0440\u044b. \u042d\u0442\u043e \u043c\u0430\u043a\u0435\u0442, \u043d\u0435 \u0441\u043a\u0440\u0438\u043d\u0448\u043e\u0442.',font=font(22),fill=(76,84,66))
for left,label,image in [(24,'\u0422\u0415\u041a\u0423\u0429\u0418\u0419 \u041f\u0418\u041a\u0421\u0415\u041b\u042c\u041d\u042b\u0419 \u0424\u041e\u041d',old),(1040,'\u041f\u0420\u0415\u0414\u041b\u0410\u0413\u0410\u0415\u041c\u042b\u0419 2.5D-\u0424\u041e\u041d',new)]:
    d.text((left,94),label,font=font(24,True),fill=(58,72,48));sheet.paste(image,(left,130));d.rectangle((left-1,129,left+960,770),outline=(189,193,166),width=2)
sheet.save(OUT/'forest-comparison.png')
print('PNG dimensions:',Image.open(OUT/'forest-arena.png').size,sheet.size)
