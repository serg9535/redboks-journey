"""Original fictional toy art, no real weapon function. Review only."""
from pathlib import Path
import sys
from math import sin, cos, pi, radians
import bpy
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[3]
sys.path[:0]=[str(ROOT/'scripts/npc_review'),str(ROOT/'scripts')]
from clay import Clay, finish, wash, rgb, blend, step
from build import studio
from build_redbok import solid

OUT=ROOT/'docs/2.5d/art-review-v02/props'

def pigment(name, color, rough=.48):
    return finish(name,color,rough,.18,grain=True)

def leaf(c,name,origin,mat,L,W,angle=0,depth=.085):
    """Rounded teardrop loft silhouette; ornamental clay leaf."""
    def shape(t,a):
        u=step(t)
        rr=sin(pi*t)**.88*(1.17-.33*u)
        return W*rr*cos(a), depth*rr*sin(a)-.045*sin(pi*u), L*u
    ob=c.form(name,origin,mat,shape,rows=28,sides=48)
    ob.rotation_euler.y=angle
    return ob

def jewel(c,name,position,color,radius,length,lean=0):
    """Large bevelled chubby gem, deliberately ornamental."""
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=1,location=(0,0,0))
    ob=bpy.context.object
    for coll in list(ob.users_collection): coll.objects.unlink(ob)
    c.coll.objects.link(ob); ob.parent=c.parent; ob.location=Vector(position)-c.origins[c.parent]
    ob.name=name; ob.scale=(radius,.78*radius,length); ob.rotation_euler.y=lean
    ob.data.materials.append(pigment(name+' pigment',color,.31))
    for poly in ob.data.polygons: poly.use_smooth=False
    bev=ob.modifiers.new('Soft crystal edges','BEVEL');bev.width=.05;bev.segments=2
    return ob

def sword(c):
    # Chunky silver-leaf toy shape from the pixel reference; diagonal for hand silhouettes.
    red=pigment('Berry red grip','cc3547'); gold=pigment('Honey clay','f7bd4c')
    silver=pigment('Moonstone','c6d5e0',.32); shade=pigment('Slate edge','8399ae')
    cream=pigment('Moonlit vein','eef8fc',.37); green=pigment('Tiny green charm','67a344')
    pivot=c.pivot('Toy pivot',(0,0,.98))
    # local design values in global rest coordinates before root pivot turn
    c.lump('Red handle',(0,0,.51),(.104,.12,.27),red,.77)
    c.lump('Round pommel',(0,0,.25),(.147,.14,.12),gold,.82)
    for i in range(3):
        c.lump('Grip band '+str(i),(0,0,.39+i*.135),(.119,.132,.029),gold,.75)
    c.lump('Rounded guard',(0,0,.77),(.325,.145,.096),gold,.74)
    for s in (-1,1):
        c.lump('Guard button '+str(s),(s*.302,0,.77),(.12,.13,.115),gold)
    leaf(c,'Slate toy leaf', (0,0,.81),shade,1.02,.244,depth=.095)
    leaf(c,'Silver leaf face',(0,-.041,.87),silver,.94,.201,depth=.081)
    c.stroke('Pale raised leaf vein',cream,[(0,-.115,.96),(.0,-.162,1.28),(0,-.142,1.59),(0,-.085,1.76)],.026,[.8,1,.85,.25])
    c.stroke('Branch vein left',cream,[(-.135,-.12,1.17),(-.057,-.159,1.23),(0,-.163,1.31)],.018,[.4,1,.8])
    c.stroke('Branch vein right',cream,[(.153,-.119,1.35),(.054,-.157,1.39),(0,-.15,1.48)],.018,[.3,1,.8])
    c.lump('Tiny leaf charm',(0,-.148,.77),(.057,.025,.048),green)
    pivot.rotation_euler.y=radians(37)

def crystal(c):
    purple=pigment('Mulberry glaze','8051ac');blue=pigment('Indigo glaze','486ebd')
    teal=pigment('Lagoon crystal','51d7d9',.29); gold=pigment('Honey collar','fac973')
    pivot=c.pivot('Magic wand pivot',(0,0,.98))
    c.lump('Violet clay handle',(0,0,.60),(.122,.123,.40),purple,.84)
    c.lump('Pommel',(0,0,.23),(.15,.15,.13),blue,.82)
    for i in range(3):
        c.lump('Honey wrap '+str(i),(0,0,.38+.13*i),(.136,.134,.037),gold,.72)
    c.lump('Blue crystal basket',(0,0,1.01),(.217,.189,.20),blue,.84)
    jewel(c,'Lagoon centre',(0,0,1.40),'51d7e9',.275,.40)
    jewel(c,'Small amethyst left',(-.234,.015,1.19),'9c85f5',.135,.24,-.56)
    jewel(c,'Small sapphire right',(.214,.018,1.19),'62a5ea',.119,.235,.38)
    c.lump('Honey seal',(0,-.18,.99),(.089,.035,.085),gold,.84)
    c.lump('Mint accent',(0,-.21,.99),(.047,.021,.051),teal,.8)
    pivot.rotation_euler.y=radians(33)

