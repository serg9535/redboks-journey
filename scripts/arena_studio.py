"""CPU scenery studio. Run python -B scripts/arena_studio.py [1|2|3] from root."""
from math import sin, cos, pi
from pathlib import Path
from random import Random
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ASSETS = Path('public/assets')
OUT = ASSETS/'arena-2.5d'
AA = 2
W, H = 960, 640
SIZE = W*AA, H*AA
RESAMPLE = Image.Resampling.LANCZOS
Y, X = np.ogrid[:H, :W]


def rgb(c):
    return tuple(bytes.fromhex(c))


def box(*args):
    return tuple(round(a*AA) for a in args)


def gradient(stops):
    heights, colors = zip(*stops)
    channels = [np.interp(np.arange(H*AA)/AA, heights, channel)
                for channel in zip(*map(rgb, colors))]
    return Image.fromarray(np.stack(channels, axis=1).astype('uint8')[:, None, :]).resize(SIZE)


class Set:
    """All coordinates are in logical battle pixels. Prop width refers to its atlas cell."""
    def __init__(self, key, sky, light):
        self.key = key
        self.rand = Random(key)
        self.atlas = Image.open(ASSETS/'map-2.5d'/(key+'.webp')).convert('RGBA')
        self.canvas = gradient([(0, sky), (235, light)])
        self.d = ImageDraw.Draw(self.canvas, 'RGBA')

    def oval(self, x, y, w, h, c, opacity=255, blur=0):
        if not blur:
            self.d.ellipse(box(x-w/2, y-h/2, x+w/2, y+h/2), rgb(c)+(opacity,))
            return
        pad = 3*blur
        mask = Image.new('L', box(w+2*pad,h+2*pad))
        ImageDraw.Draw(mask).ellipse(box(pad,pad,w+pad,h+pad), opacity)
        self.canvas.paste(rgb(c), box(x-w/2-pad,y-h/2-pad), mask.filter(ImageFilter.GaussianBlur(blur*AA)))

    def rect(self,x,y,w,h,r,c,opacity=255):
        self.d.rounded_rectangle(box(x,y,x+w,y+h),round(AA*r),rgb(c)+(opacity,))

    def line(self,points,c,w,opacity=255):
        self.d.line([box(x,y) for x,y in points],rgb(c)+(opacity,),round(w*AA),joint='curve')

    def poly(self,points,c,opacity=255):
        self.d.polygon([box(x,y) for x,y in points],rgb(c)+(opacity,))

    def ridge(self,curve,stops,blur=1):
        mask = Image.new('L',SIZE)
        pts = [box(x,curve(x)) for x in range(0,W+1,2)]
        ImageDraw.Draw(mask).polygon(pts+[SIZE,(0,H*AA)],255)
        self.canvas.paste(gradient(stops),(0,0),mask.filter(ImageFilter.GaussianBlur(AA*blur)))

    def hills(self,far,near):
        self.ridge(lambda x: 161+32*sin(x/105-2)+10*cos(x/54),[(113,far),(242,near)],3)
        self.ridge(lambda x: 203-24*cos(x/132)+7*sin(x/45),[(170,near),(270,far)],2)

    def glow(self,x,y,r,color):
        self.oval(x,y,r*3,r*3,color,115,r*.66)
        self.oval(x,y,r*2,r*2,color,236,1)

    def clouds(self):
        for x,y,s in [(273,97,.83),(668,133,.6),(20,69,1.3),(924,56,.85)]:
            for a,b,w,h in [(-45,0,66,33),(28,-7,61,44),(-7,-16,75,60),(0,4,135,31)]:
                self.oval(x+a*s,y+b*s,w*s,h*s,'fff5df',118,5*s)

    def ground(self,back,mid,front):
        self.ridge(lambda x: 236+17*cos((x-460)/147)+3*sin(x/53),
                   [(219,back),(334,mid),(460,mid),(647,front)],3)
        self.oval(478,391,788,212,'fff3cf',62,47)

    def prop(self,i,x,y,w,haze=0,blur=0,shadow=True):
        a,b = i%4*128,i//4*160
        art = self.atlas.crop((a,b,a+128,b+160)).resize(box(w,1.25*w),RESAMPLE)
        left,_,right,bottom = art.getchannel('A').point(lambda a: 255 if a>90 else 0).getbbox()
        if shadow:
            sw = (right-left)/AA
            self.oval(x+sw*.07,y-2,sw*.94,sw*.17,'301c42',78,sw*.047)
            self.oval(x,y-3,sw*.51,sw*.085,'2c193d',88,sw*.022)
        if blur:
            art = art.filter(ImageFilter.GaussianBlur(blur*AA))
        alpha = art.getchannel('A')
        dest = box(x-w/2,y-bottom/AA)
        if haze:
            alpha = alpha.point(lambda a: a*(1-haze))
        self.canvas.paste(art,dest,alpha)

    def place(self,*props):
        for args in props:
            self.prop(*args)

    def scatter(self,base,light):
        # Small clusters, confined to the edges of the clearing.
        for x,y in [(205,271),(81,416),(161,473),(229,567),(525,620),
                    (707,516),(871,392),(782,291),(394,268),(406,590)]:
            for j in range(3):
                u,v = x+self.rand.uniform(-26,26),y+self.rand.uniform(-12,12)
                w = self.rand.uniform(8,21)*(v/510)
                self.oval(u+2,v+2,w*1.1,w*.43,'41243e',77,w*.11)
                self.oval(u,v,w,w*.56,base,213,.6)
                self.oval(u-1,v-w*.13,w*.85,w*.4,light,192,.65)
                self.oval(u-w*.22,v-w*.2,w*.25,w*.13,'fffbda',130)

    def motes(self,n,color,ymax=285):
        for _ in range(n):
            x,y = self.rand.randrange(W),self.rand.randrange(ymax)
            r = self.rand.uniform(1,5)
            self.oval(x,y,r,r,color,self.rand.randrange(60,200),r*.23)

    def finish(self):
        # Diffuse light on the stage, deeper edge tones and a fine matte finish.
        arr = np.asarray(self.canvas.resize((W,H),RESAMPLE),dtype='float32')
        edge = ((X-480)/510)**2 + ((Y-334)/440)**2
        k = (.14*edge**1.7)[:,:,None]
        arr += (np.array([41,25,57])-arr)*k
        arr += np.random.default_rng(117).normal(0,1.25,(H,W,1))
        file = OUT/(self.key+'-v01.webp')
        Image.fromarray(np.clip(arr,0,255).astype('uint8')).save(file,quality=91,method=6)
        print(file,file.stat().st_size,flush=True)


