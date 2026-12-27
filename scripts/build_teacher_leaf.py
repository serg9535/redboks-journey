"""Original Teacher Leaf 2.5D NPC draft. No runtime asset changes.
Run from game:
  ../tools/blender-4.5.18-windows-x64/blender.exe -b --python-exit-code 1 -P scripts/build_teacher_leaf.py -- --output docs/2.5d/teacher-v01
Model references only the project's npc_teacher.png and Redbok studio palette/light setup.
"""
import argparse
import math
from pathlib import Path
import sys
import bpy
from mathutils import Vector

def color(hexcode):
    def linear(x):
        return x/12.92 if x<=0.04045 else ((x+0.055)/1.055)**2.4
    return tuple(linear(int(hexcode[i:i+2],16)/255) for i in (0,2,4))+(1,)

def material(name, hexcode, rough=.42, grain=False):
    m=bpy.data.materials.new(name);m.diffuse_color=color(hexcode);m.use_nodes=True
    n=m.node_tree.nodes; l=m.node_tree.links; p=n.get("Principled BSDF")
    p.inputs["Base Color"].default_value=m.diffuse_color;p.inputs["Roughness"].default_value=rough
    p.inputs["Specular IOR Level"].default_value=.28
    if grain:
        tex=n.new("ShaderNodeTexNoise");tex.inputs["Scale"].default_value=95;tex.inputs["Detail"].default_value=2
        bump=n.new("ShaderNodeBump");bump.inputs["Strength"].default_value=.17;bump.inputs["Distance"].default_value=.002
        l.new(tex.outputs["Fac"],bump.inputs["Height"]);l.new(bump.outputs["Normal"],p.inputs["Normal"])
    return m