def breeze(c):
    # Whimsical wind charm, no mechanism; amorphous rounded cloud bloom, red/golden/green identity.
    red=pigment('Poppy charm','dc5356');gold=pigment('Honey cap','ffc75e')
    green=pigment('Fern cup','659d55');mint=pigment('Sky foam','a9e3ea',.4)
    sky=pigment('Blue wind','70baca',.37);cream=pigment('Sun white','effbf5',.44)
    pivot=c.pivot('Breeze charm pivot',(0,0,1.02))
    c.lump('Rounded red grip',(0,0,.57),(.135,.15,.34),red,.74)
    c.lump('Golden pommel',(0,0,.26),(.17,.17,.10),gold,.81)
    c.lump('Gold collar',(0,0,.87),(.219,.185,.10),gold,.79)
    c.lump('Fern blossom cradle',(0,0,1.06),(.325,.25,.24),green,.82)
    for s in (-1,1):
        leaf(c,'Cradle petal '+str(s),(s*.15,0,1.0),green,.42,.13,s*.72,.10)
    c.lump('Cloud centre',(0,-.032,1.38),(.315,.245,.31),mint,.92)
    for i, (x,z,rx,rz) in enumerate([(-.248,1.48,.20,.205),(.278,1.43,.22,.21),(-.068,1.68,.22,.17)]):
        c.lump('Cloud puff '+str(i),(x,-.015,z),(rx,.16,rz),mint,.89)
    # Engraved arc reads as wind at 72px.
    c.stroke('Whorl',sky,[(-.24,-.21,1.30),(.02,-.26,1.26),(.22,-.23,1.40),(.10,-.27,1.56),(-.07,-.24,1.48)],.025,[.5,1,1,1,.25])
    c.stroke('Cloud gleam',cream,[(-.28,-.152,1.49),(-.25,-.17,1.56),(-.12,-.20,1.62)],.027,[.3,1,.3])
    pivot.rotation_euler.y=radians(42)

def berry(c):
    wood=pigment('Warm cinnamon branch','b77946');wood2=pigment('Toasted bark','925536')
    foliage=pigment('Leaf clay','6fa950');light=pigment('Light fern','c2d975')
    red=pigment('Strawberry glaze','e74c6b',.43);dark=pigment('Raspberry glaze','a8355e',.43)
    pivot=c.pivot('Berry charm pivot',(0,0,.99))
    c.lump('Branch grip',(0,0,.59),(.122,.125,.36),wood,.78,lean=-.08)
    c.lump('Bark knot',(0,-.08,.41),(.069,.055,.098),wood2,.88)
    c.stroke('Branch curl',wood,[(0,0,.81),(-.095,0,1.04),(.06,0,1.30),(.03,.02,1.50)],.11,[1,.89,.62,.35])
    for s,z in [(-1,1.03),(1,1.16)]:
        leaf(c,'Side leaf '+str(s),(0,0,z),foliage,.46,.165,s*.92,.082)
    # Berries held in an open, ornamental cluster.
    for i,(x,y,z,rad) in enumerate([(-.21,-.014,1.48,.151),(.18,-.045,1.50,.166),(0,-.058,1.72,.168),(0,-.165,1.47,.177),(.07,.10,1.53,.145)]):
        c.lump('Berry '+str(i),(x,y,z),(rad,rad,.92*rad),red if i%2 else dark,.88)
    c.lump('Berry highlight',(-.05,-.314,1.53),(.048,.019,.032),light,.93)
    leaf(c,'Top aromatic leaf',(.07,.035,1.59),foliage,.34,.15,.95,.061)
    pivot.rotation_euler.y=radians(36)

def render_one(key, builder):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene
    c=Clay(s,key.title())
    builder(c)
    studio(s,c.root)
    s.cycles.samples=12
    s.render.threads_mode='FIXED';s.render.threads=3
    folder=OUT/key
    folder.mkdir(parents=True,exist_ok=True)
    blend=folder/(key+'.blend')
    bpy.ops.wm.save_as_mainfile(filepath=str(blend),compress=True)
    bpy.ops.wm.open_mainfile(filepath=str(blend),load_ui=False)
    s=bpy.context.scene;root=s.objects[key.title()+'_Root']
    assert s.camera.data.type=='ORTHO' and s.render.film_transparent and not bpy.data.libraries
    parts=[o for o in root.children_recursive if o.type in ('MESH','CURVE')]
    assert len(parts)>=10 and all(o.data.materials for o in parts)
    print(f'REOPEN OK {key}: {len(parts)} editable parts',flush=True)
    s.render.filepath=str(folder/'front.png')
    bpy.ops.render.render(write_still=True)

if __name__=='__main__':
    for key,builder in [('sword',sword),('crystal-wand',crystal),('breeze-charm',breeze),('berry-charm',berry)]:
        render_one(key,builder)
