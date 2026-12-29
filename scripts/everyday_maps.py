"""Run python -B scripts/everyday_maps.py from the worktree root."""
from math import cos, sin, pi
from trail_studio import (build, MILK, GOLD, RED, BLUE, INK, WOOD, TEAL, LEAF,
                          PINK, VIOLET, SKY, PEACH)


def food(m, i):
    if i == 0:  # Strawberry layer cake on a footed plate
        m.oval(0,1,1,17,5,TEAL)
        m.box(0,10,1,6,9,TEAL,5)
        m.oval(0,17,4,26,6,SKY)
        for j,c in enumerate([GOLD,RED,MILK,GOLD,PINK]):
            m.box(0,22+j*5,9,21,4,c,3)
        m.oval(0,45,11,22,6,MILK)
        for x in range(-18,20,6):
            m.oval(x,42,16,3.8,5+(x%4),MILK)
        for x in (-10,6):
            m.oval(x,53,14,7,8,RED,15,taper=-.34)
            m.oval(x+2,60,15,6,2,LEAF,13)
    elif i == 1:  # Glass milk bottle with paper collar
        m.box(0,18,0,15,21,'d7f6ff',12)
        m.oval(0,34,0,15,16,MILK,taper=.32)
        m.box(0,47,2,9,9,MILK,5)
        m.box(0,55,7,12,5,RED,3)
        m.box(0,18,14,15,10,BLUE,5)
        m.disc(0,18,19,7,MILK)
        m.oval(-10,30,15,1.8,6,'ffffff',-8)
    elif i == 2:
        m.box(0,15,0,20,17,WOOD,5)
        m.box(0,17,4,17,13,'633328')
        for x,y,a in [(-12,39,14),(12,39,-13),(0,45,0)]:
            for d in (-1,1):
                m.oval(x+d*5,y+7,6,4,10,LEAF,-d*32)
            m.oval(x,y-10,9,9,17,'ff8026',a,-.54)
            m.oval(x-3,y-4,17,4,1.3,PEACH)
        for y in (4,16):
            m.box(0,y,22,22,5,'d89147')
            for x in (-17,17):
                m.disc(x,y,24,1.6,WOOD)
    elif i == 3:
        for x,y,a in [(-9,27,19),(10,27,-16),(0,34,1)]:
            m.oval(x,y,3 if x==0 else 0,9,28,'df8235',a)
            for k in (-9,0,9):
                m.oval(x-k*a/60,y+k,10,6,2,'ffe19b',28)
        basket(m)
    elif i == 4:
        for x in (-11,10):
            m.oval(x,14,1,11,17,MILK,-x,-.21)
        basket(m)
    elif i == 5:
        for x,z in [(-9,0),(8,12)]:
            m.oval(x,14,z,14,15,RED,taper=.18)
            m.rod(x,26,x+3,33,z+3,2,WOOD)
            m.oval(x-5,31,z+6,7,3,LEAF,-21)
            m.oval(x-6,20,z+13,2,4,MILK,-28)
    elif i == 6:
        m.box(0,12,1,14,15,'bf2450',7)
        m.box(0,27,7,16,4,MILK)
        for x in range(-12,13,8):
            m.box(x,27,10,2,4,RED)
        m.disc(0,12,9,9,MILK)
        m.heart(0,12,12,5,PINK)
    else:
        for j in range(3):
            m.arc(0,28,j*6,20-j*4,25-j*4,4,GOLD,186,344)
        m.oval(-19,26,9,4,6,WOOD)


def basket(m):
    for j in range(3):
        m.box(0,2+j*6,23,17+2*j,4,'efac49',4)
    for x in (-12,12):
        m.box(x,8,27,2,10,WOOD)