def desert():
    s = Set('desert','ed9269','ffebaf')
    s.glow(796,99,54,'fff5c8')
    for x,y,w in [(72,174,225),(185,183,120),(618,187,78),(880,171,166)]:
        s.prop(3,x,y,w,.62,3,False)
    s.ridge(lambda x: 169+28*sin(x/87),[(132,'ffcb84'),(209,'d47956')],2)
    s.ridge(lambda x: 202-35*cos(x/123),[(166,'ffe499'),(245,'e59052')])
    s.ground('e59851','ffdb97','df8d52')
    s.scatter('c67949','ffca74')
    for j in range(4):
        s.line([(x,475+j*42+16*sin(x/75+j*.15)) for x in range(0,965,4)],'ffebae',3+j,74)
    s.place((3,45,282,223,.12),(2,156,276,88,.19),(1,921,263,168,.14),
            (0,859,309,134),(7,955,333,122),(0,16,384,146),(11,97,390,110),
            (8,804,483,122),(2,957,548,198),(7,17,553,225),(11,137,573,156),
            (8,724,657,166),(9,81,701,300,0,2))
    return s


def cave():
    s = Set('cave','201d49','8296cb')
    for i in range(10):
        x = i*108
        s.prop(3,x,236,154+43*sin(i),.5,4,False)
    s.oval(457,216,431,198,'91ebff',110,52)
    for i in range(15):
        x = i*73-20
        h = 54+17*cos(i*2)+.00045*(x-480)**2
        s.oval(x,-35,158,h*2+70,'453968',255,2)
        s.oval(x+14,-26,112,h*2+28,'594c82',201,6)
    s.motes(106,'c6fff7')
    s.ground('615887','b4b1cf','524978')
    s.scatter('64558b','a59bd7')
    for x,y in [(98,241),(873,288),(26,530),(928,533)]:
        s.oval(x,y,198,144,'49fcff',138,42)
    s.place((3,3,288,235),(6,151,257,93,.3,1),(3,931,267,213),
            (0,74,317,178),(2,907,326,163),(5,852,343,94),(7,22,374,130),
            (1,18,531,157),(6,102,513,99),(7,819,515,93),(0,955,561,196),
            (3,19,721,233),(2,861,715,172,0,2))
    return s


