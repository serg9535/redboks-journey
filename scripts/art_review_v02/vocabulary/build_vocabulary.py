"""Original 2.5D studies of Redbok's forest vocabulary, not runtime assets."""
from pathlib import Path
import sys
from math import sin,cos,pi,radians,sqrt
import bpy
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[3]
sys.path[:0]=[str(ROOT/'scripts/npc_review'),str(ROOT/'scripts'),str(ROOT/'scripts/art_review_v02/props')]
from clay import Clay, finish, wash, rgb, blend, step
from build import studio, DIRECTIONS

OUT=ROOT/'docs/2.5d/art-review-v02/vocabulary'
def pigment(name,color,rough=.52,paint=False):
    return finish(name,color,rough,.18,paint=paint,grain=True)

def leaf(c,name,pos,L,W,ang,base='5d9b36',tip='a7cd53',depth=.07):
    mat=pigment(name+' pigment',base,.53,True)
    vein=pigment(name+' vein','4f8435',.58)
    def shape(t,a):
        u=step(t)
        r=sin(pi*t)**.86*(1.12-.22*u)
        curl=.05*sin(pi*u)-.04*u*u
        return W*r*cos(a), depth*r*sin(a)+curl, L*u
    ob=c.form(name,pos,mat,shape,wash(base,tip),rows=40,sides=64)
    ob.rotation_euler.y=ang
    # Draw embossed centre and small forked veins with local rotated points transformed
    x,y,z=pos
    def p(u,v=0):
        zz=L*u;xx=W*v
        radius=(2*sqrt(max(0,u*(1-u))))**.86*(1.12-.22*u)
        yy=-depth*radius*sqrt(max(0,1-(v/max(radius,.001))**2))+.05*sin(pi*u)-.04*u*u-.010
        return (x+cos(ang)*xx+sin(ang)*zz,y+yy,z-sin(ang)*xx+cos(ang)*zz)
    c.stroke(name+' main vein',vein,[p(.10),p(.30),p(.57),p(.80),p(.95)],.013,[.4,1,1,.75,.22])
    for s in (-1,1):
        for i,u in enumerate((.33,.55,.72)):
            c.stroke(name+' lateral vein '+str(s)+' '+str(i),vein,[p(u),p(u+.09,s*.35),p(u+.135,s*.53)],.009,[.8,1,.14])
    return ob

def face(c,z,w=.104,h=.15):
    c.eyes(.22,z,w,h,(.34,z-.18,.10,.055),setback=.008)
    c.smile(z-.23,.11,.057,.024)
    # Friendly determined eyebrows preserve the pixel character without scary teeth.
    for s in (-1,1):
        c.line('Leaf brow '+str(s),c.ink,[(s*.13,z+.178),(s*.215,z+.213),(s*.30,z+.211)],.025,.01,[.40,1,.50])

def feet_arms(c,footmat,handmat,center=.65,width=.61):
    c.section('Paws and boots')
    for s in (-1,1):
        c.lump('Boot '+str(s),(s*.27,-.052,.13),(.23,.25,.124),footmat,.83,roll=s*.18)
        c.lump('Arm '+str(s),(s*(width-.015),0,center),(.18,.18,.17),handmat,.78,lean=s*.40)
        c.lump('Palm '+str(s),(s*(width+.055),-.083,center-.065),(.14,.155,.145),handmat,.85)
        c.lump('Thumb '+str(s),(s*(width-.052),-.18,center-.09),(.062,.065,.09),handmat,.92,lean=-s*.28)

def sprout(c):
    green=pigment('Pea clay','85b734',.55,True)
    paws=pigment('Pea green mittens','4a923a')
    trunk=pigment('Young stem','4c8830')
    c.body('Round seedling',.76,(.65,.53,.60),green,.93,-.14,wash('4e9a29','bdda56'))
    face(c,.87,.104,.147)
    feet_arms(c,paws,paws,.60,.63)
    c.section('Sprout crown')
    c.stroke('Seedling stem',trunk,[(0,0,1.30),(0,0,1.49),(-.035,0,1.65)],.052,[1,.82,.6])
    leaf(c,'Left seed leaf',(-.018,0,1.55),.55,.208,-1.08,'5a9a2c','afd45a')
    leaf(c,'Right seed leaf',(.015,0,1.55),.56,.20,1.08,'62a52d','bfdd59')
    c.section('Seed marks')
    for i,(x,z) in enumerate([(-.35,1.15),(-.21,1.21),(-.43,1.075)]):
        c.patch('Pale seed fleck '+str(i),c.white,x,z,.025+.003*i,.015,.003,.006)