def home(m, i):
    if i == 0:
        m.oval(0,1,0,17,5,WOOD)
        m.box(0,23,0,3,24,GOLD)
        m.disc(0,32,1,8,MILK)
        m.oval(0,46,3,20,16,'ff9846',taper=.45)
        m.oval(0,36,8,21,5,GOLD)
        m.oval(0,36,12,16,3,MILK)
        m.rod(12,36,12,24,1,1,WOOD)
        m.disc(12,23,2,3,RED)
    elif i in (1,5):
        for j in range(5 if i==1 else 3):
            x = (j%3-1)*3
            c = [TEAL,RED,GOLD,VIOLET,BLUE][j]
            m.box(x,j*11+4,0,20,6,c,3)
            m.box(x+3,j*11+4,4,17,3.2,MILK)
            m.box(x-13,j*11+4,6,2,6,c)
    elif i == 2:
        for x in (-15,15):
            m.box(x,23,0,3,26,WOOD)
            m.disc(x,50,0,5,GOLD)
        m.box(0,41,3,17,8,TEAL,5)
        m.heart(0,42,8,5,MILK)
        m.box(0,18,6,22,8,'e69348',5)
        for x in (-18,18):
            m.box(x,6,10,3,9,WOOD)
    elif i == 3:  # Dollhouse bay window
        m.box(0,21,0,19,24,'ffc078',5)
        m.box(0,23,5,15,17,BLUE)
        for x in (-7,7):
            for y in (16,31):
                m.box(x,y,8,6,6,SKY if x>0 else MILK)
            m.rod(x*3,40,0,58,8,4,RED)
        m.box(0,4,9,23,5,WOOD)
        for x in (-13,0,13):
            m.flower(x,9,14,6,PINK)
    elif i == 4:
        m.arc(15,18,0,10,10,3,TEAL)
        m.oval(-3,1,1,22,5,MILK)
        m.oval(-4,17,2,17,16,TEAL,taper=-.24)
        m.oval(-4,28,12,16,6,MILK)
        m.oval(-4,28,16,13,4,WOOD)
        m.flower(-4,15,19,6,MILK)
    elif i == 6:
        m.box(0,14,0,21,16,RED,6)
        for x in (-10,10):
            m.oval(x,24,8,10,6,MILK)
        m.box(0,9,13,22,10,BLUE,5)
        m.box(0,16,19,22,3,SKY)
        m.box(0,1,21,24,4,WOOD)
    else:
        m.box(0,14,0,20,16,VIOLET,6,9)
        m.box(0,14,7,18,14,PINK,7,9)
        m.flower(0,14,15,10,MILK)


def wheel(m, x, y, z=10):
    m.disc(x,y,z,7,INK,4)
    m.disc(x,y,z+4,3.5,MILK)


def transport(m, i):
    if i == 0:
        m.box(0,23,0,3,26,INK)
        m.box(0,39,3,12,23,INK,6)
        for j,c in enumerate(['4dec8d',GOLD,RED]):
            m.disc(0,25+14*j,9,6,c,4)
        m.box(0,1,4,11,4,'738090')
    elif i in (1,4):
        # Double decker and a single-deck shuttle
        h = 47 if i==1 else 29
        m.box(0,h/2+5,0,21,h/2,RED if i==1 else GOLD,6)
        for y in range(21,h,18):
            for x in (-12,0,12):
                m.box(x,y,7,5,7,INK)
                m.box(x,y+1,9,4,5,SKY)
        for x in (-13,13):
            wheel(m,x,5)
        m.box(19,12,9,2,3,MILK)
    elif i == 2:
        m.box(0,24,0,4,27,WOOD)
        for a in (41,-41):
            m.box(0,40,5,25,5,MILK,2,a)
            for d in (-1,1):
                m.box(d*14,40+d*(12 if a>0 else -12),8,6,5,RED,1,a)
        m.disc(0,40,12,5,INK)
        m.box(0,12,5,11,5,GOLD)
    elif i == 3:
        m.box(-10,29,1,12,19,TEAL,4)
        m.box(-10,36,6,7,8,SKY)
        m.box(-10,50,6,15,4,INK)
        m.box(11,28,1,5,11,INK)
        m.box(11,39,5,8,3,GOLD)
        m.box(9,18,7,15,10,RED,6)
        m.box(0,11,13,26,4,GOLD)
        for x in (-15,0,15):
            wheel(m,x,5,17)
    elif i == 5:
        m.oval(0,19,0,15,14,BLUE)
        m.oval(0,19,14,12,11,SKY)
        m.box(0,24,17,1.5,8,BLUE)
        m.box(0,11,17,24,8,BLUE,6)
        for x in (-14,14):
            wheel(m,x,4,23)
        m.disc(21,13,24,3,MILK)
    elif i == 6:
        m.oval(0,16,0,12,20,'ff7429',taper=.6)
        m.box(0,15,12,11,4,MILK)
        m.box(0,1,13,19,4,'ef6428')
    else:
        m.rod(0,5,0,34,0,1.6,WOOD)
        for d in (-1,1):
            m.oval(9*d,21,2,9,14,MILK if d<0 else RED,d*24,.5)
        m.oval(0,7,14,23,9,TEAL)
        m.box(0,12,20,24,2,MILK)


