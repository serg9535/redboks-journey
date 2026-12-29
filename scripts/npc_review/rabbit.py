"""Clover. Cupped ears, brushed fleece and a tiny split muzzle."""
from math import cos, sin, pi, exp
from clay import SIDES, rgb, blend, finish, step, wash


def model(c):
    fleece = finish("Periwinkle fleece","a8b2ff",.71,.14,paint=True,grain=True)
    ear = finish("Rose velvet","ffa0bc",.69,.13,paint=True,grain=True)
    fur = wash("727aca","c0caff")
    paw = wash("7e83cd","a8b1fa")
    wisp = finish("Lilac tips","c4caff",.74,.11,grain=True)
    nose = finish("Blueberry","291635",.36)
    crown = c.pivot("Fleece",(0,0,.261))
    c.body("Round bun",.842,(.763,.67,.71),fleece,.961,-.115,fur)
    c.section("Face",crown)
    c.pivot("Expression",(0,-.661,.942))
    c.eyes(.257,.991,.107,.157,(.393,.797,.111,.071))
    c.smile(.768,.078,.064,.019)
    c.lump("Button nose",(0,c.skin(0,.881)-.008,.881),(.04,.023,.024),nose,.77,taper=.32)
    c.line("Philtrum",nose,[(0,.87),(0,.816)],.009)
    for s,side in SIDES:
        c.line("Muzzle"+side,nose,[(0,.823),(.047*s,.803),(.091*s,.814),(.118*s,.845)],
               .012,.017,[.91,1,.97,.18])
        c.patch("Cheek light"+side,c.spark,s*.39-.023,.821,.021,.014,.004,.012)
    c.patch("Soft sheen",wisp,-.382,1.267,.067,.029,.005,tilt=.046)
    c.patch("Fleck",wisp,-.486,1.166,.021,.017,.005)

    c.section("Tufts",crown)
    for i,(x,y,z,h,lean) in enumerate(((-.159,.022,1.488,.102,-.83),
                                       (-.039,0,1.493,.126,-.44),(.061,.04,1.487,.11,-.18))):
        c.lump("Cowlick "+str(i),(x,y,z),(.078,.093,h),wisp,.99,lean,-.56,
               warp=lambda x,y,z:(x-.031*(z/h)**2,y,z))
    for s,side in SIDES:
        c.section("Ears",crown)
        ear_root = c.pivot("Ear"+side,(s*.286,.005,1.363))
        # Pink is painted inside a scooped depression on the same continuous mesh.
        def cup(t,a):
            h = -cos(pi*t)
            r = sin(pi*t)**.91
            x = .202*r*cos(a)*(1+.118*h)
            z = .399*h
            d = (x/.134)**2+((z+.027)/.29)**2
            y = .126*r*sin(a)+.082*h*h+.027*h
            y += .068*max(0,1-d)**1.6*max(0,-sin(a))
            return x, y, z
        shadow, pink, light = map(rgb,("bc528d","fa80ac","ffa6bb"))
        def lining(t,a,p):
            d = (p[0]/.132)**2+((p[2]+.027)/.287)**2
            base = fur(t,a,p)
            inner = blend(blend(pink,light,step(t)),shadow,(d-.52)*1.8)
            return blend(base,inner,(1.025-d)*13 if sin(a)<0 else 0)
        c.form("Cup"+side,(s*.286,.005,1.67),ear,cup,lining,90,112)
        ear_root.rotation_euler = (.132*s,s*(.415+s*.056),.18*s)

        c.section("Paws",crown)
        c.pivot("Shoulder"+side,(s*.656,-.109,.832))
        def arm(t,a):
            u = step(t)
            r = (.087+.091*u)*sin(pi*t)**.85
            return s*(.076*sin(pi*u)-.007*u+r*cos(a)), -.295*u+r*sin(a), -.372*u
        c.form("Flipper"+side,(s*.674,-.109,.877),fleece,arm,wash("a7b3ff","888edb"))
        for j in range(2):
            c.lump(f"Paw tip {j}"+side,(s*(.649+j*.084),-.409,.57+.012*j),
                   (.063,.081,.072),fleece,paint=paw)
        c.section("Paws")
        c.pivot("Foot"+side,(s*.389,-.041,.188))
        def toes(x,y,z):
            notch = exp(-((abs(x)-.064)/.02)**2)*max(0,-y/.261)**2
            return x, y+.046*notch, z-.031*notch*max(0, z/.119)
        c.lump("Three toes"+side,(s*.393,-.096,.176),(.209,.261,.119),fleece,.838,
               taper=-.1,paint=paw,warp=toes,roll=s*.236,rows=52,sides=104)

    c.section("Tail",crown)
    c.pivot("Bobtail",(.36,.425,.576))
    def fluff(x,y,z):
        f = 1+.043*sin(25*x+9*y)*cos(28*z+6*x)+.028*cos(32*y-17*z)
        return x*f,y*f,z*f
    c.lump("Tail base",(.526,.383,.483),(.215,.173,.158),fleece,paint=paw)
    c.lump("Puff",(.737,.436,.416),(.225,.227,.211),fleece,.984,
           paint=wash("858bd9","d5daff"),warp=fluff)
