"""Build Redbok v01 from Redbok-Studio.blend with Blender 4.5 in background mode.

From game/ in PowerShell:
& '../tools/blender-4.5.18-windows-x64/blender.exe' -b docs/2.5d/studio/Redbok-Studio.blend --python-exit-code 1 -P scripts/build_redbok.py -- --output raw/redbok-rebuild

Use --preview for small draft renders. Each run needs a fresh output directory.
"""
import argparse
from math import cos, exp, pi, radians, sin, sqrt, tau
import os
from pathlib import Path
import sys

import bmesh
import bpy
from mathutils import Euler, Vector


GAME = Path(__file__).resolve().parents[1]
SHEET = GAME / "docs/2.5d/hero-v01/comparison.html"
POSES = ("front", "left", "back", "right", "goodnight")
Z, RX, RY, RZ = .90, .795, .72, .713


def rgb(code):
    def linear(channel):
        x = int(channel, 16) / 255
        return x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4
    return tuple(linear(code[i:i+2]) for i in (0, 2, 4)) + (1.0,)


def blend(a, b, weight):
    t = max(0, min(1, weight))
    return tuple(x + t * (y - x) for x, y in zip(a, b))


def finish(name, color, rough=.42, spec=.26, *, paint=False, grain=False, glow=0):
    """Pigment, fine moulded surface and soft reflections. No image texture."""
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.diffuse_color = rgb(color)
    nodes, wire = mat.node_tree.nodes, mat.node_tree.links.new
    bsdf = nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = mat.diffuse_color
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Specular IOR Level"].default_value = spec
    if glow:
        bsdf.inputs["Emission Color"].default_value = mat.diffuse_color
        bsdf.inputs["Emission Strength"].default_value = glow
    if paint:
        attr = nodes.new("ShaderNodeVertexColor")
        attr.layer_name, attr.location = "Paint", (-620, 380)
        wire(attr.outputs["Color"], bsdf.inputs["Base Color"])
    if grain:
        point = nodes.new("ShaderNodeTexCoord")
        point.location = (-900, -60)
        noise = nodes.new("ShaderNodeTexNoise")
        noise.location = (-670, -60)
        noise.inputs["Scale"].default_value = 120
        noise.inputs["Detail"].default_value = 2
        wire(point.outputs["Object"], noise.inputs["Vector"])
        bump = nodes.new("ShaderNodeBump")
        bump.location = (-360, -80)
        bump.inputs["Strength"].default_value = .29
        bump.inputs["Distance"].default_value = .0026
        wire(noise.outputs["Fac"], bump.inputs["Height"])
        wire(bump.outputs["Normal"], bsdf.inputs["Normal"])
        if paint:
            wash = nodes.new("ShaderNodeMixRGB")
            wash.blend_type = "OVERLAY"
            wash.location = (-300, 360)
            wash.inputs[0].default_value = .24
            wire(attr.outputs["Color"], wash.inputs[1])
            wire(noise.outputs["Fac"], wash.inputs[2])
            wire(wash.outputs["Color"], bsdf.inputs["Base Color"])
    return mat


def group(name, parent):
    coll = bpy.data.collections.new(name)
    parent.children.link(coll)
    return coll


def place(coll, name, parent, pos, data=None):
    ob = bpy.data.objects.new(name, data)
    coll.objects.link(ob)
    ob.parent = parent
    ob.location = pos
    if data is None:
        ob.empty_display_size = .042
    return ob


def solid(coll, name, parent, origin, mat, vertices, faces, colors=None):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    if mesh.validate():
        raise ValueError(f"Invalid surface: {name}")
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(mesh)
    bm.free()
    mesh.shade_smooth()
    mesh.materials.append(mat)
    if colors:
        layer = mesh.color_attributes.new(name="Paint", type="FLOAT_COLOR", domain="POINT")
        for sample, color in zip(layer.data, colors, strict=True):
            sample.color = color
    return place(coll, name, parent, origin, mesh)


def lathe(coll, name, parent, origin, mat, surface, rows=32, sides=48, pigment=None):
    """Closed loft with one vertex at each pole. surface(t, angle) returns local xyz."""
    verts, faces, paint = [], [], []
    for i in range(rows + 1):
        t = i / rows
        for j in range(1 if i in (0, rows) else sides):
            point = surface(t, tau * j / sides)
            verts.append(point)
            if pigment:
                paint.append(pigment(t, tau * j / sides, point))
    for j in range(sides):
        k = (j + 1) % sides
        faces.append((0, 1 + j, 1 + k))
        for i in range(rows - 2):
            b = 1 + i * sides
            faces.append((b+j, b+sides+j, b+sides+k, b+k))
        b = 1 + (rows - 2) * sides
        faces.append((b+j, len(verts)-1, b+k))
    return solid(coll, name, parent, origin, mat, verts, faces, paint)


