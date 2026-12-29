"""Gardener Melon. The four vegetables described by the NPC are separate groups."""
from math import sin, cos, pi, tau, exp
from clay import SIDES, finish, rgb, blend, step, wash


def model(c):
    rind = finish("Striped rind","6fa836",.51,.19,paint=True,grain=True)
    red = finish("Tomato skin","ec3a20",.36,.21,paint=True,grain=True)
    sprig = finish("Stalk","6f9e15",.55,.18,paint=True,grain=True)
    tip = finish("Sunlight","ff9a65",.41,.2,glow=.18)
    leaf = finish("Cabbage","b5d660",.6,.18,paint=True,grain=True)
    green = finish("Cucumber","458621",.45,.21,paint=True,grain=True)
    dark, fresh, gold, lime = map(rgb,("155d29","88be37","d3e755","65981c"))

    c.section("Melon")
    trunk = c.pivot("Belly",(0,0,.343))
    def skin(t,a,p):
        u = step(t)
        phase = a+.014*sin(21*u+7*a)+.008*cos(36*u-11*a)
        stripe = cos(12*phase)+.35+.099*cos(16*u+8*a)
        base = blend(lime, fresh,u+.06*sin(21*a))
        return blend(dark,base,stripe*5)
    c.body("Melon",.671,(.523,.454,.428),rind,.954,-.052,skin,96,288)
    c.section("Tomato",trunk)
    head = c.pivot("Head",(0,0,1.04))
    c.body("Tomato",1.389,(.555,.486,.451),red,.926,-.064,wash("be1410","ff4a26"))
    for i,(x,z,a,b) in enumerate(((-.352,1.622,.058,.027),(-.413,1.519,.021,.014),(-.192,1.633,.019,.016))):
        c.patch(f"Sun fleck {i}",tip,x,z,a,b,.004,tilt=a*.67)
    c.section("Top",head)
    c.pivot("Calyx",(0,0,1.818))
    def stem(t,a):
        u = step(t)
        r = (.046+.049*u)*sin(pi*t)**.57
        return r*cos(a)+.082*u*u, r*sin(a), .261*u-.032*u*cos(a)*sin(pi*t)
    c.form("Curl",(0,0,1.793),sprig,stem,wash("497518","95b923"))
    for i in range(7):
        a = i*tau/7-.339
        length = .328+.029*cos(4*a)
        def sepal(t,q):
            u = step(t)
            r = sin(pi*t)**1.39
            v = r*cos(q)
            return length*u, .096*v+.029*u*u, .044*r*sin(q)+.056*sin(pi*u)-(.102+.31*(length-.328))*u*u-.025*v*v
        def tint(t,q,p):
            return blend(blend(dark,lime,.55+.22*sin(q)+.2*t), gold,
                         .42*max(0,sin(q))*exp(-60*cos(q)**2))
        ob = c.form(f"Sepal {i}",(0,0,1.837),sprig,sepal,tint,42,64)
        ob.rotation_euler.z = a

    c.section("Face",head)
    c.pivot("Expression",(0,-.483,1.335))
    c.eyes(.187,1.387,.074,.112,(.282,1.271,.056,.025))
    c.smile(1.208,.103,.057,.021)
    for s,side in SIDES:
        c.section("Cucumbers",trunk)
        c.pivot("Shoulder"+side,(s*.439,0,.838))
        def cucumber(t,a):
            u = step(t)
            r = (.102+.045*u)*sin(pi*t)**.74*(1+.051*cos(8*a))
            return s*(.266*u+.03*sin(pi*u)+r*cos(a)), -.072-.084*u+r*sin(a), -.504*u+.063*sin(pi*t)*cos(a)
        def speckle(t,a,p):
            base = blend(dark,fresh,.87-.67*step(t)-.07*cos(8*a))
            spot = cos(a*13+1.1*cos(28*t))+cos(49*t+.82*sin(13*a))
            return blend(base,gold,.57*(spot-1.55))
        c.form("Cucumber"+side,(s*.426,0,.836),green,cucumber,speckle,104,144)

        c.section("Cabbage feet")
        c.pivot("Foot"+side,(s*.229,0,.215))
        c.lump("Heart"+side,(s*.229,-.059,.19),(.148,.149,.143),leaf,.883,
               paint=wash("87bd3d","def283"))
        for j in range(6):
            def fold(t,q):
                u = step(t)
                r = sin(pi*t)**.87
                v = r*cos(q)
                ripple = .018*sin(13*v+3*j)*u**1.5
                return (.099+.04*sin(pi*u)+.074*u+.031*r*sin(q)-.037*v*v+ripple,
                        .127*v, .241*u+.017*v*v+ripple)
            def vein(t,q,p):
                v = cos(q)
                base = blend(rgb("9ed448"),rgb("e4fa8b"),.32+.51*t)
                return blend(base,rgb("f2ffa1"),.84*exp(-74*v*v)+.51*exp(-130*(abs(v)-2.4*(t-.41))**2))
            ob = c.form(f"Fold {j}"+side,(s*.229,-.059,.059+.017*(j%2)),leaf,fold,vein,40,64)
            ob.rotation_euler.z = j*tau/6-.46
