"""Build three held expressions in a second file from one saved NPC scene."""
import argparse
from math import radians
from pathlib import Path
import sys
import bpy
from mathutils import Vector
sys.path.insert(0,str(Path(__file__).resolve().parent))
from build import verify
from clay import Clay, SIDES, group

# Body mesh, main pivot, eye centres and radii, mouth centre and radius
FACES = {
    "elder": ("Weathered boulder","Rock",.202,1.077,.098,.879,.157),
    "merchant": ("Bell","Shell",.246,1.019,.117,.774,.172),
    "rabbit": ("Round bun","Fleece",.257,.991,.107,.764,.078),
    "bee": ("Bumble","Thorax",.225,.982,.087,.839,.126),
    "butterfly": ("Dewdrop","Thorax",.252,1.016,.12,.75,.151),
    "melon": ("Tomato","Head",.187,1.387,.074,1.208,.103),
}
LABELS = ("idle","listening","happy")


def pose(scene, root, key):
    mesh, pivot, x, z, width, mouth, radius = FACES[key]
    objects = scene.objects
    source = objects[mesh]
    parent = objects["Face" if key in ("elder","bee","butterfly") else "Expression"]
    # Project new contours onto the unposed mesh, using its original face pivot.
    def skin(xx,zz):
        start = Vector((xx,-2,zz))-source.matrix_world.translation
        hit, pt, normal, face = source.ray_cast(start, (0,1,0))
        assert hit
        return pt.y+source.matrix_world.translation.y
    clay = Clay.__new__(Clay)
    clay.root, clay.parent, clay.skin = root, parent, skin
    clay.coll = group("Alternate expressions", scene.collection)
    clay.origins = {parent:parent.matrix_world.translation.copy()}
    ink = bpy.data.materials["Black cherry"]
    curve = [(radius*u,mouth+.014+radius*.241*u*u) for u in (-.79,-.445,0,.445,.79)]
    if key == "rabbit":
        curve = [(.108*u,.822-.022*abs(u)+.032*u*u) for u in (-1,-.55,0,.55,1)]
    lips = bpy.data.materials["Lemon"] if key == "bee" else ink
    clay.line("Quiet smile",lips,curve,.011 if key=="rabbit" else .014,.009,[.21,1,1,1,.21])
    if key == "bee":
        clay.patch("Listening mouth",lips,0,mouth,.057,.061,.009)
        clay.patch("Inner lip",ink,0,mouth,.042,.047,.01,.01)
    elif key == "rabbit":
        clay.patch("Listening mouth",ink,0,.785,.037,.045,.013,.003)
    else:
        clay.patch("Listening mouth",ink,0,mouth+.003,radius*.376,radius*.431,.013,.003)
    for s,side in SIDES:
        arc = [(s*x+u*width,z+.056-.06*u*u) for u in (-1,-.55,0,.55,1)]
        clay.line("Lid"+side,ink,arc,.019,.009,[.21,1,1,1,.21])

    def turn(name, rolls, twists=(0,0,0), nods=(0,0,0)):
        ob = objects[name]
        base = ob.rotation_euler.copy()
        for frame,(roll,twist,nod) in enumerate(zip(rolls,twists,nods),1):
            ob.rotation_euler = (base.x+radians(nod),base.y+radians(roll),base.z+radians(twist))
            ob.keyframe_insert("rotation_euler",frame=frame)

    def visible(name, frames):
        ob = objects[name]
        for frame in (1,2,3):
            ob.hide_render = ob.hide_viewport = frame not in frames
            for prop in ("hide_render","hide_viewport"):
                ob.keyframe_insert(prop, frame=frame)

    visible("Quiet smile",[1])
    visible("Listening mouth",[2])
    if key == "bee":
        visible("Inner lip",[2])
    visible("Smile",[3])
    visible("Tongue",[3])
    for s,side in SIDES:
        visible("Lid"+side,[3])
        for part in ("Eye","Gleam","Spark","Sclera","Ivory rim"):
            if part+side in objects:
                visible(part+side,[1,2])
        if key == "rabbit":
            visible("Muzzle"+side,[3])
            turn("Ear"+side,(s*4, -18 if s==1 else 12, -s*9),nods=(0,s*13,0))
        if key in ("bee","butterfly"):
            turn("Wing"+side,(s*3,-s*8,s*4), (0,-s*5,s*13))
            turn(("Feeler" if key=="bee" else "Antenna")+side,(s*6,-s*9,s*10))
        joint = ("Arm" if key in ("elder","bee") else "Shoulder")+side
        # Rotate each arm around the shoulder, clearing the cheek and ear.
        if key == "elder":
            turn(joint,(0,-s*8,-s*19),nods=(-7,-44 if s==1 else -3,-53))
        elif key == "merchant":
            turn(joint,(s*6,7,-s*38),nods=(-4,-46 if s==1 else -3,-48))
        elif key == "rabbit":
            turn(joint,(s*4,0,-s*32),nods=(-9,-49 if s==1 else -3,-48))
        elif key == "bee":
            turn(joint,(s*8,s*4,-s*27),nods=(-6,-41 if s==1 else -2,-48))
        elif key == "butterfly":
            turn(joint,(0,s*8,-s*29),nods=(-4,-36 if s==1 else -5,-39))
        elif key == "melon":
            turn(joint,(s*3,-s*11 if s==1 else 0,-s*38),nods=(0,-57 if s==1 else 0,-45))
    if key == "rabbit":
        turn("Bobtail",(-4,-13,-22))
    if key == "melon":
        turn("Belly",(0,2,-2),(-7,10,1))
        turn(pivot,(-3,10,-4),nods=(0,2,-5))
    else:
        turn(pivot,(-2,6 if key!="elder" else 4,-3),(-7,12,0),(0,3,-4))
    scene.frame_start, scene.frame_end = 1, 3
    for frame,label in enumerate(LABELS,1):
        scene.timeline_markers.new(label.title(),frame=frame)
    scene.frame_set(1)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("key",choices=FACES)
    parser.add_argument("--source",type=Path,required=True)
    parser.add_argument("--output",type=Path,required=True)
    args = parser.parse_args(sys.argv[sys.argv.index("--")+1:])
    name = args.key.title()
    folder = args.output.resolve()
    folder.mkdir(parents=True,exist_ok=False)
    scene,root = verify(args.source.resolve()/(name+"-v01.blend"),name+"_Root")
    pose(scene,root,args.key)
    scene.name = name+" | Expressions"
    path = folder/(name+"-poses-v01.blend")
    bpy.ops.wm.save_as_mainfile(filepath=str(path),compress=True)
    bpy.ops.wm.open_mainfile(filepath=str(path),load_ui=False)
    scene = bpy.context.scene
    assert scene.frame_end == 3 and scene.camera.data.ortho_scale == 2.25
    for frame,label in enumerate(LABELS,1):
        scene.frame_set(frame)
        assert not scene.objects[("Quiet smile","Listening mouth","Smile")[frame-1]].hide_render
        scene.render.filepath = str(folder/(label+".png"))
        bpy.ops.render.render(write_still=True)
    print("EXPRESSIONS OK", path)


if __name__ == "__main__":
    main()