def oval(coll, name, parent, pos, mat, radii, **kwargs):
    x, y, z = radii
    def shape(t, a):
        r = sin(pi*t)
        return x*r*cos(a), y*r*sin(a), -z*cos(pi*t)
    return lathe(coll, name, parent, pos, mat, shape, **kwargs)


def width(h):
    # A full shoulder, with a slightly narrower base.
    return max(0, 1 - h*h)**.486 * (1 + .038*h)


def skin_y(x, z):
    return -RY * sqrt(max(0, width((z-Z)/RZ)**2 - (x/RX)**2))


def fruit(coll, parent):
    skin = finish("Skin | lime and scarlet", "9ebd0e", .38, .20, paint=True, grain=True)
    def form(t, a):
        h = -cos(pi*t)
        r = width(h)
        return (RX*r*cos(a), RY*r*sin(a),
                RZ*h - .054*exp(-21*r*r) if h > 0 else RZ*h + .015*exp(-18*r*r))

    lime, gold, red, coral = map(rgb, ("6b9703", "a2c508", "c40b0d", "f82f14"))
    lemon, apricot = rgb("ffff93"), rgb("ffa145")
    # Painted glints echo the little islands of yellow on the sprite's skin.
    glints = [(-.484, .378, .080, .050, .47), (-.565, .278, .024, .015, .35),
              (-.325, .333, .031, .016, .37), (-.260, .355, .014, .012, .27),
              (.568, .335, .059, .027, .39), (.620, .26, .016, .012, .30)]
    back_glints = [(-.541, .324, .069, .037, .26), (-.451, .289, .017, .011, .21)]
    def pigment(t, a, point):
        x, y, z = point
        h = z/RZ
        # The edge belongs to the mesh and wraps from the stem to the base.
        edge = (.452 - .033*y + .077*h - .264*h*h + .019*sin(6*h + 2*y)) * width(h)**.48
        sun = (x - edge)/.021 + .5
        light = .51 + .49*h + .035*sin(16*z + 8*x)*cos(16*y - 6*z)
        color = blend(blend(lime, gold, light), blend(red, coral, light), sun)
        if .24 < z < .49:
            for cx, cz, w, hgt, opacity in (glints if y < 0 else back_glints):
                du, dv = x-cx, (z-cz) * (-1 if cx > 0 else 1)
                distance = ((.72*du+.694*dv)/w)**2 + ((.72*dv-.694*du)/hgt)**2
                if distance < 1.3:
                    color = blend(color, lemon if cx < 0 else apricot,
                                  opacity * min(1, (1.3-distance)*2.1))
        return color
    return lathe(coll, "Fruit", parent, (0, 0, 0), skin, form, 160, 320, pigment)


def crown(coll, parent):
    top = place(coll, "Crown", parent, (0, 0, .688))
    stem = finish("Stem | cut tip", "91b518", paint=True, grain=True)
    def stalk(t, a):
        u = .5 - .5*cos(pi*t)
        r = (.070 + .063*u*u + .003*cos(6*pi*u)) * sin(pi*t)**.65
        return .106*u**2.5 + r*cos(a), .017*u + r*sin(a), -.04 + .456*u - .32*r*cos(a)*u

    base, tip = rgb("648d0c"), rgb("a8c725")
    lathe(coll, "Bent stem", top, (0, 0, 0), stem, stalk, 48, 40,
          lambda t, a, p: blend(base, tip, (.5-.5*cos(pi*t))**1.5))
    leaf = finish("Leaves | folded lime", "95b718", .49, .19, paint=True, grain=True)
    dark, fresh, vein = map(rgb, ("4c7408", "96bd0e", "c5dd30"))
    # Azimuth, length, half-width, drop and roll for each fleshy leaf.
    leaves = [(-126, .597, .134, .198, .13), (-55, .565, .137, .183, -.10),
              (-8, .614, .144, .065, .21), (34, .508, .133, -.113, .26),
              (59, .559, .140, .159, .05), (128, .56, .136, .175, -.03),
              (146, .52, .127, -.084, -.18), (186, .608, .142, .095, -.12)]
    for index, (angle, length, breadth, drop, roll) in enumerate(leaves, 1):
        def form(t, a):
            u = .5 - .5*cos(pi*t)
            bulge = sin(pi*u)**.55
            x = length*u
            y = breadth * bulge * cos(a)
            z = .071*sin(pi*u) - drop*u**1.50 + roll*y
            z += bulge * (.077*sin(a) - .025*cos(a)**2 - .010*exp(-48*cos(a)**2))
            return x, y, z

        def tint(t, a, p):
            color = blend(dark, fresh, .28 + .45*t + .20*sin(a) - (.23 if drop < 0 else 0))
            return blend(color, vein, .45 * max(0, sin(a)) * exp(-130*cos(a)**2))

        ob = lathe(coll, f"Leaf.{index:02}", top, (0, 0, .019), leaf, form, 36, 64, tint)
        ob.rotation_euler.z = radians(angle)
    place(coll, "Hat_Socket", parent, (0, 0, .804))