def mushroom(c):
    ivory=pigment('Vanilla stem','f8d7a2',.60,True)
    foot=pigment('Toast foot','dbab78');hand=pigment('Cream paw','f0ca92')
    capmat=pigment('Paprika mushroom cap','cb3b4c',.48,True)
    spots=pigment('Ivory almond spots','f8e5ba',.56)
    c.body('Rounded stout stem',.66,(.55,.44,.49),ivory,.82,-.10,wash('d9af7a','ffe6ba'))
    face(c,.77,.101,.135)
    feet_arms(c,foot,hand,.57,.53)
    c.section('Mushroom cap')
    # Smooth bell cap: underside tucked, dome broad at base.
    def capshape(t,a):
        u=step(t)
        # closed poles, wide clay band near base
        r=sin(pi*t)**.74*(1.27-.50*u)
        return .74*r*cos(a),.59*r*sin(a), .82*u
    def capcolor(t,a,p):
        u=step(t)
        return blend(rgb('9f2842'),rgb('ec6461'),u*.8+.17*sin(a))
    c.form('Crimson bell cap',(0,0,1.05),capmat,capshape,capcolor,rows=52,sides=88)
    c.lump('Soft underside rim',(0,0,1.155),(.584,.458,.106),foot,.83)
    # Sculpted spots carefully placed at true cap surface at varying ring heights.
    for i,(t,a,sx,sz) in enumerate([(0.68,-1.62,.145,.12),(.42,-2.16,.104,.082),(.43,-.90,.12,.08),(.54,0.12,.093,.076),(.49,1.4,.15,.105),(.69,2.4,.10,.09),(.39,2.95,.10,.082),(.75,-.10,.10,.082)]):
        X,Y,Z=capshape(t,a)
        p=Vector((X,Y,1.05+Z))
        # Orient the thin oval cap spot to its outward tangent.
        normal=Vector((X/(.74**2),Y/(.59**2),max(-.15,(Z-.24)/(.46**2)))).normalized()
        o=c.lump('Almond cap spot '+str(i),tuple(p+normal*.017),(sx,.027,sz),spots,.86,rows=20,sides=32)
        o.rotation_euler=normal.to_track_quat('-Y','Z').to_euler()

def leafling(c):
    green=pigment('Leaf face','90bf38',.54,True)
    foot=pigment('Moss boots','5b9135');hand=pigment('Leaf paws','70a63a')
    stem=pigment('Leaf rib','4f8630')
    # Readable silhouette: one tall central leaf and two side lobes around a little face.
    c.body('Leaf bun',.70,(.55,.44,.50),green,.86,-.12,wash('5e9f2d','bada58'))
    face(c,.78,.103,.139)
    feet_arms(c,foot,hand,.61,.54)
    c.section('Leaf headdress')
    leaf(c,'Central pointed blade',(-.04,.08,1.02),.91,.37,.28,'63a02e','b8d84d',.106)
    leaf(c,'Left leaf lobe',(-.20,.04,.99),.65,.226,-.95,'4d9331','a9cd47',.092)
    leaf(c,'Right leaf lobe',(.24,.09,.96),.67,.228,1.06,'58982b','b4d751',.095)
    c.stroke('Back leaf stem',stem,[(0,.41,.42),(.03,.46,.74),(.02,.47,1.09)],.032,[.36,1,.65])

def render_one(key,builder):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene;c=Clay(s,key.title().replace('_',''))
    builder(c);studio(s,c.root)
    s.camera.data.ortho_scale=2.35
    s.cycles.samples=12;s.render.threads_mode='FIXED';s.render.threads=3
    folder=OUT/key;folder.mkdir(parents=True,exist_ok=True)
    blend=folder/(key+'.blend')
    bpy.ops.wm.save_as_mainfile(filepath=str(blend),compress=True)
    bpy.ops.wm.open_mainfile(filepath=str(blend),load_ui=False)
    s=bpy.context.scene;root=s.objects[key.title().replace('_','')+'_Root']
    assert s.camera.data.type=='ORTHO' and s.render.film_transparent and not bpy.data.libraries
    parts=[o for o in root.children_recursive if o.type in ('MESH','CURVE')]
    assert len(parts)>=15 and all(o.data.materials for o in parts)
    print(f'REOPEN OK {key}: {len(parts)} editable parts',flush=True)
    for label,angle in DIRECTIONS:
        root.rotation_euler.z=radians(angle)
        s.render.filepath=str(folder/(label+'.png'))
        bpy.ops.render.render(write_still=True)

if __name__=='__main__':
    for key,builder in [('forest_00',sprout),('forest_01',mushroom),('forest_04',leafling)]:
        render_one(key,builder)
