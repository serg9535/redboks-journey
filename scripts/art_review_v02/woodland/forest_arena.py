"""Original editable woodland battle set. Render: blender -b --python this.py."""
import bpy, math, random, sys
from pathlib import Path
from mathutils import Vector
from math import sin, cos, pi
from random import uniform
RNG=random.Random(82619)
random.seed(82619)
ROOT=Path(__file__).resolve().parents[3]
OUT=ROOT/'docs/2.5d/art-review-v02/woodland'
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
for c in list(bpy.data.collections):
    if c.name!='Collection' and not c.objects: bpy.data.collections.remove(c)
sc=bpy.context.scene

def col(name):
    c=bpy.data.collections.new(name);sc.collection.children.link(c);return c
terrain=col('01 | Quiet moss clearing')
distant=col('02 | Distant woodland')
trees=col('03 | Sculpted border trees')
details=col('04 | Rocks, ferns, mushrooms')
studio=col('05 | Camera and soft lights')
def lin(x): return x/12.92 if x<.04045 else ((x+.055)/1.055)**2.4
def rgb(h): return tuple(lin(int(h[i:i+2],16)/255) for i in [0,2,4])
def material(name,h,rough=.82):
    m=bpy.data.materials.new(name);m.diffuse_color=(*rgb(h),1);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=m.diffuse_color;p.inputs['Roughness'].default_value=rough
    return m
grass=material('Moss | soft olive','91a868')
p=grass.node_tree.nodes.get('Principled BSDF')
n=grass.node_tree.nodes;L=grass.node_tree.links
tc=n.new('ShaderNodeTexCoord');sep=n.new('ShaderNodeSeparateXYZ');L.new(tc.outputs['Object'],sep.inputs[0])
# World-space organic meadow field, with low contrast where actors stand.
noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=.48;noise.inputs['Detail'].default_value=2.;noise.inputs['Roughness'].default_value=.55;L.new(tc.outputs['Object'],noise.inputs['Vector'])
r=n.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.16;r.color_ramp.elements[0].color=(*rgb('8d9f63'),1)
r.color_ramp.elements[1].position=.82;r.color_ramp.elements[1].color=(*rgb('b5b879'),1)
L.new(noise.outputs['Fac'],r.inputs[0]);L.new(r.outputs['Color'],p.inputs['Base Color'])
wood=[material('Bark | honey '+str(i),v) for i,v in enumerate(['75553c','886346','9b7450','aa8560'])]
leaf=[material('Canopy | '+str(i),v) for i,v in enumerate(['416e53','56835b','6f925d','87a968','a0b775','84a58c','659184'])]
rock=[material('Pebble | '+str(i),v) for i,v in enumerate(['9a9b87','b3ad93','7c8274','c2bea1'])]
stem=material('Mushroom | oat','e5cfa5'); capRed=material('Mushroom | terracotta','c27955');capGold=material('Mushroom | ochre','d7a252')
flower=[material('Flower | '+str(i),h) for i,h in enumerate(['edd29a','c9948d','f4e3ba'])]
flowercenter=material('Flower | gold center','bd8b46')
pathmat=material('Moss | shaded outer path','9dac6d')
soil=material('Roots | rich earth','8b7050')
pondmat=material('Quiet mint foliage','83ad87')
def rehome(o,c):
    for old in list(o.users_collection): old.objects.unlink(o)
    c.objects.link(o);return o
# Shared smooth sphere geometry, but distinct editable transforms and materials.
bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=16)
base=bpy.context.object.data.copy();base.name='Reusable sculpted sphere mesh'
for p0 in base.polygons:p0.use_smooth=True
bpy.data.objects.remove(bpy.context.object,do_unlink=True)
sphere_mesh={}
def sph(name,loc,scale,mat,c,rot=None):
    if mat.name not in sphere_mesh:
        mesh=base.copy();mesh.materials.append(mat);sphere_mesh[mat.name]=mesh
    ob=bpy.data.objects.new(name,sphere_mesh[mat.name]);c.objects.link(ob)
    ob.location=loc;ob.scale=scale
    if rot: ob.rotation_euler=rot
    return ob
