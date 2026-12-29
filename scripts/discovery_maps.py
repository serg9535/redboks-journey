"""Run python -B scripts/discovery_maps.py from the worktree root."""
from math import sin, cos, pi
from trail_studio import (build, MILK, GOLD, RED, BLUE, INK, WOOD, TEAL, LEAF,
                          PINK, VIOLET, SKY, PEACH)


def feelings(m, i):
    # The theatre garden. Petal masks are planted along the upper banks.
    tall = i < 4
    y = 38 if tall else 16
    if tall:
        m.box(0,14,0,3,17,'418343')
        for d in (-1,1):
            m.oval(10*d,9,0,6,13,LEAF,-55*d)
        for j in range(9):
            a = 2*pi*j/9
            m.disc(17*cos(a),y+17*sin(a),0,7,[PINK,BLUE,RED,VIOLET][i],5)
    if i == 7:
        m.heart(0,16,1,18,'f24b60')
        m.oval(-10,24,16,4,2,MILK,43)
        return
    m.disc(0,y,5,17,[GOLD,SKY,'ff8754','d3a9ff','b6cbff',PEACH,PINK][i],8)
    for d in (-1,1):
        if i==4:
            m.arc(7*d,y+4,14,4,3,1.3,INK,190,350)
        elif i==6:
            m.heart(7*d,y+4,14,5,RED)
        else:
            m.oval(7*d,y+4,14,2.4,3.8,INK)
        if i in (1,2):
            m.rod(d*3,y+9,d*10,y+(12 if i==2 else 7),14,1.6,INK)
        m.oval(d*11,y-3,13,3,2,'fa8070')
    if i in (0,6):
        m.arc(0,y-3,14,7,6,1.7,INK,190,350)
    elif i in (1,2):
        m.arc(0,y-10,14,6,4,1.6,INK,10,170)
        if i==1:
            m.oval(11,y-5,16,3,5,BLUE,taper=.4)
    else:
        m.oval(0,y-6,14,5 if i==5 else 3,5,INK)
        if i==5:
            m.oval(0,y-9,19,4,2,RED)


def body(m, i):
    # A tailor's articulated drawing doll, handprint, earphones and shoes.
    if i == 0:
        for d in (-1,1):
            m.rod(d*5,18,d*8,3,1,4,PEACH)
            m.oval(d*9,1,5,7,4,RED)
            m.rod(d*9,32,d*17,26+10*d,0,4,GOLD)
            m.disc(d*18,25+11*d,5,6,PEACH,5)
        m.box(0,26,2,11,12,TEAL,6)
        m.disc(0,48,2,13,PEACH,11)
        for d in (-1,1):
            m.disc(d*5,50,14,2,INK)
        m.arc(0,46,14,4,3,1,WOOD,185,355)
    elif i in (1,5):
        h = 22 if i==1 else 12
        if i==1:
            m.box(0,25,0,22,27,BLUE,5)
        for j,length in enumerate([20,25,22,16]):
            m.rod(-10+j*7,h+4,-13+j*9,h+length*(1 if i==1 else .74),8,3.6,MILK)
        m.rod(-8,h,-20,h+9,9,4,MILK)
        m.oval(0,h,10,14,13,MILK)
        m.heart(0,h,24,7,PINK)
    elif i == 2:
        m.arc(0,30,0,19,23,4,INK,0,180)
        for d in (-1,1):
            m.oval(d*19,21,5,7,15,RED)
            m.oval(d*15,21,9,6,14,GOLD)
            m.oval(d*12,21,14,4,11,INK)
        m.box(0,2,0,20,5,WOOD)
        m.box(0,18,0,3,16,WOOD)
    elif i == 3:
        # Mirror with turned stand and a glint across the glass
        m.oval(0,1,0,18,5,WOOD)
        m.box(0,12,0,4,12,WOOD)
        m.oval(0,36,1,21,25,GOLD,depth=7)
        m.oval(0,36,8,17,21,SKY,depth=4)
        for x in (-7,0):
            m.box(x,40,12,1.8,10,MILK,1.8,-33)
    elif i == 4:
        for d in (-1,1):
            m.arc(d*13,14,3,10,10,3,INK)
            m.disc(d*13,14,1,9,SKY)
            m.oval(d*13-3,17,5,2,4,MILK,-26)
        m.box(0,15,5,4,2,INK)
    elif i == 6:
        m.oval(0,11,0,12,16,TEAL,13)
        for j,r in enumerate([5,4,3.5,3,2.5]):
            m.disc(-10+6*j,31-j*j*.45,2,r,TEAL)
    else:
        m.box(0,13,0,20,15,BLUE,7)
        m.oval(0,15,8,17,10,INK,depth=3)
        m.oval(0,14,12,15,8,MILK,depth=3)
        m.disc(0,14,15,7,TEAL)
        m.disc(0,14,18,4,INK)
        m.disc(-2,17,21,2,MILK)


