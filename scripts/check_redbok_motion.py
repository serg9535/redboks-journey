"""Verify the exported set by running this on Redbok-v02.blend in Blender."""
import json
import sys
from pathlib import Path

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from animate_redbok import anchors, YAW

scene = bpy.context.scene
folder = Path(bpy.data.filepath).parent
data = json.loads((folder / "motion.json").read_text())
size = data["size"]
assert scene.frame_end == len(data["frames"])
assert scene.camera.name == "Map" and scene.render.film_transparent
assert {name for clip in data["clips"].values() for name, ms in clip if ms > 0} == set(data["frames"])
for name, anchor in data["frames"].items():
    scene.frame_set(scene.timeline_markers[name].frame)
    actual = anchors(scene)
    assert all(abs(a-b) < .00001 for a, b in zip(actual["hat"], anchor["hat"])), name
    if not name.startswith("joy-air"):
        assert abs(actual["lift"]) < .00001
    im = bpy.data.images.load(str(folder / "frames" / (name+".png")))
    assert im.size[:] == (size, size) and im.channels == 4
    a = im.pixels[:][3::4]
    border = a[:size]+a[-size:]+a[::size]+a[size-1::size]
    assert max(a) == 1 and max(border) == 0, (name, max(border))
    bpy.data.images.remove(im)
for direction in YAW:
    clip = data["clips"][direction+"-walk"]
    assert len(clip) == 8 and sum(ms for _, ms in clip) == data["stepMs"] == 160
    if direction in ("left","right"):
        # At 100% a planted socket should cancel the root tween in profile.
        for foot in (0,1):
            xs = [data["frames"][name]["feet"][foot][0] for name, _ in clip[4*foot:4*foot+4]]
            travel = 6 if direction == "right" else -6
            coords = [x*62*data["field"]/data["baseField"] + i*travel for i,x in enumerate(xs)]
            assert max(coords)-min(coords) < .01, (direction, coords)
print("Verified", scene.frame_end, "RGBA frames, 4 walks, anchors and profile foot contacts")
