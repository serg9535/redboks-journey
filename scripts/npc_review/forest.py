"""Forest King concept based on boss_forest. Broad roots, an oak crown and warm eyes."""
from math import sin, cos, pi, tau, exp
from clay import SIDES, finish, rgb, blend, step, wash


def model(c):
    bark = finish("Chestnut bark","a36036",.67,.17,paint=True,grain=True)
    grain = finish("End grain","e2a565",.62,.16,grain=True)
    umber = finish("Furrows","683224",.62,.17)
    cocoa = finish("Hollows","421f24",.6,.11)
    light = finish("Amber","ffab1b",.31,.17,glow=.85)
    sun = finish("Lanterns","ffe962",.28,.14,glow=1.1)
    foliage = finish("Canopy","589032",.73,.14,paint=True,grain=True)
    green = finish("New leaf","8bbb2e",.56,.14,paint=True,grain=True)
    vine = finish("Woodbine","38581c",.58)
    coral = finish("Toadstool","f45430",.46,.17,paint=True)
    base,tip,dark = map(rgb,("824332","d99554","632818"))

    def oak(t,a,p):
        u = step(t)
        phase = a+.043*sin(8*u+5*a)+.026*sin(19*u+2*a)
        vein = (.5+.5*cos(24*phase))**10
        stripe = .16*cos(12*phase)+.055*cos(67*phase)
        color = blend(base,tip,.23+.49*u+stripe)
        return blend(color,dark,vein*(.27+.21*sin(12*u+2*a)))

    def sprout(label, pos, angle, scale=1, yaw=0):
        def leaf(t,a):
            r = sin(pi*t)**1.39
            v = r*cos(a)
            return scale*.055*v, scale*(.031*r*sin(a)+.019*v*v), .172*step(t)*scale
        def vein(t,a,p):
            return blend(rgb("4f851b"),rgb("c8de42"),.5*t+.33*exp(-40*cos(a)**2))
        ob = c.form(label,pos,green,leaf,vein,22,32)
        ob.rotation_euler = (0,angle,yaw)
        return ob

    def clump(label,pos,radii,index):
        def scallops(x,y,z):
            f = 1+.067*sin(36*x+5*z)*cos(32*y+14*z)+.045*sin(33*z+18*y+index)
            return x*f,y*f,z*f
        color = ("74ac34","468932","87b52b","599531")[index%4]
        c.lump(label,pos,radii,foliage,.94,paint=wash("164a2c",color),warp=scallops)

    def mushroom(label,pos,r):
        x,y,z = pos
        c.lump(label+" stem",(x,y,z+.046*r),(.027*r,.027*r,.064*r),c.white,.9,taper=-.22)
        def cap(x,y,z):
            return x,y,z*.45 if z<0 else z
        c.lump(label+" cap",(x,y,z+.111*r),(.089*r,.079*r,.065*r),coral,.9,
               taper=-.23,paint=wash("b82e24","ff7850"),warp=cap)
        for i,(dx,dy,dz) in enumerate(((-.034,-.047,.152),(.041,-.06,.13),(.005,.04,.161))):
            c.lump(label+f" spot {i}",(x+dx*r,y+dy*r,z+dz*r),(.017*r,.014*r,.014*r),c.white,rows=12,sides=20)

    trunk = c.pivot("Trunk",(0,0,.532))
    skin = c.body("Oak",.968,(.487,.43,.728),bark,.556,-.026,oak,90,240)
    c.section("Face",trunk)
    c.pivot("Expression",(0,-.415,1.164))
    for s,side in SIDES:
        c.patch("Socket"+side,umber,s*.207,1.165,.168,.132,.029,tilt=s*.025)
        c.patch("Hollow"+side,cocoa,s*.202,1.17,.142,.109,.026,.023,tilt=s*.017)
        c.patch("Amber"+side,light,s*.196,1.17,.096,.078,.016,.047,tilt=s*.013)
        c.patch("Flame"+side,sun,s*.189,1.163,.075,.058,.012,.06)
        c.patch("Glint"+side,c.glint,s*.189-.021,1.19,.023,.018,.008,.072)
        c.line("Cheek ridge"+side,grain,[(s*.133,1.064),(s*.283,1.024),(s*.383,1.104)],
               .016,.008,[.01,1,.04])
        c.line("Brow branch"+side,vine,[(s*.041,1.201),(s*.176,1.299),(s*.383,1.356)],
               .053,.025,[.45,1,.09])
        for j,(x,z,angle,size) in enumerate(((.168,1.294,1.39,1.56),(.122,1.266,.923,1.83),(.061,1.224,.641,1.34))):
            sprout(f"Brow leaf {j}"+side,(s*x,skin(x,z)-.062,z),angle*s,size,yaw=.301*s)
    c.line("Frown",cocoa,[(-.303,.927),(-.217,.991),(0,1.017),(.217,.991),(.303,.927)],
           .018,.008,[.08,1,.95,1,.08])
    c.line("Lower lip",umber,[(-.105,.923),(-.016,.944),(.111,.922)],.017,.006,[.02,1,.03])

    c.section("Rings and vines",trunk)
    for i,(x,z,k,back) in enumerate(((0,.645,1,False),(.03,.992,1.56,True),(-.226,1.45,.51,True))):
        points = []
        for j in range(32):
            a = j*.348
            r = (.01+.0027*j)*k
            xx,zz = x+r*cos(a),z+r*1.41*sin(a)
            points.append((xx,(skin(xx,zz)-.002)*(-1 if back else 1),zz))
        c.stroke(f"Growth ring {i}",umber,points,.009,[min(1,(32-j)/7) for j in range(32)])
    for s,side in SIDES:
        c.line("Creeper"+side,vine,[(s*.271,.359),(s*.391,.564),(s*.351,.708),(s*.392,.879)],
               .013,.013,[.5,1,.81,.08])
        for j,(x,z,tilt) in enumerate(((.343,.497,-1.23),(.383,.574,.723),(.364,.672,-.904),(.367,.755,.82))):
            sprout(f"Ivy {j}"+side,(x*s,skin(x,z)-.018,z),tilt*s,.61,yaw=s*.33)
        c.section("Branches",trunk)
        c.pivot("Arm"+side,(s*.439,0,1.052))
        c.lump("Bough"+side,(s*.573,.021,.971),(.144,.169,.268),bark,.747,
               lean=-s*.94,taper=.079,paint=oak)
        c.stroke("Twig"+side,umber,[(s*.612,0,.973),(s*.695,-.019,1.097),(s*.736,0,1.212)],
                 .041,[1.32,1,.64])
        sprout("Twig leaf"+side,(s*.711,-.014,1.147),s*1.013,.917)
        c.lump("Cut end"+side,(s*.736,0,1.212),(.026,.026,.008),grain,lean=.26*s)
        clump("Moss shoulder"+side,(s*.514,-.012,1.102),(.132,.165,.074),2)
        c.lump("Elbow"+side,(s*.726,0,.839),(.119,.125,.129),umber)
        c.lump("Forearm"+side,(s*.801,-.023,.712),(.164,.153,.241),bark,.769,
               lean=-s*.298,taper=-.151,paint=oak)
        c.lump("Palm"+side,(s*.826,-.079,.54),(.182,.166,.152),bark,.748,paint=oak)
        for j in range(3):
            c.lump(f"Finger {j}"+side,(s*(.728+.103*j),-.188,.521+.033*j),(.073,.099,.108),
                   bark,.789,lean=s*.392,paint=oak)
        c.lump("Thumb"+side,(s*.68,-.168,.632),(.079,.091,.115),bark,.798,
               lean=s*.594,paint=oak)
        clump("Wrist moss"+side,(s*.858,.007,.847),(.104,.126,.063),1)
        c.section("Roots")
        c.pivot("Foot"+side,(s*.323,0,.285))
        c.lump("Stump"+side,(s*.347,0,.229),(.194,.238,.174),bark,.68,lean=-s*.22,
               taper=-.204,paint=oak)
        for j in range(3):
            def toe(t,a):
                u = step(t)
                r = sin(pi*t)**.94*(.657+.516*u)
                return (s*.14*(1-u)+.105*r*cos(a)), .326*u, .118*u+.088*r*sin(a)
            c.form(f"Root {j}"+side,(s*(.139+.134*j),-.323+.057*j,.082),bark,toe,oak)
        c.section("Rings and vines",trunk)
    mushroom("Small lantern",(-.46,-.229,.286),.668)
    clump("Small bank",(-.448,-.19,.259),(.129,.084,.064),0)

    c.section("Crown",trunk)
    c.pivot("Grove",(0,0,1.481))
    clump("Crown heart",(0,.013,1.699),(.501,.436,.247),0)
    for j in range(12):
        a = tau*j/12
        z = 1.651+.043*cos(5*a)
        clump(f"Leaf mass {j}",(.445*cos(a),.34*sin(a),z),(.184,.164,.149),j)
        if j%2==0:
            sprout(f"Crown tip {j}",(.496*cos(a),.387*sin(a),z+.054),.876,1.044,yaw=a)
    for j in range(6):
        a = tau*j/6+.275
        clump(f"Crown crest {j}",(.247*cos(a),.211*sin(a),1.797),(.206,.185,.155),j+1)
    for s,side in SIDES:
        for j,x in enumerate((.113,.348)):
            c.lump(f"Bark spire {j}"+side,(x*s,-.351,1.526),(.083,.091,.172),bark,
                   .947,lean=s*(.247 if j else .376),taper=-.387,paint=oak)
    mushroom("High lantern",(.195,-.108,1.877),.913)
    mushroom("Low lantern",(-.369,-.276,1.777),.809)
    mushroom("Side lantern",(.456,-.316,1.707),.586)
    mushroom("Hidden lantern",(-.278,.332,1.757),.84)