def numbers(m, i):
    if i in (0,1):
        # Five beads on each wire, with a different split in each row.
        for x in (-22,22):
            m.box(x,25,0,3,27,WOOD)
        for y in (1,51):
            m.box(0,y,1,25,3,PEACH)
        for j in range(3):
            y = j*14+12
            m.box(0,y,2,21,1.5,MILK)
            for k in range(5):
                x = k*6-16+(8 if k>=1+j+i else 0)
                m.oval(x,y,5,3,5,[RED,GOLD,TEAL][(j+i)%3])
    elif i in (2,3):
        for j,num in enumerate([1+i%2,3+i%2,5+i%2]):
            die(m,(-1)**j*6,7+18*j,9,[RED,TEAL,GOLD][(i+j)%3],num)
    elif i in (4,5):
        die(m,0,15,17,BLUE if i==4 else VIOLET,1 if i==4 else 5)
    elif i==6:
        for k in range(3):
            m.box(15*k-15,4+5*k,0,7,7+k*5,[RED,TEAL,GOLD][k])
            for j in range(k+1):
                m.disc(15*k-15,4+j*9,3,3,MILK)
    else:
        m.box(0,15,0,11,18,INK,3)
        m.box(0,15,4,11,1,MILK)
        for x,y in [(-5,21),(5,28),(-5,3),(5,11),(0,7)]:
            m.disc(x,y,5,2.6,MILK)


def die(m,x,y,r,color,n):
    m.box(x,y,0,r,r,color,3)
    pips = [(0,0)] if n%2 else []
    if n>=2:
        pips.extend([(-1,1),(1,-1)])
    if n>=4:
        pips.extend([(-1,-1),(1,1)])
    if n==6:
        pips.extend([(-1,0),(1,0)])
    for a,b in pips:
        m.disc(x+a*r*.53,y+b*r*.53,4,r*.18,MILK)


def weather(m, i):
    if i == 0:
        m.box(0,26,0,2,29,WOOD)
        m.box(0,1,3,14,4,WOOD)
        for j in range(10):
            a = pi*j/5
            m.rod(17*cos(a),36+17*sin(a),23*cos(a),36+23*sin(a),2,2.6,GOLD)
        m.disc(0,36,4,15,'ffab27',10)
        m.disc(0,36,14,11,'ffdf4a',4)
    elif i in (1,2,4):
        y = 39 if i!=4 else 10
        if i==1:
            for x in (-14,0,14):
                m.oval(x,12+abs(x)*.5,0,5,10,BLUE,-15,.55)
        elif i==2:
            for x,v,u,w in [(6,36,-8,18),(-8,18,5,19),(5,19,-6,2)]:
                m.rod(x,v,u,w,0,4,GOLD)
        for j,(x,v,r) in enumerate([(-13,2,11),(0,8,14),(14,3,11),(0,0,12)]):
            m.disc(x,y+v,j*5,r,MILK if i!=2 else 'b2bcde',r*.8)
    elif i == 3:
        m.box(-19,25,0,2,28,WOOD)
        m.disc(-19,55,1,5,GOLD)
        for j in range(6):
            m.box(-13+6*j,43-j,3,4,12-j,RED if j%2==0 else MILK,2)
        m.box(-19,1,2,9,4,INK)
    elif i == 5:
        for j,c in enumerate([RED,GOLD,LEAF,BLUE,VIOLET]):
            m.arc(0,3,j,23-4*j,29-4*j,3,c,0,180)
    elif i == 6:
        m.arc(-5,6,1,5,5,2,WOOD,175,360)
        m.box(0,18,1,2,13,WOOD)
        for x in (-13,13,0):
            m.oval(x,23,3 if x else 13,10,10 if x else 13,RED if x else PINK,taper=.38)
    else:
        for x,y,r in [(13,24,8),(1,8,6)]:
            m.arc(x,y,0,r,r,2.5,MILK,-90,185)
            m.box(x-12,y-r,0,13,2.5,MILK)


