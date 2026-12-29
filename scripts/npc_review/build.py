"""Run in Blender 4.5 with -- <character> --output <new directory>."""
import argparse
import importlib
import sys
from pathlib import Path
from math import radians, tan
import bpy
from mathutils import Vector

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parent)]
from clay import Clay, group, place

DIRECTIONS = (("front", 0), ("left", -90), ("back", 180), ("right", 90))
FOCUS = Vector((0, 0, 1.06))
CAMERA = (0, -8, 1.06+8*tan(radians(8)))
LAMPS = (
    ("Key", (-3,-4,5), 420, 4, (1,.88,.72)),
    ("Fill", (4,-2,3), 180, 4.5, (.72,.84,1)),
    ("Rim", (2,3,4), 340, 3, (1,.91,.69)),
)


def studio(scene, root):
    rig = group("Studio", scene.collection)
    def aim(name, data, pos):
        ob = place(rig, name, None, pos, data)
        ob.rotation_euler = (FOCUS-ob.location).to_track_quat("-Z","Y").to_euler()
        ob.hide_set(True)
        return ob
    cam = bpy.data.cameras.new("Front")
    cam.type, cam.ortho_scale = "ORTHO", 2.25
    scene.camera = aim("Front", cam, CAMERA)
    for name, pos, power, size, tint in LAMPS:
        light = bpy.data.lights.new(name, "AREA")
        light.energy, light.size, light.color = power, size, tint
        aim(name, light, pos)
    scene.world = bpy.data.worlds.new("Soft linen")
    scene.world.use_nodes = True
    bg = scene.world.node_tree.nodes["Background"]
    bg.inputs[0].default_value = (.31,.33,.38,1)
    bg.inputs[1].default_value = .46
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.resolution_x = scene.render.resolution_y = 512
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.exposure = -.28
    scene.render.filepath = "//preview/"
    root.select_set(True)
    bpy.context.view_layer.objects.active = root
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                sp = area.spaces.active
                sp.shading.color_type = "MATERIAL"
                sp.overlay.show_overlays = False
                sp.region_3d.view_distance = 3.8
                sp.region_3d.view_location = FOCUS
                sp.region_3d.view_rotation = scene.camera.rotation_euler.to_quaternion()
                sp.region_3d.view_perspective = "ORTHO"


def verify(path, root_name, *, poses=False):
    bpy.ops.wm.open_mainfile(filepath=str(path), load_ui=False)
    scene = bpy.context.scene
    root = scene.objects[root_name]
    cam = scene.camera
    assert cam.data.type == "ORTHO" and abs(cam.data.ortho_scale-2.25) < 1e-6
    assert (cam.location-Vector(CAMERA)).length < 1e-5
    assert (cam.rotation_euler.to_quaternion() @ Vector((0,0,-1)) -
            (FOCUS-cam.location).normalized()).length < 1e-5
    assert root.location.length < 1e-6 and abs(root.rotation_euler.z) < 1e-6
    assert scene.render.film_transparent and scene.render.image_settings.color_mode == "RGBA"
    assert (scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage) == (512,512,100)
    for name, pos, power, size, tint in LAMPS:
        ob = scene.objects[name]
        assert ob.data.energy == power and ob.data.size == size and (ob.location-Vector(pos)).length < 1e-5
        assert (Vector(ob.data.color)-Vector(tint)).length < 1e-5
    parts = [o for o in scene.objects if o.type in ("MESH","CURVE")]
    assert len(parts) > 15 and not bpy.data.libraries
    for ob in parts:
        assert ob in root.children_recursive and ob.data.materials and (poses or not ob.hide_render), ob.name
    if poses:
        assert (scene.frame_start,scene.frame_end) == (1,3)
        expressions = ("Quiet smile","Listening mouth","Smile")
        for frame in range(1,4):
            scene.frame_set(frame)
            for idx, label in enumerate(expressions,1):
                ob = scene.objects[label]
                assert ob.hide_render == ob.hide_viewport == (idx != frame)
            assert scene.objects["Lid.L"].hide_render == (frame != 3)
            assert scene.objects["Eye.R"].hide_render == (frame == 3)
    print(f"REOPEN OK {path.name} | {len(parts)} parts | {cam.data.ortho_scale} ortho | 8 degrees", flush=True)
    return scene, root


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("character", choices=["elder","merchant","rabbit","bee","butterfly","melon","forest"])
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--check-only", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--")+1:])
    folder = args.output.resolve()
    name = args.character.title()
    path = folder / (name+"-v01.blend")
    if not args.check_only:
        folder.mkdir(parents=True, exist_ok=False)
        bpy.ops.wm.read_factory_settings(use_empty=True)
        scene = bpy.context.scene
        scene.name = name + " | Review 01"
        clay = Clay(scene, name)
        importlib.import_module(args.character).model(clay)
        studio(scene, clay.root)
        bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True)
    scene, root = verify(path, name+"_Root")
    if args.check_only and (folder/"poses").exists():
        verify(folder/"poses"/(name+"-poses-v01.blend"),name+"_Root",poses=True)
    elif not args.check_only:
        for label, angle in DIRECTIONS:
            root.rotation_euler.z = radians(angle)
            scene.render.filepath = str(folder / (label+".png"))
            bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    main()