def main(output):
    output.mkdir(parents=True,exist_ok=False)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene;s.name="Teacher Leaf | original NPC draft"
    coll=bpy.data.collections.new("Teacher Leaf — editable parts");s.collection.children.link(coll)
    root=bpy.data.objects.new("Teacher_Leaf_Root",None);coll.objects.link(root);root.empty_display_size=.18
    def add(o,name,mat):
        o.name=name
        for c in list(o.users_collection):c.objects.unlink(o)
        coll.objects.link(o);o.parent=root;o.data.materials.append(mat)
        for p in o.data.polygons:p.use_smooth=True
        return o
    def egg(name,pos,scale,mat,rot=(0,0,0)):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=32,location=pos)
        o=bpy.context.object;o.scale=scale;o.rotation_euler=rot
        return add(o,name,mat)
    def ring(name,pos,rx,rz,tube,mat):
        # Elliptical handmade glasses / cap trim with constant-radius tubing.
        verts=[];faces=[];a=80;b=12
        for i in range(a):
            t=math.tau*i/a
            for j in range(b):
                u=math.tau*j/b
                verts.append((pos[0]+(rx+tube*math.cos(u))*math.cos(t),pos[1]+tube*math.sin(u),pos[2]+(rz+tube*math.cos(u))*math.sin(t)))
        for i in range(a):
            for j in range(b):
                faces.append((i*b+j,((i+1)%a)*b+j,((i+1)%a)*b+(j+1)%b,i*b+(j+1)%b))
        mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
        o=bpy.data.objects.new(name,mesh);coll.objects.link(o);return add(o,name,mat)
    def temple(name,points,mat):
        curve=bpy.data.curves.new(name,"CURVE");curve.dimensions="3D";curve.bevel_depth=.026;curve.bevel_resolution=4
        spl=curve.splines.new("BEZIER");spl.bezier_points.add(len(points)-1)
        for p,co in zip(spl.bezier_points,points):
            p.co=co;p.handle_left_type=p.handle_right_type="AUTO"
        ob=bpy.data.objects.new(name,curve);coll.objects.link(ob);ob.parent=root;curve.materials.append(mat)
    slate=material("Rounded slate clay","949BAD",.40,True)
    darker=material("Soft slate shadow","606B84",.48,True)
    light=material("Frosted cap","B3BACE",.40,True)
    dark=material("Soft charcoal frame","242D3A",.31)
    ivory=material("Warm ivory eyes","FFF6DD",.28)
    pupil=material("Deep ink pupils","141B2D",.20)
    catch=material("Eye catch light","FFFFFF",.18)
    blush=material("Peach cheeks","F27E70",.50)
    mouth=material("Warm dark smile","351D2C",.52)
    tongue=material("Rose tongue","EA5363",.39)
    leaf=material("Lime sprout","91CB32",.38,True)
    leafmid=material("Leaf vein","C7E65D",.40)
    egg("Main friendly stone",(0,0,1.00),(.79,.65,.76),slate)
    # Cap matches the sprite's shallow, shaded upper band. Slightly overlaps body.
    egg("Rounded cap",(0,.005,1.49),(.71,.59,.27),light)
    egg("Leaf badge",(.005,-.015,1.79),(.28,.225,.21),leaf,(0,.13,.0))
    egg("Leaf vein",(.008,-.211,1.80),(.035,.025,.115),leafmid,(0,-.26,0))
    for sign,side in [(-1,"L"),(1,"R")]:
        egg("Boot "+side,(sign*.36,-.015,.255),(.26,.31,.16),darker,(0,sign*.08,0))
        egg("Toe "+side,(sign*.36,-.13,.27),(.245,.23,.145),slate)
        egg("Arm "+side,(sign*.74,-.005,.84),(.17,.18,.29),slate,(0,sign*.25,0))
        egg("Mitten "+side,(sign*.77,-.15,.65),(.20,.20,.18),slate)
        egg("Thumb "+side,(sign*.64,-.25,.68),(.07,.09,.09),light)
        x=sign*.25
        egg("Ivory eye "+side,(x,-.580,1.18),(.205,.085,.234),ivory)
        egg("Pupil "+side,(x+sign*.026,-.652,1.18),(.124,.029,.175),pupil)
        egg("Bright eye reflection "+side,(x+sign*.026-.034,-.679,1.25),(.058,.016,.072),catch)
        egg("Tiny reflection "+side,(x+sign*.026+.046,-.678,1.11),(.025,.013,.032),catch)
        ring("Round spectacles "+side,(x,-.681,1.18),.230,.254,.029,dark)
        temple('Spectacle temple '+side,[(sign*.47,-.681,1.23),(sign*.60,-.51,1.23),(sign*.72,-.28,1.22),(sign*.73,-.13,1.18)],dark)
        egg("Blush "+side,(sign*.45,-.570,.935),(.112,.04,.063),blush)
    egg("Bridge",(0,-.692,1.187),(.083,.030,.024),dark)
    egg("Laughing smile",(0,-.625,.845),(.166,.048,.125),mouth)
    egg("Tongue",(0,-.670,.800),(.097,.021,.047),tongue)
    # Same orthographic front and soft light setup as Redbok's studio.
    rig=bpy.data.collections.new("Studio — shared lighting style");s.collection.children.link(rig)
    focus=Vector((0,0,1.06))
    def place(name,data,location):
        o=bpy.data.objects.new(name,data);rig.objects.link(o);o.location=location
        o.rotation_euler=(focus-o.location).to_track_quat("-Z","Y").to_euler();return o
    camera=bpy.data.cameras.new("Front");camera.type="ORTHO";camera.ortho_scale=2.25
    s.camera=place("Front",camera,(0,-8,1.06+8*math.tan(math.radians(8))))
    for name,pos,energy,size,c in (
        ("Key",(-3,-4,5),420,4,(1,.88,.72)),("Fill",(4,-2,3),180,4.5,(.72,.84,1)),("Rim",(2,3,4),340,3,(1,.91,.69))):
        l=bpy.data.lights.new(name,"AREA"); l.energy=energy;l.size=size;l.color=c;place(name,l,pos)
    s.world=bpy.data.worlds.new("Soft neutral world");s.world.use_nodes=True;s.world.node_tree.nodes["Background"].inputs[0].default_value=(.24,.24,.24,1);s.world.node_tree.nodes["Background"].inputs[1].default_value=.22
    s.render.engine="CYCLES";s.cycles.device="CPU";s.cycles.samples=24;s.cycles.use_denoising=True
    s.render.resolution_x=s.render.resolution_y=512;s.render.resolution_percentage=100
    s.render.film_transparent=True;s.render.image_settings.file_format="PNG";s.render.image_settings.color_mode="RGBA"
    s.view_settings.view_transform="AgX"
    bpy.ops.object.select_all(action="DESELECT");root.select_set(True);bpy.context.view_layer.objects.active=root
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=="VIEW_3D":
                sp=area.spaces.active;sp.shading.color_type="MATERIAL";sp.overlay.show_floor=False
                sp.region_3d.view_distance=4.2;sp.region_3d.view_location=focus
                sp.region_3d.view_rotation=s.camera.rotation_euler.to_quaternion();sp.region_3d.view_perspective="ORTHO"
    bpy.ops.wm.save_as_mainfile(filepath=str(output/"Teacher-Leaf-v01.blend"),compress=True,relative_remap=True)
    for name,angle in (("front",0),("left",90),("back",180),("right",-90)):
        root.rotation_euler.z=math.radians(angle)
        s.render.filepath=str(output/(name+".png"));bpy.ops.render.render(write_still=True)

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("--output",type=Path,required=True)
    main(p.parse_args(sys.argv[sys.argv.index("--")+1:]).output.resolve())
