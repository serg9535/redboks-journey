"""Use Blender 4.5 in background on hero-v01/Redbok-v01.blend.

  -P scripts/animate_redbok.py -- --output docs/2.5d/hero-v02

The source file is never saved in place. --draft renders a smaller test set.
"""
import argparse
import json
import sys
from math import atan2, cos, pi, radians, sin, sqrt, tau
from pathlib import Path

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Euler, Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_redbok import lathe, skin_y


YAW = {"front": 0, "left": -90, "back": -180, "right": -270}
FIELD = 2.64
BASE_FIELD = 2.22
SIDE = 224
STEP_MS = 160
STEP_LENGTH = 48 * BASE_FIELD / 62


def add_lids(objects):
    ink = objects["Closed smile"].active_material
    for sign, side in [(-1, "R"), (1, "L")]:
        for prefix, curve in [("Blink", -1), ("Laugh", 1)]:
            def lid(t, a):
                u = 2*t-1
                r = .024 * min(1, 2.7*sqrt(1-u*u))
                x = sign*.258 + .100*u
                z = .938 + curve*(.042 - .081*u*u) + r*cos(a)
                return x, skin_y(x, z)+.713 + r*sin(a), z-.9
            lathe(bpy.data.collections["Face"], prefix+"."+side, objects["Expression"],
                  (0, 0, 0), ink, lid, 40, 16)


def key(obj, frame, **values):
    for prop, value in values.items():
        setattr(obj, prop, value)
        obj.keyframe_insert(prop, frame=frame)


def pose(ob, frame, direction, *, breath=0, blink=False, stride=None,
         lift=0, bounce=0, cheer=0, wave=0, roll=0, leaves=0):
    moving = stride is not None
    beat = sin(tau*stride) if moving else 0
    twist = cos(tau*stride) if moving else 0
    if moving:
        bounce = -.025*cos(2*tau*stride)
        leaves = 5*sin(2*tau*stride-.5)
    key(ob["Redbok_Root"], frame, rotation_euler=(0, 0, radians(YAW[direction])))
    key(ob["Head_Tilt"], frame,
        location=(.034*beat, 0, .9+lift+bounce+.018*breath),
        rotation_euler=tuple(map(radians, (3*wave+2*abs(beat)-5*cheer,
                                           -7*wave+2.6*beat, -6*wave+4*twist))),
        scale=(1-.009*breath-.19*bounce, 1-.008*breath, 1+.017*breath+.45*bounce))
    key(ob["Crown"], frame, rotation_euler=(0, radians(4*breath+leaves), 0))
    for i in range(1, 9):
        leaf = ob[f"Leaf.{i:02}"]
        z = leaf.rotation_euler.z
        key(leaf, frame, rotation_euler=(0, radians(-4*breath+leaves*cos(z)), z))
    quiet = wave > 0
    for part in ["Open smile", "Smile lining", "Mouth", "Tongue", "Closed smile"]:
        hide = (part == "Closed smile") != quiet
        key(ob[part], frame, hide_render=hide, hide_viewport=hide)
    key(ob["Open smile"], frame, scale=(1+.09*cheer, 1, 1+.12*cheer))
    for sign, side in [(-1, "R"), (1, "L")]:
        def part(name):
            return ob[name+"."+side]
        for name in ["Eye", "Lower lid", "Catchlight", "Glimmer", "Blink", "Laugh"]:
            visible = (name == "Laugh" if cheer > .5 else
                       name == "Blink" if blink else name not in ("Blink", "Laugh"))
            key(part(name), frame, hide_render=not visible, hide_viewport=not visible)

        # Two planted intervals per tile. The heel moves back by exactly the
        # distance travelled by the root until toe-off, then follows a swing arc.
        depth, up, pitch = 0, 0, 0
        if moving:
            phase = (stride + (0 if sign < 0 else .5)) % 1
            if phase < .5:
                depth = (phase-.25)*STEP_LENGTH
            else:
                u = 2*phase-1
                depth = .25*STEP_LENGTH*cos(pi*u)
                up, pitch = .17*sin(pi*u), 13*sin(tau*u)
        key(part("Foot_Socket"), frame,
            location=(sign*(.32+.08*cheer), -.035+depth, lift+up),
            rotation_euler=(radians(pitch-13*cheer), radians(sign*12*cheer), 0))
        # Keep the ankle tucked into the fruit when the planted foot trails it.
        key(part("Foot"), frame, scale=(1, 1, 1+1.6*depth*depth))

        raising = wave if sign < 0 else 0
        angle = 152-115*raising-103*cheer-4*breath+sign*7*beat
        arm = part("Shoulder")
        key(arm, frame, rotation_euler=(radians(27+sign*29*twist), sign*radians(angle), 0))
        wrist = Euler((0, radians(roll if raising else -sign*18*cheer), 0))
        key(part("Wrist"), frame, rotation_quaternion=arm.rotation_euler.to_quaternion().inverted()
            @ wrist.to_quaternion())
    for part, hide in [("Relaxed.R", wave >= .55), ("Wave.R", wave < .55)]:
        key(ob[part], frame, hide_render=hide, hide_viewport=hide)