def bugs(m, i):
    if i == 0:
        for x,y in [(-12,33),(10,46)]:
            m.rod(0,0,x,y,0,2,'519538')
            m.flower(x,y,5,14,MILK if x<0 else PINK)
        m.oval(9,12,6,6,12,LEAF,-58)
    elif i == 1:
        m.box(0,25,0,3,28,WOOD)
        for j in range(5):
            m.oval(0,21+j*7,4,22-j*j*.72,7,GOLD if j%2 else 'ed8929')
        m.disc(0,28,13,7,WOOD)
        m.disc(0,27,17,5,INK)
        m.arc(0,53,0,5,6,2,WOOD,0,180)
    elif i==2:
        for d in (-1,1):
            m.rod(0,2,d*16,44,0,2,'368349')
            m.oval(13*d,29,3,9,25,'9ddc33',-24*d,.22)
            m.oval(13*d,29,12,1.3,18,'e0ff68',-24*d)
        m.oval(0,34,8,7,22,MILK)
        for y in range(19,50,6):
            m.oval(0,y,15,7,1.5,'ffcd69',14)
    elif i == 3:
        for x,y,a in [(-12,31,17),(12,42,-10)]:
            m.rod(0,0,x,y,1,2,LEAF)
            m.oval(x,y,5,7,17,WOOD,a)
            m.oval(x-3,y+3,11,2,10,PEACH,a)
        m.oval(4,12,5,6,17,LEAF,-40)
    elif i == 4:
        m.oval(0,14,0,18,16,INK)
        for d in (-1,1):
            m.oval(9*d,12,14,10,14,RED,12*d)
            for y in (8,18):
                m.disc(11*d,y,25,3,INK)
        m.disc(0,26,13,9,INK,7)
        for d in (-1,1):
            m.disc(4*d,29,20,2,MILK)
    elif i==5:
        for j in range(5):
            m.disc(-18+j*9,8+5*sin(j*1.6)+j*2,j*4,8,LEAF if j%2 else 'b9e63e',7)
        m.disc(21,19,24,2.4,INK)
        m.rod(19,23,22,32,14,1.5,WOOD)
        m.disc(22,32,15,3,GOLD)
    elif i==6:
        m.oval(0,10,0,22,9,'62bf4a',17)
        m.oval(0,10,9,20,1,'cdff8a',17)
        m.disc(5,20,12,8,SKY,7)
        m.disc(3,24,19,2,MILK)
    else:
        for d in (-1,1):
            m.oval(12*d,23,0,12,8,GOLD,d*42)
            m.oval(9*d,9,0,9,7,'e76638',-d*42)
            m.disc(16*d,27,9,4,MILK)
            m.rod(0,24,6*d,32,4,1,INK)
        m.oval(0,16,6,4,13,INK)


def dial(m,y,r):
    m.disc(0,y,6,r,WOOD,5)
    m.disc(0,y,12,r*.88,MILK)
    for j in range(4):
        m.disc(r*.7*cos(j*pi/2),y+r*.7*sin(j*pi/2),15,1.3,WOOD)
    m.rod(0,y,-.4*r,y+.31*r,16,1.6,INK)
    m.rod(0,y,.38*r,y+.51*r,16,1.5,INK)
    m.disc(0,y,19,2,RED)