def winter():
    s = Set('winter','799cce','ffe3d6')
    s.glow(161,110,48,'fff9da')
    s.hills('fffbf6','a1c0de')
    for i in range(13):
        x = i*82
        s.prop(0,x,224+11*cos(i),77+36*sin(i*1.6),.54,2,False)
    s.ground('a5c9e6','fff8f2','a4cbe6')
    s.scatter('94b1d5','ffffff')
    s.place((0,132,259,152,.18,1),(2,830,276,157,.15,1),(0,938,306,241),
            (0,12,329,247),(3,113,347,111),(11,836,343,94),(1,935,468,159),
            (3,827,509,109),(2,2,529,187),(7,132,538,117),
            (3,56,667,180),(0,941,704,230,0,2))
    s.motes(163,'ffffff',460)
    return s


def ocean():
    s = Set('ocean','4bc6cc','347fab')
    for x,w in [(83,76),(198,20),(509,119),(671,34),(934,100)]:
        s.poly([(x,0),(x+w,0),(x+w-90,288),(x-220,288)],'d7fff1',29)
    for j in range(4):
        s.line([(x,13+j*10+9*sin(x/49+j)+6*cos(x/27)) for x in range(0,965,4)],'ceffef',5,71)
    s.hills('54b6b9','226b97')
    for i in range(11):
        s.prop(i%4,93*i,236,90+53*sin(1.3*i),.63,2,False)
    s.ground('6cbfba','ffe2b5','5dbebc')
    s.scatter('a58d78','fff3bb')
    for x,y in [(118,174),(782,148),(380,80),(931,192)]:
        for i in range(6):
            r = 5+3*cos(i*3)
            u,v = x+14*sin(i*1.7),y-i*26
            s.d.ellipse(box(u-r,v-r,u+r,v+r),outline=(222,255,255,124),width=AA)
            s.oval(u-r*.35,v-r*.53,3,2,'ffffff',213)
    s.motes(110,'ccffff')
    s.place((0,25,313,216),(1,119,311,99,.13),(3,938,290,188),
            (0,851,333,122),(2,943,357,123),(7,42,373,163),(3,64,535,135),
            (2,133,549,100),(1,911,512,164),(7,828,528,108),(0,952,639,190),
            (4,30,675,282,0,1.5),(10,785,636,142))
    return s


def farm():
    s = Set('farm','79cadd','fff4c4')
    s.clouds()
    s.hills('ccd969','90b452')
    s.prop(0,776,205,128,.29,1,False)
    for x in range(-19,1000,54):
        y = 206-11*cos(x/148)
        s.rect(x,y-31,13,63,6,'ac7547')
        s.rect(x,y-32,10,53,5,'ffe3a2')
        for dy in (12,34):
            s.line([(x,y-dy+19),(x+54,225-dy-11*cos((x+54)/148))],'d69957',11)
    s.oval(480,210,680,103,'ffefba',100,33)
    s.ground('9cb74a','f6dda0','8cb243')
    s.scatter('a17b39','ebcc76')
    s.place((3,159,251,103,.2),(0,48,293,211),(3,941,295,205),(2,830,307,98),
            (6,918,356,153),(1,36,374,139),(7,110,377,88),
            (6,6,503,168),(4,127,529,124),(2,938,511,154),(7,842,529,96),
            (1,13,699,188,0,2),(4,907,670,177))
    return s