def toys(m, i):
    if i == 0:
        for x,y,c in [(-12,39,RED),(11,43,BLUE),(0,48,GOLD)]:
            z = 12 if x==0 else 0
            m.rod(0,0,x,y,z-4,1,MILK)
            m.oval(x,y,z,13,16,c,taper=-.17)
            m.oval(x-5,y+6,z+12,2,4,MILK,-26)
        m.heart(0,7,10,6,PINK)
    elif i == 1:
        for j,c in enumerate([RED,GOLD,TEAL,BLUE,VIOLET]):
            m.oval(0,4+10*j,0,24-j*3,8,c)
        m.disc(0,55,1,7,RED,6)
    elif i in (2,4):
        for x,y,c in ([(-12,10,TEAL),(12,10,GOLD),(0,35,RED)] if i==2 else [(0,13,BLUE)]):
            m.box(x,y,0,12,12,c,3)
            m.box(x,y,4,9,9,MILK)
            if x:
                m.disc(x,y,7,6,c)
            else:
                m.heart(x,y,7,6,c)
    elif i == 3:
        for x in (-12,12):
            m.disc(x,50,0,9,WOOD,6)
            m.disc(x,50,7,5,PEACH)
            m.oval(x,20,1,7,12,WOOD,x*3)
            m.disc(x,5,12,9,WOOD,7)
        m.oval(0,17,0,14,16,'cf7639')
        m.disc(0,40,5,18,'da8844',13)
        m.oval(0,34,17,10,8,MILK)
        m.oval(0,37,25,5,3,INK)
        for x in (-8,8):
            m.disc(x,44,19,2.4,INK)
    elif i == 5:
        m.box(0,13,1,19,13,RED)
        for j in range(5):
            m.box(j*7-14,13,4,1.5,12,MILK,1.5,(-1)**j*18)
        for y in (1,25):
            m.box(0,y,7,21,3,BLUE)
        m.oval(0,27,10,21,5,GOLD)
    elif i == 6:
        m.disc(0,16,0,18,RED,15)
        m.oval(-2,17,14,17,6,MILK,33)
        m.oval(-2,17,17,17,3,BLUE,33)
        m.oval(-8,26,16,4,2,MILK,35)
    else:
        for x in (-12,12):
            m.box(x,8,2,8,9,TEAL)
        m.box(0,21,0,17,11,TEAL)
        m.disc(0,31,2,6,TEAL)
        m.disc(0,12,4,7,GOLD)