def face(coll, head):
    eye = finish("Eyes | midnight", "17121e", .225, .185, paint=True)
    dark, cocoa, iris = map(rgb, ("0d0911", "1f101c", "5a5073"))
    white = finish("Eyes | window light", "fff6ef", .24, glow=.56)
    spark = finish("Eyes | pink reflection", "ff867d", .26, glow=.36)
    pink = finish("Cheeks | apricot", "ff7657", .48, .17)
    ink = finish("Smile | dark chocolate", "2c0c13", .53, .10)
    tongue = finish("Tongue | watermelon", "ff5360", .48, .19, glow=.11)
    lower = finish("Lip | citron", "c4da30", .50, .14)
    face_root = place(coll, "Expression", head, (0, 0, -Z))

    def relief(name, material, x, z, w, h, depth, offset=0, tilt=0,
               pigment=None, eye_x=None):
        # A rounded solid that follows the fruit, even at grazing angles.
        center = skin_y(x, z)
        def surface(t, a):
            u, v = sin(pi*t)*cos(a), sin(pi*t)*sin(a)
            dx, dz = w*u, h*v + tilt*u
            y = skin_y(x + dx, z + dz) - offset + depth*cos(pi*t)
            if eye_x is not None:
                d = ((x+dx-eye_x)/.107)**2 + ((z+dz-.938)/.177)**2
                y -= .004 + .055*sqrt(max(0, 1-d))
            return dx, y-center, dz
        return lathe(coll, name, face_root, (x, center, z), material, surface, 32, 64, pigment)

    def gradient(t, a, point):
        x, y, z = point
        base = blend(dark, cocoa, .5 + 2*z)
        crescent = ((x/.082)**2 + ((z-.015)/.121)**2 - 1)*4
        return blend(base, iris, min(crescent, (-.027-z)*7, 9*sin(pi*t)**.5))

    for sign, side in [(-1, "R"), (1, "L")]:
        x = sign*.258
        relief("Lower lid."+side, lower, x, .928, .108, .18, .008)
        relief("Eye."+side, eye, x, .938, .107, .177, .055, .004, pigment=gradient)
        relief("Catchlight."+side, white, x-.027, 1.015, .049, .066, .006, tilt=.008, eye_x=x)
        relief("Glimmer."+side, spark, x+.052, .844, .017, .023, .004, tilt=.007, eye_x=x)
        relief("Blush."+side, pink, sign*.393, .754, .057, .030, .015, .002)

    pivot = Vector((0, skin_y(0, .665), .665))
    happy = place(coll, "Open smile", face_root, pivot)

    def lips(name, material, center, offset, depth, contour):
        # Two cubic arcs from the top centre to the corner and down to the chin.
        def surface(t, a):
            step = 2*abs(1-a/pi)
            u = step if step < 1 else step-1
            points = contour[:4] if step < 1 else contour[3:]
            weights = ((1-u)**3, 3*u*(1-u)**2, 3*u*u*(1-u), u**3)
            dx, dz = [sum(v*w for v, w in zip(axis, weights)) for axis in zip(*points)]
            x = dx*sin(pi*t)*(1 if a < pi else -1)
            z = center + dz*sin(pi*t)
            return Vector((x, skin_y(x, z) - offset + depth*cos(pi*t), z)) - pivot
        lathe(coll, name, happy, (0, 0, 0), material, surface, 24, 80)

    shape = [(0,.082), (.087,.082), (.151,.147), (.151,.062),
             (.151,-.014), (.080,-.121), (0,-.121)]
    lips("Smile lining", lower, .654, 0, .005, shape)
    lips("Mouth", ink, .665, .002, .012, shape)
    lips("Tongue", tongue, .605, .013, .013,
         [(0,.052), (.058,.052), (.098,.032), (.094,.001),
          (.092,-.008), (.054,-.048), (0,-.048)])

    def hush(t, a):
        u = 2*t-1
        r = .018*min(1, sqrt(1-u*u)*3.2)
        x = .139*u
        z = .675 + .072*u*u + r*sin(a)
        return Vector((x, skin_y(x, z) - .005 + r*cos(a), z)) - pivot
    quiet = lathe(coll, "Closed smile", face_root, pivot, ink, hush, 60, 16)
    # Rotate the whole expression around the face, independent of the head.
    center = Vector((0, -RY, .9))
    face_root.location += center
    for detail in face_root.children:
        detail.location -= center
    return happy, quiet