def branch(name,a,b,ra,rb,mat,c):
    v=Vector(b)-Vector(a)
    bpy.ops.mesh.primitive_cone_add(vertices=12,radius1=ra,radius2=rb,depth=v.length,location=(Vector(a)+Vector(b))/2)
    ob=bpy.context.object;ob.name=name;rehome(ob,c);ob.rotation_mode='QUATERNION'
    ob.rotation_quaternion=v.to_track_quat('Z','Y')
    ob.data.materials.append(mat)
    bevel=ob.modifiers.new('Soft clay edge','BEVEL');bevel.width=min(.07,rb*.35);bevel.segments=2
    for p0 in ob.data.polygons:p0.use_smooth=True
    return ob
def ground():
    verts=[];faces=[];N=44;R=25
    for j in range(N+1):
        for i in range(N+1):
            x=-R+2*R*i/N;y=-R+2*R*j/N
            # Calm flat combat zone, subtly rising toward the trees.
            edge=max(0,min(1,(math.hypot(x*.85,y*.75)-5)/5))
            z=.10*sin(x*.5)*cos(y*.55)*edge+.26*edge
            verts.append((x,y,z))
    for j in range(N):
        for i in range(N):
            a=j*(N+1)+i;faces.append((a,a+1,a+N+2,a+N+1))
    me=bpy.data.meshes.new('Continuous meadow');me.from_pydata(verts,[],faces);me.update()
    ob=bpy.data.objects.new('Meadow | continuous edit mesh',me);terrain.objects.link(ob);me.materials.append(grass)
    for p0 in me.polygons:p0.use_smooth=True
ground()
# Rounded turf hummocks at back. Their dark bases aren't part of combat ground.
for i,(x,y) in enumerate([(-9,6),(-5,9),(-1,11),(3.8,10),(8,7.8),(-12,10),(12,11)]):
    sph('Mossy distant bank',(x,y,-.55),(3.4,2.4,1.3),leaf[4 if i%2 else 3],distant)

def tree(x,y,h,w,seed,far=False):
    rnd=random.Random(seed);c=distant if far else trees
    m=wood[rnd.randrange(len(wood))]
    lean=rnd.uniform(-.28,.28);basez=.20
    a=(x,y,basez-.06);b=(x+lean*0.35,y+.03,h*.40);d=(x+lean,y+.10,h*.76)
    branch('Tapered trunk',a,b,w*.19,w*.13,m,c)
    branch('Rounded trunk top',b,d,w*.13,w*.078,m,c)
    sph('Trunk collar',b,(w*.14,w*.14,w*.15),m,c)
    for i in range(3):
        t=i*2*pi/3+rnd.uniform(-.4,.4)
        endpoint=(x+lean+cos(t)*w*.48,y+sin(t)*w*.43,h*(.78+rnd.uniform(-.05,.05)))
        base2=(x+lean*.7,y,h*.40+rnd.uniform(.10,.35))
        branch('Rounded lateral branch',base2,endpoint,w*.055,w*.035,m,c)
    if not far:
        for i in range(4):
            t=i*pi/2+rnd.uniform(-.20,.20)
            end=(x+cos(t)*w*.40,y+sin(t)*w*.3,.26)
            branch('Moss-set root',end,(x,y,.6),w*.04,w*.10,m,c)
    # Large asymmetrical smooth clay lobes. Back trees have muted colors.
    cs=[5,6,2] if far else [0,1,2,3,4];main=leaf[rnd.choice(cs)]
    sph('Main rounded crown',(x+lean,y,h*.91),(w*.66,w*.58,h*.29),main,c)
    for i in range(7):
        a0=2*pi*i/7+rnd.uniform(-.2,.2);l=rnd.uniform(.37,.52)*w
        z=h*(.84+rnd.uniform(-.1,.10));r1=rnd.uniform(.36,.49)*w
        sph('Clay canopy lobe',(x+lean+cos(a0)*l,y+sin(a0)*l,z),(r1,r1*rnd.uniform(.83,1.1),h*rnd.uniform(.17,.23)),leaf[rnd.choice(cs)],c)
    sph('Canopy tip',(x+lean*.5,y-.1,h*1.12),(w*.37,w*.40,h*.18),leaf[rnd.choice(cs[-2:])],c)