def robots():
    s = Set('robots','355078','90dad8')
    for i in range(13):
        x = i*78-26
        y = 157+36*sin(i*1.2)
        s.rect(x,y,69,173,22,'4e7e97',142)
        for j in range(3):
            s.rect(x+15,y+17+j*26,36,8,4,'a2f6d9',153)
    for x in (0,801):
        s.rect(x,-12,158,330,42,'344b71')
        for dx in (18,119):
            s.rect(x+dx,-14,22,302,9,'d78749')
            s.rect(x+dx+3,-14,5,279,2,'ffce72')
    s.rect(0,215,960,49,12,'55718e')
    s.rect(0,227,960,7,3,'9dfafa')
    s.ground('5786a1','bbd3d6','537994')
    for j in range(3):
        s.d.ellipse(box(-42+j*17,260+j*5,1002-j*17,561-j*6),
                    outline=(*rgb(('496789','83f7fc','5a8c9c')[j]),114),width=AA*5)
    s.place((3,79,283,178),(0,882,312,171),(2,6,355,128),(1,112,365,100),
            (7,946,390,119),(1,921,532,152),(2,67,520,155),(4,146,555,92),
            (5,10,693,217,0,2),(2,898,682,208,0,2))
    return s


def colors():
    s = Set('colors','8fc9fa','ffe8e5')
    for i,c in enumerate(['ff7478','ffaf55','ffef74','80dba1','68bdf6','af90e7']):
        r = 410-i*24
        s.d.ellipse(box(480-r,331-r*.81,480+r,331+r*.81),outline=(*rgb(c),180),width=AA*25)
    for i in range(13):
        s.prop(11,i*81,250+14*cos(i),243+65*sin(i),.13,2,False)
    s.ground('d5afe0','fff0cd','ffadad')
    for x,y,c in [(17,413,'77c7e9'),(169,532,'ff967a'),(862,453,'eb98c0'),(751,643,'8bd1bb')]:
        s.oval(x,y,168,41,c,137,2)
        s.oval(x-92,y+24,36,13,c,137,1)
    s.place((0,39,291,186,.14),(3,157,281,85),(2,930,304,189),(1,846,320,101),
            (1,25,401,147),(6,912,476,124),(3,16,510,137),(7,128,548,158),
            (7,857,544,155),(5,929,683,216,0,1.5),(6,5,704,236,0,2))
    return s


BATCHES = [[desert,cave,winter,ocean,farm,robots,colors]]


def boards(s,wall,trim,floor,plank,glow):
    s.rect(0,0,W,281,0,wall)
    for x in range(0,W,49):
        s.rect(x,0,6,252,2,'fff4db',39)
    s.rect(0,229,W,51,0,trim)
    s.rect(0,230,W,8,2,'ffedc8',137)
    s.rect(0,258,W,8,2,'543144',55)
    s.ridge(lambda x: 265,[(265,trim),(315,floor),(575,plank),(640,trim)])
    for x in range(-830,1830,142):
        s.line([(480+(x-480)*.35,265),(x,640)],trim,2,111)
    for y in [298,344,409,499,624]:
        s.line([(0,y),(960,y)],trim,3,111)
        s.line([(0,y+3),(960,y+3)],'fff7c4',2,96)
    s.oval(490,390,770,230,glow,96,60)


def rug(s,rim,inner,stitch):
    s.oval(480,436,837,279,'371d3a',100,11)
    s.oval(480,429,833,277,rim)
    s.oval(480,426,824,272,inner)
    s.oval(480,426,778,242,stitch,157)
    s.oval(480,426,767,235,inner)
    s.oval(465,392,620,139,'fff5cb',64,47)
    for i in range(98):
        a = i*pi/49
        s.oval(480+399*cos(a),426+126*sin(a),6,4,stitch,174)


def window(s,x,y,w,h,frame):
    s.rect(x-9,y-9,w+18,h+18,24,frame)
    s.rect(x,y,w,h,19,'a8deef')
    s.oval(x+w*.6,y+h*.76,w*.56,h*.28,'fff7bd',183,13)
    for j in range(5):
        s.oval(x+w*(.15+.172*j),y+h-17,w*.3,40+11*cos(j*2),'a3cc74',214,2)
    s.rect(x+w/2-5,y,10,h,2,frame)
    s.rect(x,y+h*.42,w,10,2,frame)
    s.rect(x-22,y+h,w+44,16,6,frame)
    s.rect(x-22,y+h,w+44,5,2,'fff3d4',165)


def flags(s,y,depth,colors):
    def cord(x):
        return y+depth*abs(sin(x*pi/480))
    s.line([(x,cord(x)) for x in range(0,961,3)],'7a515a',4,170)
    for i in range(20):
        x = i*48+4
        s.poly([(x,cord(x)),(x+40,cord(x+40)),(x+22,cord(x+20)+47)],colors[i%len(colors)])