def feet(coll, root):
    green = finish("Feet | orchard green", "89af09", .40, .26, grain=True)
    for sign, side in [(-1, "R"), (1, "L")]:
        anchor = place(coll, "Foot_Socket."+side, root, (sign*.32, -.035, 0))
        def sole(t, a):
            h = -cos(pi*t)
            r = (1-h*h)**.48 * (1-.16*h)
            return .206*r*cos(a), .242*r*sin(a) + .061*h, .116*(1+h)**1.36
        shoe = lathe(coll, "Foot."+side, anchor, (0, 0, 0), green, sole)
        shoe.rotation_euler.z = sign*.34


def hand(coll, parent, mat, sign, side, waving=False):
    """Union of palm, thumb and plump digits, pivoted at the wrist."""
    parts = []
    def pad(center, radii, lean=0):
        x, y, z = center
        obj = oval(coll, "Pad", parent, (sign*x, y, z), mat, radii, rows=18, sides=28)
        obj.rotation_euler.y = sign*lean
        parts.append(obj)

    if waving:
        pad((0, -.063, .062), (.146, .085, .128))
        for i in range(4):
            pad((-.112+.080*i, -.091, (.189, .218, .219, .184)[i]),
                (.051, .059, .088), (i-1.5)*.29)
        pad((-.118, -.116, .065), (.057, .058, .111), -.71)
    else:
        pad((.008, -.012, -.034), (.134, .108, .134))
        for i in range(3):
            pad((-.045+.061*i, -.052, -.082 + .018*abs(i-1)),
                (.055, .074, .086), -.13)
        pad((-.084, -.110, -.012), (.048, .056, .079), .39)

    # Keep one coherent, editable surface per hand shape.
    bpy.ops.object.select_all(action="DESELECT")
    for part in parts:
        part.select_set(True)
    obj = bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    obj.data.transform(obj.matrix_basis)
    obj.location = obj.rotation_euler = (0, 0, 0)
    obj.name = obj.data.name = ("Wave." if waving else "Relaxed.") + side
    union = obj.modifiers.new("Join pads", "REMESH")
    union.mode, union.voxel_size = "VOXEL", .006
    bpy.ops.object.modifier_apply(modifier=union.name)
    obj.data.shade_smooth()
    smooth = obj.modifiers.new("Soft knuckles", "SMOOTH")
    smooth.factor, smooth.iterations = 1, 12
    return obj


def arms(coll, head):
    green = finish("Hands | spring green", "91b30a", .43, .26, grain=True)
    for sign, side in [(-1, "R"), (1, "L")]:
        joint = place(coll, "Shoulder."+side, head, (sign*.623, -.343, -.154))
        joint.rotation_mode = "YXZ"
        def arm(t, a):
            u = .5 - .5*cos(pi*t)
            radius = (.093+.018*u)*sin(pi*t)**.50
            return radius*cos(a) + sign*.014*sin(pi*u), radius*sin(a), -.082 + .430*u
        lathe(coll, "Arm."+side, joint, (0, 0, 0), green, arm)
        wrist = place(coll, "Wrist."+side, joint, (0, 0, .305))
        wrist.rotation_mode = "QUATERNION"
        relaxed = hand(coll, wrist, green, sign, side)

        def pose(angle, roll=0):
            joint.rotation_euler = (radians(27), radians(angle)*sign, 0)
            wrist.rotation_quaternion = (joint.rotation_euler.to_quaternion().inverted()
                                         @ Euler((0, radians(roll), 0)).to_quaternion())

        pose(152)
        if side == "R":
            waving = hand(coll, wrist, green, sign, side, waving=True)
            for frame, angle, roll in [(4, 152, 0), (5, 31, -2)]:
                pose(angle, roll)
                joint.keyframe_insert("rotation_euler", frame=frame)
                wrist.keyframe_insert("rotation_quaternion", frame=frame)
            switch(relaxed, waving)