def time(m, i):
    if i==0:
        m.box(0,22,0,14,25,WOOD)
        m.box(0,16,4,10,14,INK)
        m.rod(0,24,2,9,7,1.5,GOLD)
        m.disc(2,9,9,6,GOLD,4)
        for y in (1,55):
            m.box(0,y,6,19,4,'de853b')
        dial(m,39,17)
    elif i in (1,5):
        h = 50 if i==1 else 28
        for y in (1,h+1):
            m.box(0,y,8,19,4,WOOD)
        for d in (-1,1):
            m.box(16*d,h/2,1,2,h/2,GOLD)
            m.oval(0,h/2+d*h*.22,0,13,h*.27,SKY,taper=-.5*d)
        m.oval(0,h*.22,13,11,h*.16,GOLD,taper=.42)
        m.box(0,h*.53,14,1,h*.22,GOLD)
        m.oval(0,h*.71,12,10,h*.13,GOLD,taper=-.6)
    elif i==2:
        m.box(0,23,0,20,25,MILK,4)
        m.box(0,43,5,20,8,RED)
        for x in (-12,12):
            m.box(x,51,9,3,7,INK)
        for j in range(3):
            for x in (-11,0,11):
                m.box(x,8+j*10,6,4,3.5,BLUE if x<11 else PINK)
    elif i==3:
        m.box(0,25,0,10,28,'de593e',6)
        for y in (5,45,51):
            m.box(0,y,6,10,2,GOLD)
        dial(m,25,18)
    elif i==4:
        for x in (-12,12):
            m.oval(x,30,0,11,6,RED,-x*2)
            m.box(x,3,0,3,6,WOOD,3,-x*2)
        dial(m,16,17)
    elif i==6:
        m.disc(0,15,0,15,GOLD,8)
        for j in range(3):
            m.oval(0,1+j*5,10,22-j*2,4,TEAL if j%2 else BLUE)
    else:
        m.arc(-3,19,0,15,16,5,GOLD,105,317)
        m.disc(10,24,5,4,MILK)
        m.disc(17,15,5,2,MILK)


def shapes(m, i):
    if i==0:
        m.box(0,20,0,18,22,BLUE)
        for d in (-1,1):
            m.rod(d*21,38,0,57,6,4,GOLD)
        m.box(0,40,5,21,3,GOLD)
        m.disc(0,20,5,12,SKY)
        m.disc(0,20,9,8,TEAL)
    elif i==1:
        for j,(r,c) in enumerate([(16,RED),(13,GOLD),(9,TEAL)]):
            m.box(0,11+j*19,0,r,r,c,3,45 if j else 0)
    elif i==2:
        m.box(0,15,0,3,18,TEAL)
        m.box(0,1,1,15,4,BLUE)
        for j in range(5):
            a = pi*(.5+.4*j)
            m.oval(10*cos(a),37+10*sin(a),4,9,15,GOLD,72*j,.55)
        m.disc(0,37,14,9,'ff9a34')
    elif i==3:
        for j,c in enumerate([RED,TEAL,GOLD]):
            m.disc(0,8+19*j,0,11,c,9)
            m.disc(0,8+19*j,10,5,MILK)
    elif i==4:
        m.heart(0,15,0,19,RED)
        m.heart(0,16,18,10,PINK)
    elif i==5:
        m.rod(-18,3,18,3,1,4,BLUE)
        for d in (-1,1):
            m.rod(18*d,3,0,32,1,4,BLUE)
    elif i==6:
        m.box(0,15,0,17,17,VIOLET,4)
        m.box(0,15,5,12,12,MILK)
        m.box(0,15,9,8,8,TEAL)
    else:
        for j,c in enumerate([BLUE,GOLD,RED]):
            m.box(0,3+10*j,0,22,5,c,2,(-1)**j*6)


if __name__ == '__main__':
    build([
        (feelings, 'Theatre garden', 'dots', '82295c'),
        (body, 'Mirror workshop', 'steps', '275572'),
        (numbers, 'Counting house', 'tracks', '2b467c'),
        (weather, 'Cloud lookout', 'rings', '4063a0'),
        (bugs, 'Cattail pond', 'grain', '386529'),
        (time, 'Pendulum court', 'stitches', '594183'),
        (shapes, 'Mosaic hall', 'checks', '963e2f'),
    ], 'biomes-p9')
