"""Bubble. Rounded enamel shell with a blue push button and two angled poppers."""
from math import sin, cos, pi
from clay import SIDES, finish, wash, step, blend, rgb


def model(c):
    china = finish("Milky porcelain","fffbec", .37,.25,paint=True,grain=True)
    blue = finish("Blue lacquer","1c85eb", .32,.27,paint=True)
    cobalt = finish("Enamel shadow","154699", .43)
    ice = rgb("99eaff")
    red = finish("Poppy lining","e9311c", .39)
    gold = finish("Brass stud","ffad38", .32)
    boot = wash("103c9c","2498ef")
    sky = wash("0b5acb","3cbaff")
    shell = c.pivot("Shell", (0,0,.4))
    skin = c.body("Bell",.906,(.681,.588,.696),china,.865,-.087,wash("cfdbf2","fff9ea"))
    c.section("Face",shell)
    c.pivot("Expression",(0,-.58,1.01))
    c.eyes(.246,1.019,.117,.172,(.382,.838,.093,.057))
    c.smile(.774,.172,.105,.032)
    for i,(x,z,w,h) in enumerate(((-.321,1.378,.07,.036),(-.42,1.289,.025,.02),
                                  (-.201,1.405,.018,.012))):
        c.patch(f"Glaze {i}",c.glint,x,z,w,h,.002,tilt=w*.4)
    for s,side in SIDES:
        c.patch("Cheek glint"+side,c.spark,s*.382-.025,.853,.018,.012,.003,.012)

    c.section("Bell fittings",shell)
    c.lump("Button seat",(0,0,1.586),(.194,.194,.058),cobalt,.62)
    def glaze(base, x, z, w, h):
        def paint(t, a, p):
            d = ((p[0]-x)/w)**2+((p[2]-z)/h)**2
            return blend(base(t,a,p), ice, (1.3-d)*2 if p[1]<0 else 0)
        return paint
    c.lump("Button",(0,0,1.789),(.182,.176,.218),blue,.62,
           paint=glaze(sky,-.067,.095,.044,.048),rows=72,sides=112)
    for s,side in SIDES:
        c.section("Bell fittings",shell)
        cap = c.pivot("Popper"+side,(s*.383,0,1.468))
        c.lump("Collar"+side,(s*.383,0,1.459),(.208,.208,.052),cobalt,.58)
        c.lump("Red welt"+side,(s*.383,0,1.51),(.192,.192,.054),red,.57)
        c.lump("Blue bell"+side,(s*.383,0,1.588),(.212,.212,.087),blue,.65,paint=boot)
        c.lump("Bell inset"+side,(s*.383,0,1.665),(.137,.137,.018),blue,.8,paint=sky)
        cap.rotation_euler.y = s*.644

        c.section("Sleeves",shell)
        c.pivot("Shoulder"+side,(s*.591,0,.779))
        def sleeve(t,a):
            u = step(t)
            r = (.119+.092*u)*sin(pi*t)**.84
            return s*(.263*u+.022*sin(pi*u)+r*cos(a)), -.164*u+r*sin(a), -.306*u+r*cos(a)*.38
        c.form("Puffed sleeve"+side,(s*.57,0,.831),blue,sleeve,wash("278ff7","0643a4"))
        c.lump("Cuff"+side,(s*.804,-.138,.573),(.178,.183,.053),cobalt,.78,lean=-s*.32)
        c.lump("Pearl mitten"+side,(s*.826,-.18,.471),(.145,.147,.117),china,.76,
               lean=-s*.19,paint=wash("b8c2de","fffef1"))
        c.lump("Thumb"+side,(s*.742,-.293,.496),(.064,.062,.062),c.white)
        c.lump("Snap"+side,(s*.969,-.157,.62),(.028,.039,.037),gold)
        c.section("Boots")
        c.pivot("Heel"+side,(s*.407,0,.211))
        c.lump("Sock"+side,(s*.405,0,.263),(.135,.16,.134),blue,.79,paint=boot)
        c.lump("Boot sole"+side,(s*.411,-.062,.108),(.192,.244,.056),cobalt,.7,roll=s*.18)
        c.lump("Blue boot"+side,(s*.411,-.064,.165),(.196,.249,.119),blue,.71,
               taper=-.08,paint=glaze(boot,-.049,.032,.049,.015),roll=s*.18,rows=70,sides=112)

    # A small recessed maker's mark, a star for the shop currency.
    c.section("Back stamp",shell)
    c.lump("Seal",(0,-skin(0,.9),.9),(.139,.021,.139),cobalt)
    c.lump("Seal centre",(0,-skin(0,.9)+.012,.9),(.119,.019,.119),blue,paint=sky)
    def stamp(t,a):
        r = sin(pi*t)*(.074+.024*cos(5*a))
        return r*sin(a), .014*cos(pi*t), r*cos(a)
    c.form("Star token",(0,.617,.9),gold,stamp,sides=80)