def switch(idle, night):
    for parent, goodnight in [(idle, False), (night, True)]:
        for obj in [parent, *parent.children_recursive]:
            for frame in (4, 5):
                obj.hide_render = obj.hide_viewport = ((frame == 5) != goodnight)
                obj.keyframe_insert("hide_render", frame=frame)
                obj.keyframe_insert("hide_viewport", frame=frame)


def build(scene):
    subject = bpy.data.collections["01 - Redbok"]
    root = subject.objects["Redbok_Root"]
    head = place(subject, "Head_Tilt", root, (0, 0, Z))
    fruit(subject, head)
    crown(group("Crown and hat", subject), head)
    switch(*face(group("Face", subject), head))
    feet(group("Feet", subject), root)
    arms(group("Arms", subject), head)

    scene.frame_start, scene.frame_end = 1, len(POSES)
    for frame, name in enumerate(POSES, 1):
        scene.timeline_markers.new(name, frame=frame)
        root.rotation_euler.z = radians(-90*(frame-1))
        root.keyframe_insert("rotation_euler", frame=frame)
    for frame, angles in [(4, (0, 0, 0)), (5, (3, -7, -6))]:
        head.rotation_euler = tuple(map(radians, angles))
        head.keyframe_insert("rotation_euler", frame=frame)
    scene.frame_set(1)
    # Keep Front at the studio scale. Map needs less empty space at 62 px,
    # with a small allowance for the nearer foot in the two side views.
    scene.objects["Map"].data.ortho_scale = 2.22
    scene.objects["Map"].data.shift_y = -.015
    scene.view_settings.view_transform = "Standard"
    scene.world = bpy.data.worlds.new("Warm bounce")
    scene.world.color = (.26, .245, .17)
    scene.objects["Key"].data.energy = 350
    scene.objects["Rim"].data.energy = 260
    scene.cycles.samples = 48
    scene.cycles.max_bounces = 5
    scene.cycles.use_denoising = True
    scene.render.filepath = "//preview/"
    # Consistent pigment in the solid viewport, including the unpainted pieces.
    for ob in subject.all_objects:
        if ob.type == "MESH" and not ob.data.color_attributes:
            layer = ob.data.color_attributes.new(name="Solid", type="BYTE_COLOR", domain="POINT")
            layer.data.foreach_set("color", list(ob.active_material.diffuse_color)*len(layer.data))
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = root
    root.select_set(True)
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                space = area.spaces.active
                space.shading.color_type = "VERTEX"
                space.overlay.show_floor = False
                space.overlay.show_relationship_lines = False
                space.overlay.show_axis_x = space.overlay.show_axis_y = False
                space.region_3d.view_distance = 4.7
                space.region_3d.view_location = (0, 0, 1.53)


def render(scene, output, camera, size, frames):
    scene.camera = scene.objects[camera]
    scene.render.resolution_x = scene.render.resolution_y = size
    for frame in frames:
        scene.frame_set(frame)
        name = ("map-" if camera == "Map" else "") + POSES[frame-1]
        scene.render.filepath = str(output / f"{name}.png")
        bpy.ops.render.render(write_still=True)


def main(args):
    if not bpy.app.background or Path(bpy.data.filepath).name != "Redbok-Studio.blend":
        raise RuntimeError("Start Blender in background with the original Redbok-Studio.blend")
    output = args.output.resolve()
    output.mkdir(parents=True, exist_ok=False)
    scene = bpy.context.scene
    build(scene)
    if args.preview:
        scene.cycles.samples = 12
        render(scene, output, "Front", 256, range(1, len(POSES)+1))
        render(scene, output, "Map", 62, range(1, len(POSES)+1))
        return

    path = str(output / "Redbok-v01.blend")
    bpy.ops.wm.save_as_mainfile(filepath=path, compress=True, relative_remap=True)
    bpy.ops.wm.open_mainfile(filepath=path)
    scene = bpy.context.scene
    render(scene, output, "Front", 512, range(1, len(POSES)+1))
    render(scene, output, "Map", 62, range(1, len(POSES)+1))
    if SHEET.exists() and output != SHEET.parent:
        relative = Path(os.path.relpath(GAME, output)).as_posix()
        html = SHEET.read_text(encoding="utf-8").replace("../../../", relative + "/")
        (output / SHEET.name).write_text(html, encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--preview", action="store_true")
    main(parser.parse_args(sys.argv[sys.argv.index("--") + 1:]))
