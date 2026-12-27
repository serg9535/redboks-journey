"""Rebuild the empty Redbok modeling studio with Blender 4.5 in background mode.

Run from game/, passing a new .blend path after --. See docs/2.5d/studio/README.md.
"""
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector


SPRITES = Path(__file__).resolve().parents[1] / "public" / "assets" / "sprites"
FOCUS = Vector((0, 0, 1))


def collection(scene, name):
    group = bpy.data.collections.new(name)
    scene.collection.children.link(group)
    return group


def place(group, name, data, location):
    obj = bpy.data.objects.new(name, data)
    group.objects.link(obj)
    obj.location = location
    return obj


def aim(obj):
    obj.rotation_euler = (FOCUS - obj.location).to_track_quat("-Z", "Y").to_euler()


def reference(group, sprite, x, height):
    image = bpy.data.images.load(str(SPRITES / f"{sprite}.png"))
    image.pack()
    obj = place(group, sprite, None, (x, 0.6, 1))
    obj.empty_display_type = "IMAGE"
    obj.data = image
    obj.empty_display_size = height * max(image.size) / image.size[1]
    obj.rotation_euler.x = math.pi / 2
    obj.empty_image_depth = "BACK"
    obj.hide_select = True
    obj.hide_render = True


def build(output):
    if not bpy.app.background or output.suffix.lower() != ".blend":
        raise ValueError("Run Blender --background with a .blend output path")
    if output.exists():
        raise FileExistsError(f"Choose a new studio path: {output}")
    output.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.name = "Redbok Studio"
    subject = collection(scene, "01 - Redbok")
    root = place(subject, "Redbok_Root", None, (0, 0, 0))
    root.empty_display_size = 0.18
    refs = collection(scene, "02 - References")
    refs.hide_render = True
    reference(refs, "redbok_00", -2.35, 2.0)
    reference(refs, "redbok_back_00", 2.35, 2.0)
    reference(refs, "redbok_10", 0, 1.3)
    refs.objects["redbok_10"].location.z = 3.05

    rig = collection(scene, "03 - Cameras and lights")
    rig.hide_select = True
    for name, angle in (("Front", 0), ("Map", 12)):
        camera = bpy.data.cameras.new(name)
        camera.type = "ORTHO"
        camera.ortho_scale = 2.4
        location = (0, -8, 1 + 8 * math.tan(math.radians(angle)))
        obj = place(rig, name, camera, location)
        aim(obj)
        obj.hide_set(True)
    scene.camera = rig.objects["Front"]
    for name, location, energy, size, color in (
        ("Key", (-3, -4, 5), 420, 4.0, (1.0, 0.88, 0.72)),
        ("Fill", (4, -2, 3), 180, 4.5, (0.72, 0.84, 1.0)),
        ("Rim", (2, 3, 4), 340, 3.0, (1.0, 0.91, 0.69)),
    ):
        light = bpy.data.lights.new(name, "AREA")
        light.energy, light.size, light.color = energy, size, color
        lamp = place(rig, name, light, location)
        aim(lamp)
        lamp.hide_set(True)

    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 32
    scene.render.resolution_x = scene.render.resolution_y = 512
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.filepath = "//preview/"
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                view = area.spaces.active.region_3d
                view.view_perspective = "ORTHO"
                view.view_rotation = rig.objects["Front"].rotation_euler.to_quaternion()
                view.view_location = (0, 0, 1.8)
                view.view_distance = 5.5
    layer = bpy.context.view_layer
    layer.active_layer_collection = layer.layer_collection.children[subject.name]
    layer.objects.active = root
    root.select_set(True)
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True, relative_remap=True)


if __name__ == "__main__":
    build(Path(sys.argv[sys.argv.index("--") + 1]).resolve())