def animate(scene):
    scene.frame_set(1)
    for obj in bpy.data.collections["01 - Redbok"].all_objects:
        obj.animation_data_clear()
    scene.timeline_markers.clear()
    add_lids(scene.objects)
    names, clips = [], {}

    def frame(name, direction="front", **kwargs):
        names.append(name)
        scene.timeline_markers.new(name, frame=len(names))
        pose(scene.objects, len(names), direction, **kwargs)
        return name

    for direction in YAW:
        idle = [frame(f"{direction}-rest-{i}", direction, breath=b)
                for i, b in enumerate((0, .52, 1, -.62))]
        closed = frame(f"{direction}-blink", direction, blink=True) if direction != "back" else idle[0]
        clips[direction+"-idle"] = [
            [idle[0], 350], [idle[1], 230], [idle[2], 380], [idle[1], 260],
            [idle[0], 340], [closed, 115], [idle[0], 330], [idle[3], 350],
            [idle[0], 300], [idle[1], 260], [idle[2], 400], [idle[1], 265],
            [idle[0], 280], [idle[3], 360],
        ]
        # Contact, passing, opposite contact and passing, each with an in-between.
        clips[direction+"-walk"] = [
            [frame(f"{direction}-walk-{i}", direction, stride=(i+.5)/8), STEP_MS//8]
            for i in range(8)
        ]
    joy = [
        frame("joy-squat", bounce=-.09, leaves=4, blink=True),
        frame("joy-push", bounce=.04, cheer=.28, leaves=-6),
    ]
    for i in range(7):
        u = (i+1)/8
        joy.append(frame(f"joy-air-{i}", lift=.31*4*u*(1-u), cheer=.66+.34*sin(pi*u),
                         leaves=-9*cos(pi*u)))
    joy.append(frame("joy-land", bounce=-.065, leaves=7, blink=True))
    clips["joy"] = [[name, ms] for name, ms in zip(joy, (110,60,55,55,60,75,60,55,55,100))]
    up = [frame(f"wave-raise-{i}", wave=w, roll=r, leaves=-3*w)
          for i, (w, r) in enumerate(((.22, -50), (.46, -46), (.67, -38), (.85, -20)))]
    wave = [frame(f"wave-{i}", wave=w, roll=r, leaves=2*cos(i), breath=.3)
            for i, (w, r) in enumerate(((1, -6), (1.04, 5), (1.06, 13), (.98, -17), (.94, -26)))]
    clips["wave"] = ([[name, 64] for name in up] +
                     [[wave[i], ms] for i, ms in ((0,100),(1,68),(2,145),(1,68),(0,72),
                        (3,72),(4,148),(3,72),(0,72),(1,68),(2,120),(1,68),(0,155))] +
                     [[name, 68] for name in reversed(up)])
    scene.frame_end = len(names)
    scene.camera = scene.objects["Map"]
    scene.camera.data.ortho_scale = FIELD
    scene.camera.data.shift_y = .045
    scene.render.resolution_x = scene.render.resolution_y = SIDE
    scene.render.fps = 50
    scene.cycles.samples = 24
    scene.frame_set(1)
    return names, clips


def anchors(scene):
    def project(p):
        point = world_to_camera_view(scene, scene.camera, p)
        return Vector((point.x, 1-point.y))
    def position(name):
        return scene.objects[name].matrix_world.translation
    hat = project(position("Hat_Socket"))
    axis = hat - project(position("Head_Tilt"))
    feet = [position("Foot_Socket."+s) for s in ("R", "L")]
    return {"hat": [*hat, atan2(axis.x, -axis.y)], "lift": min(p.z for p in feet),
            "feet": [list(project(p)) for p in feet]}


def run(output, draft):
    if not bpy.app.background or Path(bpy.data.filepath).name != "Redbok-v01.blend":
        raise ValueError("Run on Redbok-v01.blend in Blender background mode")
    output.mkdir(parents=True, exist_ok=False)
    images = output / "frames"
    images.mkdir()
    names, clips = animate(bpy.context.scene)
    if not draft:
        dest = str(output / "Redbok-v02.blend")
        bpy.ops.wm.save_as_mainfile(filepath=dest, compress=True, relative_remap=True)
        bpy.ops.wm.open_mainfile(filepath=dest)
    scene = bpy.context.scene
    if draft:
        scene.cycles.samples = 6
        scene.render.resolution_x = scene.render.resolution_y = 144
    data = {"size": scene.render.resolution_x, "field": FIELD, "baseField": BASE_FIELD,
            "stepMs": STEP_MS, "clips": clips, "frames": {}}
    for i, name in enumerate(names, 1):
        scene.frame_set(i)
        data["frames"][name] = anchors(scene)
        scene.render.filepath = str(images / (name+".png"))
        bpy.ops.render.render(write_still=True)
    (output / "motion.json").write_text(json.dumps(data, indent=2), encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--draft", action="store_true")
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args(sys.argv[sys.argv.index("--")+1:])
    run(args.output.resolve(), args.draft)