def food():
    s = Set('food','ffdb8d','fff4d5')
    boards(s,'eab576','b46143','f2c583','d98e5d','ffecaf')
    for x in (4,338,676):
        s.rect(x,45,282,172,26,'ad6043')
        s.rect(x+10,55,262,151,22,'864844')
        for i in range(4):
            s.prop([3,5,6,4][i],x+45+63*i,197,72,.25,1)
        s.rect(x-4,192,290,15,6,'ffd18c')
    s.oval(480,200,613,102,'ffe0a6',147,49)
    for i in range(13):
        x = i*76-14
        s.rect(x,-38,76,144,36,'e45958' if i%2 else 'fff2bc')
        s.rect(x+5,-30,65,123,32,'fff4e7',46)
    rug(s,'a54e54','ffc688','fffae6')
    s.place((3,45,281,162),(0,920,298,185),(1,114,357,116),(2,5,403,161),
            (4,837,355,98),(6,890,483,125),(5,951,535,152),(7,72,506,160),
            (0,15,704,240,0,2),(3,930,702,197,0,2))
    return s


def home():
    s = Set('home','ffe2ac','fff1ce')
    boards(s,'98b8a4','a46849','ebbd82','c58763','ffd594')
    for x in (128,620):
        window(s,x,38,202,156,'fff0cd')
        for dx in (-15,182):
            s.rect(x+dx,4,40,205,20,'d3725c')
            s.rect(x+dx+5,9,10,195,5,'ffd297',109)
    s.poly([(625,196),(825,196),(465,520),(118,490)],'fff6c1',46)
    rug(s,'497d87','95c6b8','fff1bd')
    s.oval(47,124,282,228,'ffca57',150,48)
    s.place((0,48,293,216),(1,914,297,178),(2,847,345,121),
            (5,78,383,148),(4,137,414,90),(7,936,465,148),
            (6,25,541,198),(4,826,539,164),(1,943,687,194,0,2))
    return s


def transport():
    s = Set('transport','74bad8','ffdc9b')
    s.clouds()
    s.hills('adc6b3','81b58d')
    for x in range(-50,1000,139):
        s.rect(x,155,28,102,4,'a36a57')
        s.rect(x-3,165,33,11,4,'ffc079')
        s.rect(x+28,157,111,72,3,'ca8357')
        s.oval(x+84,230,110,93,'89ae94')
    s.rect(0,150,960,25,3,'964d46')
    s.rect(0,154,960,9,2,'fbc075')
    for x in (69,130,191):
        s.rect(x,117,57,24,5,'cf6042')
        s.rect(x-1,111,59,9,4,'ffba46')
        for dx in (6,23,40):
            s.rect(x+dx,121,12,11,3,'bceff7')
        for dx in (10,46):
            s.oval(x+dx,144,14,14,'32375c')
            s.oval(x+dx,144,6,6,'e0b283')
    s.prop(3,278,151,77,.09,.5,False)
    s.ground('8aaf6e','c5cec7','739c80')
    for i in range(-3,4):
        s.rect(458+i*129,466,54,9,3,'fff7c7',177)
    s.place((0,901,296,197),(2,61,305,153),(1,13,402,149),
            (6,840,364,118),(5,926,461,166),(6,92,485,149),
            (3,1,636,175),(4,901,656,209,0,1.3))
    return s


def toys():
    s = Set('toys','a2cde1','fdf7bf')
    boards(s,'99c5db','537395','f3cd91','ffb287','fffac7')
    for x in (0,699):
        s.rect(x,74,261,194,18,'c2775d')
        s.rect(x+14,88,233,165,12,'955456')
        for i in range(3):
            s.prop([2,1,3][i],x+53+76*i,241,86,.15,.7)
        s.rect(x+12,239,237,17,5,'fdb874')
    flags(s,-8,26,['e45265','ffb950','7fd295','fff5cf'])
    rug(s,'a2588a','d9b2df','fff5ca')
    s.place((0,846,312,202),(1,22,337,173),(3,108,376,118),
            (2,948,387,173),(6,859,457,111),(5,65,501,158),
            (7,925,552,157),(0,-5,699,233,0,1.3),(3,895,693,152,0,1.5))
    return s