def clothes(m, i):
    if i == 0:  # Mannequin in a flared skirt
        m.oval(0,1,0,17,4,WOOD)
        m.box(0,28,0,3,27,WOOD)
        m.disc(0,56,1,5,GOLD)
        m.box(0,43,2,12,10,PINK,7)
        m.oval(0,24,2,20,16,RED,taper=.49)
        m.box(0,34,13,12,3,MILK)
        m.flower(5,35,16,5,GOLD)
    elif i in (1,4):
        h = 50 if i==1 else 28
        for d in (-1,1):
            m.box(d*17,h-9,0,7,12,BLUE,4,32*d)
        m.box(0,h/2,4,15,h/2+2,BLUE,5)
        m.oval(0,h,10,9,5,MILK)
        m.box(0,h/2,10,1.3,h/2-2,SKY)
        for y in range(6,h-4,10):
            m.disc(3,y,13,2,GOLD)
    elif i == 2:
        for d in (-1,1):
            m.box(10*d,23,0,9,24,VIOLET,6,6*d)
            m.box(12*d,3,7,10,4,PINK)
        m.box(0,44,6,18,11,VIOLET,4)
        m.box(0,51,11,18,3,GOLD)
        m.box(0,51,15,4,4,WOOD)
    elif i == 3:
        m.box(0,26,0,15,22,TEAL,8)
        for y in (3,49):
            m.oval(0,y,14,20,6,'e39847')
        for j in range(8):
            m.box(0,10+j*4,11,16,2.4,TEAL if j%2 else '4fc6bc',2,5-j)
        m.oval(0,50,19,8,3,WOOD)
    elif i == 5:
        m.oval(0,7,0,25,8,'b46233')
        m.box(0,18,1,15,14,'ea924c',9)
        m.box(0,12,11,16,4,RED)
        m.flower(11,14,16,7,MILK)
    elif i == 6:
        for x,c in [(-10,TEAL),(9,RED)]:
            m.box(x,19,0,7,15,c,4)
            m.box(x,31,5,8,4,MILK)
            m.oval(x-4,6,2,12,8,c)
            m.disc(x-11,6,9,6,MILK)
    else:
        m.disc(0,15,0,17,PINK,5)
        m.arc(0,15,5,13,13,1.7,MILK)
        for x in (-4,4):
            for y in (11,19):
                m.disc(x,y,6,2.7,'833761')


def actions(m, i):
    if i == 0:  # Jump hurdle
        for x in (-19,19):
            m.box(x,22,0,3,25,TEAL)
            m.box(x,0,3,8,3,INK)
        m.box(0,41,4,26,6,MILK)
        for x in range(-20,25,10):
            m.box(x,41,7,3,6,RED,1,-17)
    elif i == 1:
        for x in (-19,19):
            m.rod(x,1,x,54,0,2,WOOD)
            m.disc(x,55,1,4,GOLD)
        for j in range(3):
            for k in range(6):
                m.box(6*k-15,34+j*6,2,3.2,3.2,INK if (j+k)%2 else MILK,1)
    elif i == 2:
        m.box(0,26,0,7,27,TEAL,5)
        m.box(0,2,6,16,5,INK)
        m.disc(0,40,7,20,GOLD,6)
        m.disc(0,40,14,16,MILK)
        # Runner
        m.disc(5,51,17,3,TEAL)
        for a,b,c,d in [(3,45,-3,38),(-8,41,-3,46),(-3,46,7,41),(7,41,11,45),
                        (-3,38,5,37),(5,37,3,30),(-3,38,-8,33),(-8,33,-12,34)]:
            m.rod(a,b,c,d,18,1.9,TEAL)
    elif i == 3:
        m.rod(0,19,0,51,0,4,WOOD)
        m.box(0,46,3,16,10,RED,6)
        m.box(0,50,9,15,2,MILK)
        for j in range(3):
            m.oval(0,3+j*9,8,20-j*2,7,[BLUE,TEAL,GOLD][j])
    elif i == 4:
        for x in (-18,18):
            m.box(x,7,1,3,10,WOOD)
        for y in (12,23,31):
            m.box(0,y,6,24,4,'ec8141')
    elif i == 5:
        m.box(-10,15,1,10,13,BLUE,5)
        m.oval(2,10,4,22,10,BLUE, -9)
        m.box(1,2,15,23,4,MILK)
        for x in (-8,-1,6):
            m.box(x,15,15,1.7,5,GOLD,1,33)
    elif i == 6:
        for x in (-15,15):
            m.box(x,5,0,4,8,INK)
        m.oval(0,15,1,25,10,TEAL)
        m.oval(0,19,10,24,9,GOLD)
        m.oval(0,19,17,18,6,INK)
    else:
        m.box(0,16,0,22,3,INK)
        for x in (-17,17):
            m.box(x,16,4,6,13,VIOLET,5)
            m.box(x,16,9,2,13,PINK)


