"""Blender 4.5 / background / factory startup. Each part uses the same camera and light rig."""
import argparse
from math import cos, sin, pi, tau, radians
from pathlib import Path
import sys
import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_redbok import finish, group, place, oval, rgb, lathe

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--output', type=Path, required=True)
parser.add_argument('--preview', action='store_true')
parser.add_argument('--breakfast', action='store_true', help="Build the sunny kitchen instead")
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:])
out = args.output.resolve()
out.mkdir(parents=True, exist_ok=False)
if not bpy.app.background:
    raise RuntimeError('Run unattended in a new Blender process')
scene = bpy.data.scenes.new("First light" if args.breakfast else "The last page")
bpy.context.window.scene = scene
r = scene.render
r.engine = 'CYCLES'
scene.cycles.samples = 5 if args.preview else 36
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 4
r.resolution_x, r.resolution_y, r.resolution_percentage = 960, 640, 100
r.image_settings.file_format = 'PNG'
r.image_settings.color_mode = 'RGBA'
r.film_transparent = True
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.world = bpy.data.worlds.new("Twilight")
scene.world.color = (.18,.18,.32)
rig = group("Studio",scene.collection)
camera = place(rig,"Story",None,(0,-18,1.324+18*.46631),bpy.data.cameras.new("Story"))
camera.data.type = 'ORTHO'
camera.data.ortho_scale = 9.6
camera.rotation_euler.x = radians(65)
scene.camera = camera

def light(name, pos, target, color, power, size):
    data = bpy.data.lights.new(name, 'AREA')
    data.energy, data.color, data.shape, data.size = power, rgb(color)[:3], 'DISK', size
    ob = place(rig,name,None,pos,data)
    ob.rotation_euler = (Vector(target)-ob.location).to_track_quat('-Z','Y').to_euler()

light("Warm silk",(3.4,-2.6,5),(0,1,.6),"FFD194",490,4)
light("Blue bounce",(-4,-2,4.2),(-.8,1,1),"C2D3FF",275,5)
light("Storybook bounce",(1,-6,2.1),(1,-2,.75),"FFEDCE",125,3)
light("Window light",(0,2.1,3.8),(0,-1,.3),"A4CDFF",185,2.2)
light("Lamplight",(3,1,2.1),(3,3,1.2),"FF9944",78,1.8)
mats = {}
def color(code):
    if code not in mats:
        glow = 3.2 if code.startswith('+') else 0
        mats[code]=finish(code,code[-6:],rough=.54,glow=glow)
    return mats[code]

def ball(pos, rad, mat, tilt=0):
    ob=oval(layer,"Drop",root,pos,color(mat),rad,rows=18,sides=32)
    ob.rotation_euler.y=tilt
    return ob

