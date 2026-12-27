"""Two extra battle expressions. Open hero-v02/Redbok-v02.blend in background mode."""
import argparse
import json
import sys
from math import cos, sin, sqrt
from pathlib import Path
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from animate_redbok import anchors, pose
from build_redbok import lathe, oval, skin_y

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--output', type=Path, required=True)
out = parser.parse_args(sys.argv[sys.argv.index('--')+1:]).output.resolve()
if not bpy.app.background or Path(bpy.data.filepath).name != 'Redbok-v02.blend':
    raise ValueError('Run on Redbok-v02.blend in background mode')
out.mkdir(parents=True, exist_ok=False)
scene = bpy.context.scene
objects = scene.objects
face = bpy.data.collections['Face']
ink = objects['Closed smile'].active_material
mouth = objects['Expression']
scene.frame_end += 2
data = {}
for i, name in enumerate(('surprise','sad'),71):
    sad = name == 'sad'
    scene.frame_set(i)
    scene.timeline_markers.new(name, frame=i)
    pose(objects,i,'front',bounce=-.052 if sad else .035, blink=not sad, leaves=6 if sad else -4)
    for part in ('Smile lining','Mouth','Tongue','Closed smile'):
        obj = objects[part]
        obj.hide_render = obj.hide_viewport = True
        obj.keyframe_insert('hide_render',frame=i)
        obj.keyframe_insert('hide_viewport',frame=i)
    bpy.context.view_layer.update()
    data[name] = anchors(scene)
    scene.render.filepath = str(out/(name+'.png'))
    if sad:
        def curve(t,a):
            u = 2*t-1
            r = .02*min(1, sqrt(1-u*u)*3)
            x, z = .131*u, .724-.059*u*u+r*sin(a)
            return x,skin_y(x,z)+.714+r*cos(a),z-.9
        lip = lathe(face,'Try again',mouth,(0,0,0),ink,curve,48,18)
    else:
        lip = oval(face,'Oops',mouth,(0,skin_y(0,.68)+.712,-.22),ink,(.073,.028,.092))
    bpy.ops.render.render(write_still=True)
    lip.hide_render = True
(out/'reactions.json').write_text(json.dumps(data,indent=2),encoding='utf-8')