def clothes():
    s = Set('clothes','a2d8d2','fff5c3')
    s.clouds()
    s.hills('dae28b','90be8d')
    # Clothesline, with a quiet sky at the centre.
    for x in (42,916):
        s.rect(x,23,14,252,7,'ae7047')
        s.oval(x+7,27,27,27,'dc9456')
    s.line([(x,47+43*sin((x-46)*pi/870)) for x in range(46,922,3)],'9a6556',4)
    for i,x in enumerate([87,160,222,751,822,895]):
        y = 47+43*sin((x-46)*pi/870)
        socks = i in (1,5)
        s.prop([1,6,2,1,0,6][i],x,y+(45 if socks else 81),87,.14,.5,False)
        for offset in ([-11,11] if socks else [0]):
            s.rect(x-4+offset,y-8,8,24,2,'ffca6e')
    s.ground('8cbd79','f6e1ba','87b871')
    # Blanket with stitched edging.
    s.poly([(163,300),(795,300),(1010,605),(-50,605)],'e9898e')
    for j in range(13):
        x = 172+50*j
        s.line([(x,300),(480+(x-480)*1.64,604)],'ffd0bc',21,72)
    s.poly([(183,313),(776,313),(948,563),(16,563)],'ffcbad')
    s.place((0,877,325,163),(3,86,320,158),(5,8,372,157),
            (7,815,386,94),(3,948,459,119),(6,73,509,156),
            (5,888,545,192),(7,32,621,169),(1,968,711,175,0,2))
    return s


def actions():
    s = Set('actions','619cdd','fff3bb')
    s.clouds()
    for y in range(143,247,26):
        s.rect(0,y,960,24,0,'5388a3')
        for x in range(0,960,18):
            s.rect(x+3,y+3,13,14,6,s.rand.choice(['6eb5a6','ffba64','c7d6c6','f08d89']),176)
    s.canvas.paste(s.canvas.filter(ImageFilter.GaussianBlur(AA*2)))
    s.oval(480,188,802,82,'e0f9f4',155,40)
    flags(s,-6,29,['ff8263','fff5c8','6dc2c5'])
    s.ground('69b483','bee18d','539e79')
    for i in range(4):
        track = box(-151+i*34,236+i*9,1111-i*34,770-i*30)
        s.d.ellipse(track,outline='#eb9262',width=AA*26)
        s.d.ellipse(track,outline='#ffe1b4',width=AA*3)
    s.place((1,889,311,185),(2,84,310,159),(0,12,426,149),
            (4,918,419,137),(3,89,518,146),(6,840,519,147),
            (7,21,614,141),(5,958,633,193))
    return s


def family():
    s = Set('family','e7a3a5','ffdfae')
    s.glow(642,131,46,'fff5c6')
    s.hills('c99a85','93ab75')
    for x,y,w in [(229,206,132),(352,217,84),(757,211,113)]:
        s.rect(x+w*.24,y-w*.92,w*.12,w*.48,3,'ae624e')
        s.rect(x-w/2,y-w*.61,w,w*.71,8,'f9d4a0')
        s.poly([(x-w*.65,y-w*.57),(x,y-w),(x+w*.65,y-w*.57)],'ca6056')
        s.rect(x-w*.16,y-w*.4,w*.32,w*.48,9,'b57c5c')
        for dx in (-.34,.34):
            s.oval(x+w*dx,y-w*.29,w*.18,w*.18,'fff7bd')
            s.oval(x+w*dx,y-w*.29,w*.12,w*.12,'82b6c4')
    s.oval(566,191,781,115,'ffdab5',107,43)
    for i in range(13):
        s.prop(0,i*81,250,81+53*cos(i),.42,2,False)
    s.ground('94ac5a','ffe1ad','a4af53')
    s.scatter('bd8464','ffda91')
    s.place((0,29,301,245),(2,142,303,103),(0,903,279,214),
            (2,837,326,121),(7,90,387,161),(1,929,432,151),
            (4,841,485,101),(5,31,523,177),(0,920,702,218,0,1.5),
            (1,76,669,154,0,1.5))
    return s


BATCHES.append([food,home,transport,toys,clothes,actions,family])


