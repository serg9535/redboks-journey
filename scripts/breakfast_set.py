"""Hand-built kitchen and breakfast props, rendered by build_bedtime.py --breakfast."""
from math import cos, sin, tau, pi


def kitchen(part, box, ball, rope, star, vessel):
    cream, honey, oak = 'FFF2C8', 'E29550', '9E5034'
    mint, teal, sky = '7FCDB1', '257C85', '7CCEE8'
    green, red, gold = '58892F', 'DA4045', 'FFB92F'

    def ring(x,y,z,r,mat,s=.017):
        rope([(x+r*cos(a*tau/80),y+r*sin(a*tau/80),z) for a in range(80)],mat,s,True)

    part('kitchen',(0,0,960,640))
    # Window, distant trees and the scalloped canopy of a garden kitchen.
    box((0,3.8,1.3),(10,.25,6),mint)
    box((0,3.55,1.7),(5.47,.24,3.2),oak,.12)
    box((0,3.4,1.7),(5.25,.25,3.07),cream,.12)
    box((0,3.24,1.7),(5,.21,2.88),sky,.1)
    for x,z in [(-1.32,1.46),(1.2,1.87),(.21,.98)]:
        for i in range(-1,2):
            ball((x+.25*i,3.09,z-.062*abs(i)),(.29,.067,.20-.06*abs(i)),cream)
    for i in range(-7,8):
        ball((i*.31,2.99,.43+.12*cos(i*2)),(.35,.07,.33),['7CBD70','A5D479','579674'][i%3])
    for x in [-2.49,0,2.49]:
        box((x,2.91,1.72),(.10,.12,2.83),cream)
    box((0,2.78,.24),(5.65,.64,.19),honey)
    for s in (-1,1):
        for i in range(4):
            ball((s*(2.64-.137*i),2.79,1.92+.19*i),(.205,.14,1.42),red if i%2 else 'F87752',s*.157)
        ball((s*2.56,2.69,1.14),(.32,.23,.077),gold)
        # Cabinet with bevelled doors, a shelf, spice jars and a little daisy.
        x=s*3.79
        box((x,3.04,1.82),(1.97,.94,2.7),teal,.113)
        box((x,2.52,1.82),(1.70,.10,2.42),mint)
        box((x,2.42,1.82),(1.48,.105,2.18),teal)
        box((x,2.30,1.82),(1.37,.166,2.08),mint,.067)
        box((x,2.43,.93),(2.14,.99,.146),oak)
        box((x,2.44,1.01),(2.16,.98,.088),honey)
        for i in range(2):
            jar=x+s*(.652-.45*i)
            h=.56-i*.14
            box((jar,2.099,1.04+h/2),(.385,.39,h),cream if i else 'F58448',.097)
            box((jar,2.099,1.08+h),(.393,.395,.12),gold if i else red)
            ball((jar,1.896,1.05+h/2),(.108,.025,.089),red if i else cream)
        pot=x-s*.49
        vessel((pot,2.133,1.052),[(0,0),(.16,.01),(.20,.05),(.24,.41),(.2,.44),(0,.44)],'FDCC4C')
        for i in range(-1,2):
            ball((pot+i*.138,2.108,1.625),(.124,.087,.266),green if i else '91C43C',i*.66)
        star(pot,2.004,1.91,.158,cream)
        ball((pot,1.968,1.91),(.064,.061,.064),gold)
        box((s*3.85,2.17,-.135),(2.6,1.82,.217),honey)
        box((s*3.85,2.05,-1.12),(2.5,1.36,1.84),teal)
        box((s*3.85,1.35,-.65),(2.19,.18,.64),mint)
        ball((s*3.85,1.18,-.6),(.094,.094,.094),gold)
    # Planks and a woven gingham runner. Small coloured stitches along each edge.
    for i in range(10):
        box((0,1.71-i*.79,-.157),(10,.794,.315),['D78348','DF8A51','D98148'][i%3],.043)
    box((0,-1.77,.018),(9.99,4.9,.035),'FBE6BA',.013)
    for i in range(-11,12):
        box((.458*i,-1.77,.04),(.225,4.9,.011),'FAD3A7',.003)
    for i in range(-5,6):
        y=-1.77+.457*i
        box((0,y,.048),(10,.229,.009),'F9D7AC',.003)
        for j in range(-11,12):
            box((.458*j,y,.054),(.225,.229,.009),'F4B88E',.002)
    for y in (.55,-4.08):
        for i in range(60):
            box((-4.94+i*.17,y,.058),(.111,.032,.011),red,.005)

    # Object area is 280 × 290 pixels. All pivots share the table height.
    cup=(0,-1.9,.067)
    bottle=(-3,-1.9,.067)
    dish=(3,-1.9,.067)
    part('cup',(340,294,620,584),cup)
    mug=[(0,.01),(.395,.01),(.45,.034),(.47,.098),(.574,.81),(.579,.91),
         (.571,.949),(.544,.97),(.503,.955),(.492,.918),(.389,.18),(.358,.128),(0,.126)]
    vessel((0,0,0),mug,'139AA5')
    ring(0,0,.945,.541,cream,.033)
    ring(0,0,.128,.47,'FFC74F',.029)
    rope([(.61+.32*cos(.61*pi-1.24*pi*i/46),0,.538+.298*sin(.61*pi-1.24*pi*i/46))
          for i in range(47)],'189F9F',.09)
    star(0,-.526,.53,.213,cream)
    ball((0,-.562,.53),(.082,.043,.082),gold)
    part('foam',(340,294,620,584),cup)
    ball((0,0,.874),(.488,.488,.046),'FFFAEE')
    for x,y,r in [(.22,.19,.084),(.31,.1,.049),(-.34,-.039,.061),(-.21,-.067,.035)]:
        ball((x,y,.913),(r,r,r*.75),'FFFFFF')

    # Blue band, cream-coloured bottle and a removable cap.
    for frame in range(-1,9):
        name = 'milk' if frame < 0 else 'pour'+str(frame)
        pivot = part(name,(40,294,320,584),bottle)
        if frame > 0:
            angle = frame * pi * 112 / (180 * 8)
            pivot.rotation_euler.y = angle
            pivot.location.x -= .95*sin(angle)
            pivot.location.z += .95*(1-cos(angle))
        profile=[(0,0),(.41,.002),(.52,.037),(.56,.13),(.56,1.07),(.52,1.25),
                 (.309,1.48),(.26,1.56),(.26,1.722),(.293,1.753),(.292,1.824),
                 (.263,1.86),(.205,1.846),(.20,1.66),(0,1.66)]
        vessel((0,0,0),profile,'FDF7E7')
        vessel((0,0,0),[(0,.263),(.561,.263),(.57,.286),(.57,.981),(.568,1.023),(0,1.023)],'478CD2')
        ring(0,0,.326,.57,cream)
        ring(0,0,.964,.57,cream)
        ball((0,-.554,.627),(.176,.052,.203),'FFFFFF')
        ball((0,-.56,.74),(.109,.041,.19),'FFFFFF')
        if frame < 0:
            vessel((0,0,0),[(0,1.725),(.315,1.725),(.333,1.756),(.333,1.935),(.30,1.967),(0,1.967)],'3064A0')
            ring(0,0,1.776,.33,sky,.025)
    part('plate',(640,294,920,584),dish)
    vessel((0,0,0),[(0,.001),(.79,.001),(.86,.06),(1.02,.087),(1.22,.19),(1.22,.23),
                    (1.20,.26),(1.06,.231),(.89,.134),(.8,.115),(0,.115)],'FFFAE3')
    ring(0,0,.254,1.159,'239294',.025)
    ring(0,0,.15,.916,gold,.013)

    for crop in ('carrot','cucumber','cabbage','tomato','melon','pumpkin'):
        part(crop,(640,294,920,584),dish)
        if crop=='carrot':
            for j in (-1,1):
                y=j*.294
                obj=vessel((.511,y,.39),[(0,0),(.126,.012),(.235,.069),(.27,.20),
                        (.219,.545),(.144,.91),(.077,1.255),(.011,1.466),(0,1.48)],'FF731B')
                obj.rotation_euler.y=-pi/2-.117
                for i in (-1,0,1):
                    ball((.68,y+i*.115,.47+i*.088),(.318,.104,.099),'6EA832' if i else '91CB38',-.34-i*.47)
                for k in range(3):
                    x=.244-k*.305
                    ball((x,y-.128,.58-.079*k),(.018,.096,.033),'DF5918',-.2)
        elif crop=='cucumber':
            for j in (-1,1):
                ball((.085*j,j*.285,.405),(.858,.29,.29),'428B33',-.039).rotation_euler.z=-.131
                for i in range(10):
                    ball((.085*j-.605+i*.131,j*.285-.09+.025*cos(4*i),.63-.1*((i-5)/6)**2),
                         (.024,.022,.028),'9BBB3A')
        elif crop=='cabbage':
            ball((0,0,.68),(.704,.638,.562),'B9D757')
            for i in range(9):
                a=tau*i/9
                petal=ball((.469*sin(a),-.436*cos(a),.582),(.387,.24,.461),'71B842' if i%2 else '9FCE4C')
                petal.rotation_euler=(.3,0,a)
        elif crop=='melon':
            ball((0,0,.57),(.903,.53,.451),'F1CA47')
            for i in range(-2,3):
                a=i*.51
                rope([(.904*cos(t*pi/48),-.534*sin(t*pi/48)*cos(a),
                       .57+.457*sin(t*pi/48)*sin(a)) for t in range(49)],'FBED8B',.018)
            ball((-.89,0,.57),(.077,.071,.073),'859437')
        else:
            pumpkin=crop=='pumpkin'
            mat='FF8313' if pumpkin else 'E12E2E'
            for i in range(10):
                a=tau*i/10
                p=.389 if pumpkin else .225
                ball((p*sin(a),p*cos(a),.663),(.398,.364,.527),mat)
            for i in range(5):
                a=tau*i/5
                ball((.132*sin(a),.132*cos(a),1.159),(.231,.078,.043),green).rotation_euler.z=pi/2-a
            ball((.027,0,1.225),(.073,.073,.12),green,.28)