# Distant row, hazy sage silhouettes between prominent trees.
for i,(x,y,h,w) in enumerate([(-11,11,5.1,2.9),(-7,12,4.6,2.5),(-3.7,12,5.5,2.7),(0,14,4.8,2.7),(3.8,13,5.2,2.7),(7.7,12,4.6,2.6),(11,11,5.0,3.0)]):tree(x,y,h,w,100+i,True)
for i,(x,y,h,w) in enumerate([(-8,4.6,4.4,3.0),(-6.7,7.6,4.8,3.2),(-3.8,9.3,4.2,2.55),(-.7,10.8,3.7,2.6),(2.3,10,4.5,2.6),(5.5,8.2,4.8,3.0),(7.8,4.6,4.2,3.1),(9.8,8.6,5.2,3.3),(-10,1.2,5.1,2.9)]):tree(x,y,h,w,300+i)
# Moss shrubs along the edges. Avoid actor silhouettes and card areas.
def bush(x,y,s,idx=0):
    for k in range(5):
        a=k*2*pi/5+idx*.2
        sph('Rounded low shrub',(x+cos(a)*s*.36,y+sin(a)*s*.27,.33+s*.1),(s*.47,s*.38,s*.43),leaf[(idx+k+1)%5],details)
    sph('Shrub crown',(x,y,.4+s*.2),(s*.55,s*.48,s*.41),leaf[(idx+3)%5],details)
for i,(x,y,s) in enumerate([(-7.3,2.4,1.05),(-6.8,5.4,.9),(-4.3,7.3,.7),(-1.4,8.2,.6),(1,8.4,.85),(4.2,7,.65),(6.7,5.3,.8),(8,1.6,1.18),(-8.1,-3.6,.6),(8.2,-4.7,.65)]):bush(x,y,s,i)
# Pebbles in small quiet groups around the perimeter; no busy center.
for i in range(38):
    a0=RNG.uniform(0,2*pi);r0=RNG.uniform(6.6,8.9);x=r0*cos(a0);y=r0*sin(a0)*.92
    if abs(x)<5.4 and y<-4: continue
    s=RNG.uniform(.10,.31)
    sph('Rounded speckled stone',(x,y,.18+s*.24),(s*1.35,s*.8,s*.72),RNG.choice(rock),details,(RNG.uniform(0,.3),0,RNG.uniform(0,pi)))
# A stump and mushroom groups bring a friendly scale cue.
def stump(x,y,s):
    branch('Rounded old stump',(x,y,.09),(x,y,.62*s),.62*s,.55*s,wood[1],details)
    sph('End grain',(x,y,.64*s),(.55*s,.55*s,.055*s),wood[3],details)
    for r0 in [.20,.38]:
        bpy.ops.mesh.primitive_torus_add(major_radius=r0*s,minor_radius=.018*s,major_segments=24,minor_segments=6,location=(x,y,.685*s))
        ob=bpy.context.object;ob.name='Growth ring';rehome(ob,details);ob.data.materials.append(wood[2])
stump(-6.8,1.9,.8)
def mushroom(x,y,s,mat):
    sph('Mushroom stem',(x,y,.22+s*.18),(.12*s,.13*s,.24*s),stem,details)
    sph('Mushroom cap',(x,y,.23+s*.40),(.29*s,.26*s,.16*s),mat,details)
    sph('Mushroom underside',(x,y,.22+s*.33),(.26*s,.23*s,.045*s),stem,details)
    for j in range(4):
        t=j*2*pi/4+.4
        sph('Small cream dots',(x+cos(t)*s*.10,y+sin(t)*s*.09,.23+s*.535),(.049*s,.040*s,.019*s),stem,details)