def box(pos, size, mat, bevel=.05, rot=(0,0,0)):
    x,y,z = [v/2 for v in size]
    mesh=bpy.data.meshes.new("Block")
    mesh.from_pydata([(-x,-y,-z),(x,-y,-z),(x,y,-z),(-x,y,-z),
                      (-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)],[],
                     [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
    mesh.materials.append(color(mat))
    ob=place(layer,"Block",root,pos,mesh)
    ob.rotation_euler=rot
    mod=ob.modifiers.new("Round edges",'BEVEL')
    mod.width,mod.segments=bevel,5
    mod.harden_normals=True
    return ob

def rope(points, mat, width, closed=False):
    data=bpy.data.curves.new("Cord",'CURVE')
    data.dimensions='3D'
    data.bevel_depth,data.bevel_resolution=width,3
    path=data.splines.new('POLY')
    path.points.add(len(points)-1)
    for p,v in zip(path.points,points):
        p.co=(*v,1)
    path.use_cyclic_u=closed
    data.materials.append(color(mat))
    return place(layer,"Cord",root,(0,0,0),data)

def star(x,y,z,rad,mat):
    for i in range(5):
        a = i*tau/5
        ball((x+rad*.4*sin(a),y,z+rad*.4*cos(a)),(rad*.32,rad*.19,rad*.62),mat,a)

# Pixel borders are in the same logical frame as the hit zones in BedtimeScene.
layers={}
def part(name,bounds,pos=(0,0,0),turn=0):
    global layer,root
    layer=group(name,scene.collection)
    layers[name]=layer,bounds
    root=place(layer,name,None,pos)
    root.rotation_euler.z=turn
    return root

def vessel(pos, profile, mat):
    """Revolve the radial cross-section of a dish or bottle."""
    def surface(t,a):
        radius,z=profile[round(t*(len(profile)-1))]
        return radius*cos(a), radius*sin(a), z
    return lathe(layer,'Ceramic',root,pos,color(mat),surface,rows=len(profile)-1,sides=80)

def bedroom():
    oak,wood,lightwood,trim="824334","B36139","E6944F","FFD582"
    teal,sea,ice="196C82","36AFB2","A9EFDB"
    part("room",(0,0,960,640))
    for j in range(11):
        for k in range(-2,3):
            box((k*3.4+(j%3)*1.12,2.4-j*.77,-.085),(3.39,.767,.17),["AB5E3F","994934","A25037","AE6442"][(j+k)%4],.025)
    for j in range(-8,9):
        box((j*.64,2.78,2.4),(.64,.22,4.8),["9C5041","A85B47","AA6045"][j%3],.025)
    box((0,2.56,.16),(10,.25,.32),oak,.055)
    box((0,2.47,.34),(10,.17,.12),lightwood)
    for s in (-1,1):
        for x in (4.38,1.46):
            box((s*x,2.48,2.4),(.35,.38,4.8),oak,.09)
        # A scalloped valance and a chain of little night lights.
        for i in range(16):
            t=i/15
            h=3.93-1.46*sin(pi*t)
            x=s*(.87+3.98*t)
            if i%2:
                ball((x,2.13,h-.12),(.092,.092,.125),["+FFAB56","+FFA997","+FFDC85"][i%3])
        rope([(s*(.87+3.98*i/60),2.16,3.93-1.46*sin(pi*i/60)) for i in range(61)],oak,.023)
        for i in range(6):
            x=s*(4.75-i*.162)
            ball((x,2.11,2.42+i*.18),(.22,.19,1.38),"704472" if i%2 else "91557A",s*.22)
        ball((4.64*s,2.01,1.71),(.47,.27,.12),trim)
    # Round loft window, concentric mouldings, moon, constellations.
    for y,rad,mat in [(2.49,1.37,oak),(2.37,1.29,lightwood),(2.29,1.18,"5C3039"),(2.22,1.105,"252C68")]:
        ball((0,y,1.65),(rad,.09,rad),mat)
    ball((-.3,2.1,1.8),(.377,.052,.377),"+FFDB82")
    ball((-.165,2.045,1.9),(.33,.041,.33),"252C68")
    for x,z,n in [(-.7,2.11,.065),(.26,2.36,.055),(.4,1.8,.11),(.81,1.95,.05),(.58,1.3,.063),(-.6,1.22,.058)]:
        star(x,2.025,z,n,"+FFE5A8")
    for i in range(9):
        x=(i-4)*.205
        ball((x,2.024,1.15-.29*cos(3*x)),(.23,.092,.123),"595990")
    box((0,2.06,.53),(2.38,.43,.115),lightwood)
    # Woven oval rug with a contrasting band.
    for i,mat in enumerate(["7A3144","E08E5D","F9BA75","A63749","BB4456"]):
        oval(layer,"Rug",root,(0,-1.45,.013*i),color(mat),(3.8-i*.11,3.2-i*.10,.043),sides=128)
    for i in range(50):
        a=tau*i/50
        ball((3.41*cos(a),-1.45+2.81*sin(a),.084),(.042,.049,.017),"F1A95B")

    bed=(-2.97,.25,.02)
    part("bed",(0,114,366,540),bed,.33)
    for x in (-1.09,1.09):
        for y,h in [(1.48,1.88),(-1.48,.93)]:
            box((x,y,h/2),(.235,.235,h),wood,.08)
            ball((x,y,h),(.174,.174,.18),lightwood)
            ball((x,y,h+.12),(.08,.08,.08),trim)
    box((0,1.49,1.03),(2.21,.2,1.3),wood,.094)
    ball((0,1.51,1.63),(1.15,.095,.46),wood)
    ball((0,1.39,1.63),(.91,.065,.336),lightwood)
    star(0,1.29,1.7,.215,trim)
    for x in (-1.1,1.1):
        box((x,0,.42),(.18,2.93,.36),wood,.08)
    box((0,0,.63),(2.25,2.87,.48),"FFE2AF",.225)
    box((0,.93,1.015),(1.88,.91,.38),"FFF2CE",.186,rot=(.27,0,0))
    for x in (-.75,.75):
        ball((x,.87,1.19),(.06,.06,.025),trim)

    part("quilt",(0,243,366,540),bed,.33)
    box((0,-.5,.84),(2.37,1.93,.53),teal,.253)
    box((0,-.52,1.015),(2.35,1.89,.44),sea,.216)
    for i in range(-2,3):
        for j in range(2):
            x,y=i*.43,-.55-j*.53
            ball((x,y,1.228),(.23,.27,.055),sea)
            if (i+j)%2==0:
                # Appliqué stars sewn onto the blanket.
                for k in range(5):
                    a=tau*k/5
                    petal=ball((x+.05*sin(a),y+.05*cos(a),1.284),(.039,.071,.016),trim)
                    petal.rotation_euler.z=-a
    box((0,.134,1.18),(2.4,.51,.31),ice,.15)
    box((0,-1.487,.55),(2.27,.23,.63),wood,.1)
    box((0,-1.485,.853),(2.28,.25,.136),lightwood,.067)
    for x in (-.52,0,.52):
        star(x,-1.61,.57,.147,trim)

    def stool(h,rad):
        for x in (-1,1):
            for y in (-1,1):
                box((.7*rad*x,.6*rad*y,h*.44),(.135,.15,h*.91),wood,.06,rot=(y*.08,-x*.08,0))
        box((0,0,h-.19),(rad*1.72,rad*1.5,.28),wood,.11)
        box((0,0,h),(rad*2,rad*1.92,.17),lightwood,.084)

    part("stand",(365,266,595,452),(0,.82,0),-.08)
    stool(.62,.85)
    for lit in (True,False):
        part("lamp" if lit else "dark",(636,76,955,499),(3,.54,0),-.19)
        stool(1,.91)
        box((0,-.08,.708),(1.53,1.23,.37),wood,.07)
        box((0,-.706,.72),(1.35,.067,.273),lightwood,.043)
        ball((0,-.78,.72),(.095,.083,.086),trim)
        ball((0,0,1.17),(.49,.49,.108),"B96236")
        ball((0,0,1.48),(.35,.35,.36),teal)
        for z,rad in [(1.24,.29),(1.77,.2),(1.88,.17)]:
            ball((0,0,z),(rad,rad,.074),trim)
        box((0,0,1.92),(.12,.12,.43),wood)
        def shade(t,a):
            radius=.77-.318*t+.013*cos(a*28)
            return radius*cos(a),radius*sin(a),t*.866
        lathe(layer,'Pleated shade',root,(0,0,1.971),color("+FFB739" if lit else "DD8157"),shade,rows=33,sides=112)
        for z,rad in [(1.993,.768),(2.807,.478)]:
            rope([(rad*cos(i*tau/80),rad*sin(i*tau/80),z) for i in range(80)],"FFCC6B",.038,True)
        star(0,-.671,2.412,.18,"+FFF1A4" if lit else trim)
        rope([(.48,0,2.05),(.48,0,1.6)],trim,.015)
        ball((.48,0,1.61),(.057,.057,.091),trim)
        ball((0,0,2.88),(.102,.102,.127),trim)

    part("book",(360,178,600,378),(0,.675,.728),-.13)
    root.rotation_euler.x=-.26
    for y,mat in [(.133,"9C2243"),(0,"FFE7AB"),(-.122,"C32248")]:
        cover=mat!="FFE7AB"
        box((0,y,.509),(1.3 if cover else 1.24,.069 if cover else .21,1.00 if cover else .935),mat,.032)
    box((-.574,-.01,.513),(.168,.33,1.02),"8F2041",.068)
    for z in (.164,.846):
        box((-.572,-.176,z),(.15,.024,.065),trim,.01)
    for z in (.116,.902):
        box((.054,-.168,z),(.966,.02,.026),trim,.009)
    for x in (-.416,.534):
        box((x,-.168,.505),(.026,.02,.815),trim,.009)
    star(.06,-.177,.51,.33,"FFCF49")

    part("open",(322,414,638,640),(0,-3.18,.15),0)
    for s in (-1,1):
        tilt=-s*.18
        for z,mat in [(.11,"A61A3C"),(.193,"FFF3C7")]:
            box((s*.583,0,z+.184),(1.172,1.215,.125),mat,.055,rot=(.39,tilt,0))
        for j in range(3):
            box((s*.61,-.3+j*.174,.347+j*.071),(.666,.03,.021),"CA7F57",.01,rot=(.39,tilt,0))
        ball((s*.54,.298,.622),(.212,.17,.036),sea if s<0 else "FFA746").rotation_euler.x=.39
    box((.045,-.51,.231),(.108,.48,.06),"CD274A",.029,rot=(.39,0,-.22))

    for sleepy in (False,True):
        part("asleep" if sleepy else "sprout",(460,281,730,615),(1.115,-2.61,.153))
        green,leaf,eye="7BCC16","A1E81D","271527"
        ball((0,0,.584),(.676,.587,.622),green)
        for s in (-1,1):
            ball((s*.277,-.06,.105),(.205,.225,.124),"639416")
            ball((s*.603,-.21,.41),(.162,.16,.19),green,s*-.47)
            x=s*.226
            if sleepy:
                rope([(x+.097*i/8,-.565,.688+.055*(i/8)**2) for i in range(-8,9)],eye,.022)
            else:
                ball((x,-.547,.695),(.092,.055,.126),eye)
                ball((x-.017,-.603,.74),(.032,.014,.039),"+FFFFFF")
                ball((x+.033,-.599,.644),(.015,.009,.017),"FFEAD1")
            ball((s*.358,-.50,.557),(.078,.021,.036),"FF6368",s*.15)
            ball((s*.258,.03,1.587),(.326,.128,.139),leaf,-s*.34)
            rope([(s*(.047+i*.043),-.102,1.491+i*.016) for i in range(11)],"689811",.012)
        rope([(0,.08*i/12,1.09+.444*i/12) for i in range(13)],"7FAD1A",.046)
        if sleepy:
            ball((0,-.58,.535),(.049,.021,.039),eye)
        else:
            rope([(.091*i/8,-.584,.55+.037*(i/8)**2) for i in range(-8,9)],eye,.018)

if args.breakfast:
    from breakfast_set import kitchen
    light("Morning",(0,2.4,4),(0,0,.4),"FFEAB3",350,4.2)
    kitchen(part,box,ball,rope,star,vessel)
    visible={'kitchen','cup','milk','carrot','plate'}
else:
    bedroom()
    visible=set(layers)-{'open','dark','asleep'}
for name,(coll,_) in layers.items():
    coll.hide_render=coll.hide_viewport=name not in visible
r.filepath="//preview/"
if not args.preview:
    filename = "Breakfast.blend" if args.breakfast else "Bedtime.blend"
    bpy.ops.wm.save_as_mainfile(filepath=str(out/filename), compress=True)
r.use_border=r.use_crop_to_border=True
for name,(coll,(x,y,right,bottom)) in layers.items():
    for obj,_ in layers.values():
        obj.hide_render=obj!=coll
    r.border_min_x,r.border_max_x=x/960,right/960
    r.border_min_y,r.border_max_y=1-bottom/640,1-y/640
    r.filepath=str(out/(name+'.png'))
    bpy.ops.render.render(write_still=True)
