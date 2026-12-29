"""Decorative magical effects, no damage/physics or implementation logic."""
from pathlib import Path
import sys
from math import sin,cos,pi,radians
import bpy
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[3]
sys.path[:0]=[str(ROOT/'scripts/npc_review'),str(ROOT/'scripts'),str(ROOT/'scripts/art_review_v02/props')]
from clay import Clay
from build import studio
from build_props import pigment,jewel,leaf

OUT=ROOT/'docs/2.5d/art-review-v02/props'
def crystal(c):
    pale=pigment('Ice pearl','d5fbff',.31)
    jewel(c,'Crystal bloom',(0,0,1.05),'63d6ec',.35,.61,.65)
    jewel(c,'Left little facet',(-.34,.04,.84),'85bffa',.17,.30,.34)
    jewel(c,'Right little facet',(.31,.035,1.26),'b59fe9',.14,.28,.48)
    c.lump('Star glint',(.19,-.29,1.35),(.078,.031,.067),pale)
    c.stroke('Star vertical',pale,[(.19,-.314,1.16),(.19,-.33,1.35),(.19,-.314,1.54)],.017,[.2,1,.2])
    c.stroke('Star horizontal',pale,[(.014,-.31,1.35),(.19,-.33,1.35),(.35,-.31,1.35)],.017,[.2,1,.2])
def wind(c):
    mint=pigment('Mint air','a4e0e5',.4)
    sky=pigment('Cloud blue','70bed4',.39)
    pale=pigment('Soft white','effaf9',.38)
    for i,(cz,r,phase,sh) in enumerate([(1.19,.47,.3,.85),(.76,.38,-.1,.71),(1.49,.28,.25,.58)]):
        pts=[]
        for j in range(12):
            u=j/11;a=phase+u*1.35*pi;rr=r*(1-.83*u)
            pts.append((.04+i*.04+rr*cos(a),0,cz+sh*rr*sin(a)))
        c.stroke('Wind curl '+str(i),mint if i!=1 else sky,pts,.09-i*.011,[.55]+[1]*9+[.60,.24])
    c.lump('Air bubble',(-.41,.03,1.03),(.05,.037,.05),pale)
    c.lump('Small air bubble',(.44,.02,1.45),(.037,.035,.038),pale)
def berry(c):
    red=pigment('Cherry glaze','e64b58',.39)
    dark=pigment('Dark cherry','b63453',.42)
    green=pigment('Spring stem','68aa47',.55)
    cream=pigment('Berry sheen','ffc6a5',.38)
    c.lump('Berry orb',(0,0,.98),(.53,.44,.53),red,.91)
    c.lump('Small berry shadow',(.20,.04,.72),(.32,.33,.32),dark,.88)
    c.stroke('Little stem',green,[(.03,0,1.43),(.05,0,1.61),(.16,0,1.71)],.034,[1,.9,.42])
    leaf(c,'Berry leaf',(.07,.015,1.55),green,.39,.17,1.04,.05)
    c.lump('Warm sheen',(-.20,-.35,1.22),(.112,.04,.079),cream,.90)
    c.lump('Sheen detail',(-.32,-.31,1.11),(.046,.026,.043),cream,.9)
for key,make in [('fx-crystal',crystal),('fx-wind',wind),('fx-berry',berry)]:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene;c=Clay(s,key.title());make(c);studio(s,c.root)
    s.cycles.samples=12;s.render.threads_mode='FIXED';s.render.threads=3
    folder=OUT/key;folder.mkdir(parents=True,exist_ok=True)
    blend=folder/(key+'.blend')
    bpy.ops.wm.save_as_mainfile(filepath=str(blend),compress=True)
    bpy.ops.wm.open_mainfile(filepath=str(blend),load_ui=False)
    s=bpy.context.scene;root=s.objects[key.title()+'_Root']
    parts=[o for o in root.children_recursive if o.type in ('MESH','CURVE')]
    assert len(parts)>=4 and all(o.data.materials for o in parts) and not bpy.data.libraries
    print(f'REOPEN OK {key}: {len(parts)} editable parts',flush=True)
    s.render.filepath=str(folder/'front.png');bpy.ops.render.render(write_still=True)
