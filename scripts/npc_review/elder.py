"""Moss, with stratified stone, two curled horns and hanging lichen."""
from math import sin, cos, pi, tau
from clay import SIDES, finish, step, wash


def model(c):
    stone = finish("Granite", "b6b0a7", .63, .16, paint=True, grain=True)
    chalk = finish("Feldspar flecks", "fff0cf", .63)
    joint = finish("Slate", "726974", .64, grain=True)
    ivory = finish("Honey horn", "ffe3b7", .46, paint=True, grain=True)
    moss = finish("Moss", "63af19", .68, .14, paint=True, grain=True)
    bud = finish("New shoots", "b7df39", .52, grain=True)
    granite = wash("8b8492","ded8bd")
    head = c.pivot("Rock", (0,0,.49))
    skin = c.body("Weathered boulder", .855, (.608,.526,.589), stone, .74, .034, granite)
    c.section("Expression", head)
    c.pivot("Face", (0,-.52,1.02))
    for s, side in SIDES:
        c.patch("Sclera"+side, c.white, s*.227, 1.085, .137,.155,.026,.001, tilt=s*.023)
        c.line("Arch"+side, joint, [(s*.082,1.223),(s*.184,1.247),(s*.323,1.299),
                                    (s*.395,1.25)], .042, .018, [.17,1,1,.08])
        c.line("Brow light"+side, chalk, [(s*.146,1.268),(s*.265,1.308),(s*.338,1.312)],
               .012,.022,[0,1,0])
        for i,(x,z,r) in enumerate(((.412,1.138,.022),(.458,1.081,.012),(.435,1.04,.016))):
            c.patch(f"Inlay {i}"+side, chalk,x*s,z,r,r*.87,.004)
    c.eyes(.196,1.077,.077,.107,(.368,.899,.079,.041),setback=.026,tilt=.013)
    c.smile(.879,.157,.082,.023)

    c.section("Horns", head)
    for s,side in SIDES:
        c.lump("Horn socket"+side,(s*.562,.01,1.067),(.135,.242,.216),joint,.76,lean=-s*.12)
        # Cross sections turn through a quarter circle and taper towards the tips.
        def curl(t,a):
            u = step(t)
            q = 1.57*u
            r = (.21-.155*u)*sin(pi*t)**.52
            x = .516 + .327*sin(q) + r*cos(a)*sin(q)
            z = 1.05 + .43*(1-cos(q)) - r*cos(a)*cos(q)
            return s*(x-.077*u**4), .033 - .16*u*u + r*sin(a)*1.24, z-1.05
        c.form("Upturned horn"+side,(0,0,1.05),ivory,curl,wash("c69d74","fff1d2"),56)
        c.lump("Horn cuff"+side,(s*.665,.022,1.103),(.064,.207,.178),ivory,
               .87,lean=-s*.39,paint=wash("b38861","f3d9b3"))
        c.lump("Shoulder"+side,(s*.575,0,.855),(.159,.211,.167),stone,.77,
               lean=-s*.34,paint=granite)
        c.section("Limbs", head)
        c.pivot("Arm"+side, (s*.641,0,.841))
        c.lump("Elbow"+side,(s*.686,-.026,.659),(.124,.15,.154),joint,.81)
        c.lump("Forearm"+side,(s*.741,-.071,.535),(.139,.175,.183),stone,.75,
               lean=-s*.23,paint=granite)
        c.lump("Fist"+side,(s*.734,-.148,.406),(.163,.19,.132),stone,.64,paint=granite)
        c.lump("Thumb"+side,(s*.651,-.285,.451),(.078,.088,.083),stone,.74,paint=granite)
        for i in range(2):
            c.lump("Knuckle "+str(i)+side,(s*(.746+i*.075),-.299,.404),(.052,.049,.071),
                   stone,.71,paint=granite)
        c.section("Limbs")
        c.pivot("Foot"+side,(s*.358,0,.235))
        c.lump("Ankle"+side,(s*.358,0,.253),(.147,.162,.126),joint,.72)
        c.lump("Boot"+side,(s*.372,-.054,.151),(.204,.238,.108),stone,.65,paint=granite,roll=.19*s)
        c.section("Horns", head)

    c.section("Lichen",head)
    def tuft(label,pos,r,variant,lean=0):
        def scallop(x,y,z):
            f = 1+.047*sin(35*x+12*z)*cos(34*y-9*z)+.027*sin(58*z+48*y+variant)
            return x*f, y*f, z*f
        c.lump(label,pos,r,moss,.9,lean,paint=wash("236221",("8fcc1c","68b81b","a4d129")[variant%3]),
               warp=scallop)
    tuft("Crown heart",(-.027,0,1.604),(.377,.342,.368),0)
    for i in range(9):
        a = i*tau/9
        tuft(f"Crown fringe {i}",(.362*cos(a),.298*sin(a),1.473+.047*sin(4*a)),
             (.172,.158,.146+.032*sin(a)),i)
    for i,(x,y,z,rx,rz) in enumerate(((-.22,-.144,1.718,.202,.16),(.203,-.168,1.748,.185,.16),
                                      (.0,-.02,1.872,.152,.147),(-.045,-.306,1.687,.152,.143),
                                      (.018,.281,1.732,.186,.157))):
        tuft(f"Crown curl {i}",(x,y,z),(rx,.16,rz),i)
    for i,x in enumerate((-.449,-.31,-.145,.009,.161,.309,.442)):
        z = .648+.185*abs(x)+.015*sin(11*x)
        tuft(f"Moss moustache {i}",(x,skin(x,z)-.018,z),(.123,.091,.114-.137*abs(x)),i,-.41*x)
    for i,(x,y,z) in enumerate(((-.149,-.451,1.728),(-.087,-.443,1.759),(.133,-.445,1.531),
                                 (-.16,-.584,.679),(-.074,-.457,1.67),(-.361,-.285,1.561))):
        c.lump(f"Seed leaf {i}",(x,y,z),(.021,.025,.031 if i%2==0 else .024),bud,lean=.64)
    for i,(x,z,r) in enumerate(((-.28,.627,.083),(-.181,.582,.042),(.322,1.196,.119),(.372,1.08,.054))):
        tuft(f"Back lichen {i}",(x,-skin(x,z),z),(r,.042,r*.81),i)