def family(m, i):
    if i == 0:  # Branches with heart-shaped leaves
        m.rod(0,0,0,40,0,5,WOOD)
        for d in (-1,1):
            m.rod(0,14,d*14,32,1,3,WOOD)
            m.heart(d*13,36,3,13,LEAF)
        m.heart(0,48,9,15,'39b47a')
        m.heart(0,46,24,8,PINK)
    elif i in (1,4):  # Nesting dolls
        h = 39 if i==1 else 23
        c = RED if i==1 else TEAL
        m.oval(0,h*.5,0,h*.5,h*.6,c,taper=.28)
        m.disc(0,h,.5,h*.49,c,h*.41)
        m.disc(0,h,h*.4,h*.36,MILK,5)
        m.oval(0,h*1.22,h*.4+5,h*.29,h*.1,WOOD)
        for d in (-1,1):
            m.disc(d*h*.14,h,h*.4+6,h*.056,INK)
        m.arc(0,h*.91,h*.4+6,h*.1,h*.07,.95,RED,190,350)
        m.flower(0,h*.4,h*.54,h*.23,MILK)
    elif i == 2:
        for x in (-16,16):
            m.rod(x,1,x,43,0,2,WOOD)
            m.rod(x*1.35,40,0,55,4,4,'cb5538')
        m.box(0,27,3,17,15,'ffb858',4)
        m.disc(0,30,8,9,'703b32')
        m.heart(0,28,12,6,RED)
        m.box(0,11,9,22,4,WOOD)
    elif i == 3:
        m.box(0,26,0,22,27,WOOD,6)
        m.box(0,27,6,18,22,MILK)
        for x,y,c in [(-8,37,TEAL),(8,37,RED),(0,21,GOLD)]:
            m.oval(x,y-8,9,8,7,c)
            m.disc(x,y,16,6,'a95431' if x<0 else PEACH,5)
        m.heart(0,9,18,7,RED)
    elif i == 5:
        m.arc(0,14,0,20,17,3,WOOD,190,350)
        m.oval(0,16,2,21,11,TEAL)
        m.oval(-12,24,7,9,8,MILK)
        m.box(0,17,15,24,4,'ffc36b')
        m.heart(0,15,18,7,RED)
    elif i == 6:
        m.arc(0,16,0,10,13,4,TEAL)
        m.disc(0,27,7,10,GOLD,7)
        m.box(0,27,14,10,2,RED)
    else:
        m.oval(0,8,0,22,10,WOOD)
        for x in (-10,0,10):
            m.oval(x,18-abs(x)*.3,1,7,10,SKY,taper=.12)
        for j in range(3):
            m.oval(0,2+j*4,12,18+j*2,3,'d7954c')


if __name__ == '__main__':
    build([
        (food, 'Orchard bakery', 'checks', '90402e'),
        (home, 'Lamplight lane', 'grain', '85452e'),
        (transport, 'Little junction', 'tracks', '2b516e'),
        (toys, 'Balloon parade', 'dots', '75459d'),
        (clothes, 'Ribbon mill', 'stitches', '922b66'),
        (actions, 'Field day', 'steps', '356347'),
        (family, 'Nesting grove', 'rings', '8a4345'),
    ], 'biomes-p8')