for i,(x,y,s) in enumerate([(-6.8,-1.7,.85),(-6.2,-1.9,.57),(-6.9,-2.16,.52),(6.9,1.85,.89),(7.4,1.50,.62),(6.6,2.04,.53),(7.35,-4.4,.70)]):mushroom(x,y,s,capRed if i<4 else capGold)
def fern(x,y,s,seed):
    rnd=random.Random(seed)
    for k in range(6):
        a0=k*2*pi/6+rnd.uniform(-.13,.13)
        v=Vector((cos(a0)*.57*s,sin(a0)*.57*s,.38*s))
        ob=sph('Fern | broad sculpted leaf',(x+v.x*.45,y+v.y*.45,.18+v.z*.45),(.12*s,.42*s,.065*s),leaf[1+k%3],details)
        ob.rotation_mode='QUATERNION';ob.rotation_quaternion=v.to_track_quat('Y','Z')
for i,(x,y,s) in enumerate([(-7.5,-4.7,.7),(-6.3,3.4,.8),(7.7,-2.2,.8),(5.9,5.8,.7),(-8.1,1.4,.85),(8.2,2.8,.7),(-5.3,6.6,.6),(3.5,7.5,.5)]):fern(x,y,s,800+i)
for i in range(16):
    x=(-1 if i%2 else 1)*RNG.uniform(6.6,8.1);y=RNG.uniform(-5.5,5)
    s=RNG.uniform(.09,.17)
    for j in range(5):
        a=j*2*pi/5
        sph('Meadow blossom',(x+cos(a)*s*.55,y+sin(a)*s*.55,.23),(.62*s,.62*s,.34*s),flower[i%3],details)
    sph('Blossom center',(x,y,.23+s*.3),(.42*s,.42*s,.45*s),flowercenter,details)
# Flat moss clusters frame the quiet center without introducing obstacle cues.
for i in range(19):
    a0=RNG.uniform(0,2*pi);r0=RNG.uniform(5.5,8.0)
    x=r0*cos(a0);y=r0*sin(a0)*.95
    for j in range(3):
        sph('Soft low moss',(x+RNG.uniform(-.24,.24),y+RNG.uniform(-.18,.18),.11),(.27,.20,.045),pathmat,details)
# Soft clay lighting and a real oblique ortho camera; no baked character/UI.
def aim(ob,at):ob.rotation_euler=(Vector(at)-ob.location).to_track_quat('-Z','Y').to_euler()
camd=bpy.data.cameras.new('Battle orthographic');camd.type='ORTHO';camd.ortho_scale=17.7
cam=bpy.data.objects.new('Battle orthographic',camd);studio.objects.link(cam);cam.location=(0,-21,11.8);aim(cam,(0,2.4,1.7));sc.camera=cam
def light(name,loc,power,size,h,target):
    d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=rgb(h)
    ob=bpy.data.objects.new(name,d);studio.objects.link(ob);ob.location=loc;aim(ob,target)
light('Warm morning key',(-9,-7,15),2300,9,'ffe7c0',(0,1,0))
light('Cool sky fill',(8,-3,10),1400,10,'dbeaff',(0,2,0))
light('Soft canopy rim',(-2,12,11),2700,8,'fff3d4',(0,2,0))
sc.world=bpy.data.worlds.new('Woodland sky');sc.world.use_nodes=True
bg=sc.world.node_tree.nodes['Background'];bg.inputs[0].default_value=(*rgb('d7e5d6'),1);bg.inputs[1].default_value=.35
sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.cycles.samples=24;sc.cycles.use_denoising=True
sc.render.threads_mode='FIXED';sc.render.threads=6
sc.render.resolution_x=960;sc.render.resolution_y=640;sc.render.resolution_percentage=100
sc.render.film_transparent=False;sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGB'
sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast';sc.view_settings.exposure=.22
sc.render.filepath=str(OUT/'forest-arena.png')
# Camera view out of the box when opened in Blender.
for ws in bpy.data.workspaces:
    for screen in ws.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                area.spaces.active.region_3d.view_perspective='CAMERA';area.spaces.active.shading.color_type='MATERIAL'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'Forest-Arena-v01.blend'),compress=True)
bpy.ops.render.render(write_still=True)
print('COMPLETE',len(bpy.data.objects),'objects',sc.render.filepath)