def feelings():
    s = Set('feelings','6b497f','ffc2bb')
    s.motes(104,'ffeb99')
    # A puppet theatre. Keep the expressions at the wings.
    for x in (0,960):
        sign = 1 if x==0 else -1
        for i in range(7):
            u = x+i*sign*26
            s.oval(u,60,106-i*6,681-i*70,'9a2755',254,4)
            s.oval(u-6,64,61-i*5,656-i*70,'e65275',192,8)
        for i in range(4):
            s.oval(x+sign*(25+i*48),-18,173,237-i*36,'ffcc67')
            s.oval(x+sign*(25+i*48),-26,173,237-i*36,'cc456c')
    s.ground('ae624d','ffce98','c8735f')
    for x in (249,700):
        s.poly([(x-125,0),(x-54,0),(x+186,379),(x-164,379)],'ffe4ad',28)
        s.oval(x,380,352,93,'ffeda4',101,23)
    s.place((3,106,291,127),(0,920,328,168),(7,839,347,109),(2,36,396,133),
            (1,900,466,108),(4,95,502,126),(7,13,515,145),
            (0,73,712,196,0,2),(3,955,675,195,0,2))
    return s


def body():
    s = Set('body','a0cdd3','fff5cc')
    boards(s,'9fccc2','448e93','a7ddcc','9ad1cf','fff0bd')
    for x in (93,482,865):
        s.rect(x-98,12,196,214,53,'57869c')
        s.rect(x-92,16,184,206,49,'f7c269')
        s.rect(x-80,27,160,184,42,'bbe5e7')
        for dx in (-29,18):
            s.line([(x+dx+35,47),(x+dx-31,184)],'faffdf',16,85)
        for dx in (-99,99):
            for i in range(4):
                s.oval(x+dx,58+41*i,19,19,'ffe8b1')
                s.oval(x+dx,58+41*i,12,12,'fffde1')
    s.oval(476,155,396,113,'c8e3d6',167,40)
    rug(s,'546798','b9c9ed','ffebcd')
    # A faint stepping trail woven into the rug.
    for i in range(5):
        s.prop(6,202+137*i,486+36*sin(i*.8),73,.79,1,False)
    s.place((3,56,315,198),(0,897,309,178),(2,114,351,92),
            (1,932,395,118),(5,835,446,124),(4,84,493,164),
            (2,18,645,179),(3,937,682,192,0,2))
    return s


def numbers():
    s = Set('numbers','7ac9da','fff7bd')
    s.clouds()
    s.hills('9cd0a8','58ad99')
    for x in (86,874):
        s.rect(x-14,21,28,246,14,'a86045')
        s.oval(x,24,43,43,'ffcc63')
    for j,c in enumerate(['ed725d','ffba3d','51bebb']):
        y = 139+j*36
        s.rect(87,y,787,7,3,'b67a5e')
        for i in range(10):
            # Two groups of five, leaving the central prompt empty.
            x = 132+36*i if i<5 else 828-36*(i-5)
            s.oval(x,y+5,35,34,'8b5549')
            s.oval(x,y+2,35,33,c)
            s.oval(x-6,y-5,10,14,'fff7bd',136,2)
    s.canvas.paste(s.canvas.filter(ImageFilter.GaussianBlur(AA*1.6)))
    s.oval(472,170,819,104,'fff4cc',137,39)
    s.ground('60ab9c','f8e9ae','70b2ab')
    s.place((0,43,318,164,.18),(3,914,310,148,.18),(2,112,343,88,.2),
            (6,898,391,145,.2),(7,35,447,126,.25),(5,922,515,178,.25),
            (3,66,663,184,0,1.4),(1,957,692,179,0,2))
    return s


def weather():
    s = Set('weather','658aca','f9e9bd')
    s.glow(798,103,55,'fff097')
    for i,c in enumerate(['ff7b71','ffb947','f5ed9c','64d095','619fdc','8872c6']):
        r = 244-i*10
        s.d.ellipse(box(-r+112,283-r,r+112,283+r),outline=(*rgb(c),149),width=AA*11)
    s.clouds()
    for i in range(11):
        s.prop(4,94*i,265+19*cos(i),236+85*cos(i*1.6),.21,3,False)
    s.ground('94b1d3','fff6df','98c7e5')
    for x,y in [(100,243),(331,171),(802,179)]:
        s.prop(7,x,y,106,.44,1,False)
    s.place((1,29,306,153),(3,883,323,192),(4,148,340,122),
            (6,945,418,171),(2,76,463,131),(4,839,500,151),
            (4,26,561,215),(5,931,621,181),(4,869,664,188))
    return s


