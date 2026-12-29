"""Zhuzha. Pollen brushes, honey-coloured feelers and folded ice-blue wings."""
from math import sin, cos, pi
from clay import SIDES, finish, rgb, blend, step, wash


def model(c):
    soot = finish("Soft graphite","39373b",.55,.18,paint=True,grain=True)
    nectar = finish("Golden down","ffbf12",.49,.18,paint=True,grain=True)
    toast = finish("Burnished honey","96541f",.41)
    plume = finish("Silk","9fe7fb",.36,.21,paint=True)
    gold = wash("ea7807","ffe431")
    cream = finish("Vanilla","fff2c9",.51)
    shine = finish("Lemon","fff385",.41, glow=.2)
    graphite = c.pivot("Thorax",(0,0,.487))
    skin = c.body("Bumble",.832,(.593,.528,.567),soot,.921,0,wash("3c3438","535142"))
    c.section("Mask",graphite)
    c.pivot("Face",(0,-.52,.887))
    for s,side in SIDES:
        c.patch("Buttercream"+side,cream,s*.409,.862,.161,.102,.017,tilt=s*.006,
                profile=lambda u,v:(u,v*(1+.18*u*s)))
        c.patch("Ivory rim"+side,c.white,s*.25,1.012,.151,.172,.022)
    c.eyes(.225,.982,.087,.114,None,setback=.022)
    for s,side in SIDES:
        c.patch("Blush"+side,c.rose,s*.354,.859,.067,.034,.01,.019)
    c.smile(.839,.126,.047,.039)
    for i,(x,z,r) in enumerate(((-.215,1.267,.046),(-.307,1.216,.015),(-.122,1.238,.012))):
        c.patch(f"Honey spot {i}",shine,x,z,r,r*.79,.004,tilt=.34*r)

    for s,side in SIDES:
        c.section("Feelers",graphite)
        c.pivot("Feeler"+side,(s*.05,-.048,1.353))
        c.stroke("Stem"+side,toast,[(s*.043,-.055,1.346),(s*.121,-.081,1.524),
                 (s*.411,-.073,1.848),(s*.582,-.058,1.942)],.021,[.91,1,.75,.66])
        c.lump("Pollen bead"+side,(s*.591,-.058,1.948),(.061,.062,.066),nectar,.85,paint=gold)
        def vane(t,a):
            u = step(t)
            r = sin(pi*t)**1.39
            v = r*cos(a)
            return s*(.352*u+.094*v+.029*sin(pi*u)), -.026*sin(pi*u)+.094*r*sin(a), .423*u-.081*v
        umber, yellow, pale = map(rgb,("341f1c","ffc007","fff06e"))
        def marking(t,a,p):
            u = step(t)
            v = cos(a)
            d = ((u-.358)/.162)**2+(v/.418)**2
            color = blend(yellow, pale, u*u+.16*v)
            color = blend(color, umber, (1.11-d)*4)
            dot = ((u-.413)/.042)**2+((v+.09)/.16)**2
            return blend(color, pale, (1.18-dot)*3)
        c.form("Honey paddle"+side,(s*.091,-.064,1.47),nectar,vane,marking,128,112)
        c.section("Wings",graphite)
        pivot = c.pivot("Wing"+side,(s*.422,.176,.902))
        # Tapered wing root. Two swept veins and a pale edge on both faces.
        def feather(t,a):
            u = step(t)
            r = sin(pi*t)**1.03*(.71+.55*u)
            v = r*cos(a)
            return s*(.388*u+.176*v+.036*sin(pi*u)), .201*u+.067*r*sin(a)+.045*v*v, .612*u-.092*v
        aqua, sky, snow, vein = map(rgb,("46bddd","a0f4fc","f7ffff","358aba"))
        def veins(t,a,p):
            u,v = step(t), cos(a)
            base = blend(aqua,sky,u*2)
            line = min(abs(v-.11+.28*u)*16,abs(v+.11-.28*u+1.79*(u-.35))*12 if .35<u<.71 else 3)
            color = blend(base,vein,(1.17-line)*min(1,(.78-u)*6))
            color = blend(color,snow, (u-.48)*1.7)
            return blend(color,snow,(abs(v)-.85)*5)
        c.form("Frost wing"+side,(s*.422,.176,.902),plume,feather,veins,116,176)
        pivot.rotation_euler.z = s*.042

        c.section("Pollen brushes",graphite)
        c.pivot("Arm"+side,(s*.489,-.091,.794))
        def brush(t,a):
            u = step(t)
            r = (.122+.119*u)*sin(pi*t)**1.05
            return s*(.192*u+.047*sin(pi*u)+r*cos(a)), -.132*u+r*sin(a), -.461*u+.045*cos(a)*sin(pi*t)
        c.form("Golden brush"+side,(s*.49,-.091,.819),nectar,brush,wash("ffe935","f69600"))
        c.lump("Thumb"+side,(s*.579,-.313,.53),(.076,.079,.095),nectar,lean=s*.31,paint=gold)
        c.section("Feet")
        c.pivot("Leg"+side,(s*.255,0,.359))
        c.lump("Shin"+side,(s*.316,-.015,.263),(.078,.088,.161),nectar,lean=-s*.526,paint=gold)
        c.lump("Foot"+side,(s*.392,-.05,.133),(.139,.177,.083),nectar,.83,taper=-.22,paint=gold,roll=s*.37)

    c.section("Back",graphite)
    for i,(x,z,r) in enumerate(((-.12,.954,.061),(0,1.025,.052),(.12,.954,.061))):
        c.lump(f"Pollen {i}",(x,-skin(x,z),z),(r,.018,r),nectar,paint=gold)
