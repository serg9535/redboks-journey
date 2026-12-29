"""Iskra. Scalloped, double-sided wings with curved cells and a midnight rim."""
from math import sin, cos, pi
from clay import SIDES, finish, rgb, blend, step, wash


def model(c):
    aqua = finish("Glacier blue","94e9ee",.51,.19,paint=True,grain=True)
    navy = finish("Midnight","1e2046",.39)
    edge = finish("Bluebird","257ca2",.48)
    wing = finish("Silk mosaic","ff7acc",.4,.21,paint=True)
    sea = wash("4db4d4","b7ffff")
    thorax = c.pivot("Thorax",(0,0,.36))
    c.body("Dewdrop",.896,(.742,.617,.695),aqua,.945,-.084,sea)
    c.section("Expression",thorax)
    c.pivot("Face",(0,-.617,.964))
    c.eyes(.252,1.016,.12,.162,(.429,.811,.109,.075))
    c.smile(.75,.151,.101,.038)
    for s,side in SIDES:
        c.line("Brow"+side,edge,[(s*.185,1.274),(s*.261,1.302),(s*.327,1.272)],
               .014,.004,[.06,1,.1])
        c.patch("Cheek light"+side,c.spark,s*.429-.03,.832,.029,.017,.005,.012)
        c.patch("Dimple"+side,c.spark,s*.429+.016,.828,.012,.008,.003,.012)
    for i,(x,z,a,b) in enumerate(((-.385,1.324,.08,.037),(-.459,1.19,.022,.018))):
        c.patch(f"Sky light {i}",c.glint,x,z,a,b,.002,tilt=a*.64)

    c.section("Antennae",thorax)
    c.lump("Knot",(0,-.032,1.584),(.086,.082,.062),aqua,.79,paint=wash("217eae","79f0ff"))
    ink, violet, pink, lemon, lime, shell = map(rgb,("172046","bd40dd","ff86c5","fff15b","aeee52","fff5b2"))
    for s,side in SIDES:
        c.section("Antennae",thorax)
        c.pivot("Antenna"+side,(s*.016,-.038,1.584))
        c.stroke("Silk thread"+side,navy,[(s*.016,-.038,1.584),(s*.051,-.091,1.69),
                 (s*.112,-.132,1.772),(s*.176,-.181,1.805)],.015)
        c.lump("Tip"+side,(s*.176,-.181,1.805),(.032,.032,.054),navy,lean=s*1.14)

        c.section("Wings",thorax)
        c.pivot("Wing"+side,(s*.427,.298,1.112))
        for upper in (False,True):
            def loft(t,a):
                u = step(t)
                r = sin(pi*t)**.94*(.78+.427*u)
                v = r*cos(a)
                x = .363*u+.248*v if upper else .495*u+.082*v
                z = .827*u-.118*v if upper else .355*u-.231*v
                y = -(.219 if upper else .09)*u+.063*r*sin(a)+.039*v*v+.085*sin(pi*u)
                return s*x, y, z
            def mosaic(t,a,p):
                u,v = step(t), cos(a)
                if upper:
                    band = u-.608+.086*v
                    pigment = blend(pink,blend(lemon,lime,.55-.55*v),band*88)
                    line = min(abs(band)*33,abs(v+.22-.95*(u-.60))*14 if band>0 else abs(v+.49-.32*u)*13)
                    glimmer = ((u-.829)/.046)**2+((v+.412)/.125)**2
                else:
                    band = v-.085+.34*(u-.6)
                    pigment = blend(pink,violet,band*12)
                    line = min(abs(band)*9,abs(v+.52+.64*(u-.553))*17 if u<.786 else 2)
                    glimmer = ((u-.836)/.044)**2+((v+.366)/.103)**2
                color = blend(pigment,shell,(1.25-glimmer)*3)
                border = min((.947-u)*35,(u-.046)*35,(.885-abs(v))*15,line)
                return blend(ink,color,(border-.63)*1.76)
            c.form(("Forewing" if upper else "Hindwing")+side,
                   (s*.404,.186 if upper else .385,1.119 if upper else 1.033),
                   wing,loft,mosaic,144,192)
        c.section("Limbs",thorax)
        c.pivot("Shoulder"+side,(s*.64,-.12,.889))
        def arm(t,a):
            u = step(t)
            r = (.116+.037*u)*sin(pi*t)**.9
            return s*(.136*sin(pi*u)+r*cos(a)), -.252*u+r*sin(a), -.388*u
        c.form("Swept arm"+side,(s*.617,-.108,.963),aqua,arm,wash("a6f5f6","50b4d7"))
        c.lump("Fist"+side,(s*.664,-.369,.651),(.095,.105,.108),aqua,.82,paint=sea)
        c.lump("Thumb"+side,(s*.606,-.431,.671),(.049,.059,.068),aqua,lean=.34*s,paint=sea)
        c.section("Feet")
        c.pivot("Foot"+side,(s*.389,-.05,.184))
        c.lump("Slipper"+side,(s*.333,-.087,.204),(.176,.247,.15),aqua,.79,
               taper=-.17,roll=s*.28,paint=sea)
