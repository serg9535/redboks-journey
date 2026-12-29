"""Palette alternative only: load immutable v01, retain the exact geometry and camera."""
from pathlib import Path
import bpy
ROOT=Path(__file__).resolve().parents[3]
OUT=ROOT/'docs/2.5d/art-review-v02/woodland'
bpy.ops.wm.open_mainfile(filepath=str(OUT/'Forest-Arena-v01.blend'))
sc=bpy.context.scene
def lin(x):return x/12.92 if x<.04045 else ((x+.055)/1.055)**2.4
def rgb(h):return tuple(lin(int(h[i:i+2],16)/255)for i in [0,2,4])
def recol(name,h):
    m=bpy.data.materials[name]
    m.diffuse_color=(*rgb(h),1)
    m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=m.diffuse_color
for i,h in enumerate(['38713d','538735','70a33b','96ba47','b0c85a','72a774','5d9c6e']):
    recol('Canopy | '+str(i),h)
for i,h in enumerate(['78522f','966539','a67646','c28e55']):
    recol('Bark | honey '+str(i),h)
for i,h in enumerate(['a2a08a','c0b79b','818e68','d1c5a5']):
    recol('Pebble | '+str(i),h)
recol('Mushroom | oat','f4dbab');recol('Mushroom | terracotta','df7552');recol('Mushroom | ochre','e6ae42')
for i,h in enumerate(['f4d379','ea9584','f7e9bc']): recol('Flower | '+str(i),h)
recol('Flower | gold center','e7a249');recol('Moss | shaded outer path','8eaa4f')
m=bpy.data.materials['Moss | soft olive'];n=m.node_tree.nodes;L=m.node_tree.links
p=n.get('Principled BSDF')
oldr=next(o for o in n if o.type=='VALTORGB')
tc=next(o for o in n if o.type=='TEX_COORD')
noise=next(o for o in n if o.type=='TEX_NOISE')
oldr.color_ramp.elements[0].color=(*rgb('799a41'),1)
oldr.color_ramp.elements[1].color=(*rgb('b1bd65'),1)
# Soft gold earth clearing shaped in world space. Keep the centre smooth.
sand=n.new('ShaderNodeValToRGB');sand.label='Warm sandy trail'
sand.color_ramp.elements[0].position=.16;sand.color_ramp.elements[0].color=(*rgb('cfaa64'),1)
sand.color_ramp.elements[1].position=.84;sand.color_ramp.elements[1].color=(*rgb('e5c88c'),1)
L.new(noise.outputs['Fac'],sand.inputs[0])
scale=n.new('ShaderNodeVectorMath');scale.operation='MULTIPLY';scale.inputs[1].default_value=(.165,.110,0)
L.new(tc.outputs['Object'],scale.inputs[0])
dist=n.new('ShaderNodeVectorMath');dist.operation='LENGTH';L.new(scale.outputs['Vector'],dist.inputs[0])
# Slight waviness in the broad edge, not individual texture on the floor.
warp=n.new('ShaderNodeMath');warp.operation='MULTIPLY';warp.inputs[1].default_value=.22
L.new(noise.outputs['Fac'],warp.inputs[0])
sum0=n.new('ShaderNodeMath');sum0.operation='ADD';L.new(dist.outputs['Value'],sum0.inputs[0]);L.new(warp.outputs[0],sum0.inputs[1])
mask=n.new('ShaderNodeMapRange');mask.interpolation_type='SMOOTHERSTEP';mask.clamp=True
mask.inputs['From Min'].default_value=.83;mask.inputs['From Max'].default_value=1.28
mask.inputs['To Min'].default_value=1.;mask.inputs['To Max'].default_value=0.
L.new(sum0.outputs[0],mask.inputs['Value'])
mix=n.new('ShaderNodeMixRGB');mix.blend_type='MIX';mix.label='Soft moss-to-sand transition'
L.new(mask.outputs['Result'],mix.inputs[0]);L.new(oldr.outputs['Color'],mix.inputs[1]);L.new(sand.outputs['Color'],mix.inputs[2])
L.new(mix.outputs[0],p.inputs['Base Color'])
for name,power,h in [('Warm morning key',2900,'ffe3ab'),('Cool sky fill',1600,'ecf8e9'),('Soft canopy rim',2850,'ffdfaa')]:
    d=bpy.data.lights[name];d.energy=power;d.color=rgb(h)
bg=sc.world.node_tree.nodes['Background'];bg.inputs[0].default_value=(*rgb('dbe7cf'),1);bg.inputs[1].default_value=.47
sc.view_settings.exposure=.33
sc.render.filepath=str(OUT/'forest-arena-v02.png')
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'Forest-Arena-v02.blend'),compress=True)
bpy.ops.render.render(write_still=True)
print('COMPLETE',len(bpy.data.objects),'objects')