def bugs():
    s = Set('bugs','59baac','fff2a1')
    for i in range(29):
        x,y = s.rand.randrange(W),s.rand.randrange(18,226)
        w = s.rand.uniform(12,82)
        s.oval(x,y,w,w,'fffdce',84,w*.1)
    for i in range(17):
        s.prop(i%4,i*61,242,140+85*sin(i*1.3),.52,4,False)
    s.ground('85b946','dceb95','56a26b')
    s.scatter('739942','bada68')
    for x,y,w in [(148,338,62),(753,471,44),(51,511,79),(837,327,52)]:
        s.oval(x,y,w,w*.6,'469887',114,3)
        s.oval(x,y-4,w*.91,w*.55,'baeac0',186)
        s.oval(x-w*.17,y-8,w*.22,w*.14,'ffffdf',213,1)
    s.place((2,6,290,237),(0,139,273,131),(1,895,293,201),
            (3,946,382,188),(0,12,435,175),(6,113,480,156),
            (2,883,540,153),(0,950,599,197),(3,19,663,241,0,2),
            (0,802,697,222,0,1.6))
    return s


def time():
    s = Set('time','242b68','a688c4')
    s.motes(166,'fff4be')
    s.oval(842,79,111,111,'fff3ba',116,24)
    s.prop(7,842,119,155,0,0,False)
    for i in range(6):
        x,y = [(76,34),(193,86),(373,121),(618,174),(348,206),(906,67)][i]
        s.poly([(x-2,y-2),(x,y-14),(x+2,y-2),(x+11,y),(x+2,y+2),
                (x,y+14),(x-2,y+2),(x-11,y)],'fff7c0',213)
    s.hills('7e72ad','494778')
    s.ground('605878','c9b9d1','534376')
    for r in (394,414):
        s.d.ellipse(box(480-r,401-r*.32,480+r,401+r*.32),outline='#ebbb76',width=AA*3)
    for i in range(60):
        a = i*pi/30
        r = 379 if i%5==0 else 389
        s.line([(480+399*cos(a),401+128*sin(a)),(480+r*cos(a),401+r*.32*sin(a))],'ffdf9a',4)
    s.place((0,74,298,191),(1,905,308,148),(5,155,318,107),
            (2,11,410,147),(4,875,430,119),(7,104,495,137),
            (3,943,532,152),(1,51,686,212,0,1.2),(0,924,701,178,0,2))
    return s


def shapes():
    s = Set('shapes','df866b','ffe9ac')
    s.clouds()
    s.hills('dc9e77','ba7166')
    for x in (53,191,769,907):
        s.rect(x-34,40,68,227,7,'bb7356')
        s.rect(x-29,45,46,205,6,'ffd899')
        s.rect(x-21,55,12,185,6,'fff2ae')
        for y in (28,229):
            s.rect(x-47,y,94,32,8,'ae6256')
            s.rect(x-48,y,96,23,8,'f2b15d')
            s.rect(x-49,y,98,8,4,'ffdd9e')
        s.oval(x,153,43,43,'56a6a0')
        s.poly([(x-15,154),(x,138),(x+15,154),(x,169)],'ffdf65')
    s.rect(0,-12,W,52,5,'ffd78d')
    for x in range(0,960,56):
        s.poly([(x,0),(x+26,32),(x+52,0)],'cf8059')
    s.ground('b16554','ffdc9b','c16b5c')
    for i in range(3):
        s.line([(71,423+i*9),(174,290+i*6),(786,290+i*6),(889,423+i*9)],'fff4c9',3,95)
    s.place((1,68,347,147),(0,910,326,170),(2,832,356,89),
            (6,110,393,113),(3,933,475,124),(5,37,492,143),
            (4,848,532,165),(0,69,685,211,0,1.6),(2,942,674,186,0,1.5))
    return s


BATCHES.append([feelings,body,numbers,weather,bugs,time,shapes])


if __name__ == '__main__':
    for number in sys.argv[1:] or range(1,len(BATCHES)+1):
        for build in BATCHES[int(number)-1]:
            build().finish()
