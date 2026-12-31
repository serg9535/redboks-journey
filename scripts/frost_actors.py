"""Blender source for winter and home. Run via python -B scripts/pack_frost_actors.py."""
from functools import cache
from math import atan2, cos, sin, pi, tau, radians
from pathlib import Path
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_redbok import finish, group, lathe, oval, place, solid

SIDES = (-1, 1)
SNOW, MILK, SKY, BLUE = 'e4f6ff', 'fff3d9', '72dfff', '2686dd'
INK, PINK, RED, GOLD = '27152d', 'ff747d', 'e92b44', 'ffad22'
NAVY, TEAL, WOOD, OAK = '273357', '07afa9', 'a54622', 'e68739'


@cache
def clay(color):
    return finish(color, color, rough=.48, spec=.16, glow=.06 if color != INK else 0)


def bead(p, r, color, lean=0):
    obj = oval(coll, 'Clay', root, p, clay(color), r, rows=20, sides=32)
    obj.rotation_euler.y = radians(lean)
    return obj


def block(p, r, color, radius):
    x, y, z = r
    verts = [(i*x,j*y,k*z) for k in SIDES for j in SIDES for i in SIDES]
    faces = [(0,1,3,2),(4,5,7,6),(0,1,5,4),(2,3,7,6),(0,2,6,4),(1,3,7,5)]
    obj = solid(coll, 'Rounded slab', root, p, clay(color), verts, faces)
    bevel = obj.modifiers.new('Soft edge', 'BEVEL')
    bevel.width, bevel.segments = radius, 6
    obj.modifiers.new('Flat faces', 'WEIGHTED_NORMAL')
    return obj


def cord(points, radius, color):
    data = bpy.data.curves.new('Cord', 'CURVE')
    data.dimensions = '3D'
    data.bevel_depth, data.bevel_resolution = radius, 4
    path = data.splines.new('POLY')
    path.points.add(len(points)-1)
    for pt, p in zip(path.points, points):
        pt.co = (*p, 1)
    data.materials.append(clay(color))
    place(coll, 'Cord', root, (0,0,0), data)
    for p in (points[0], points[-1]):
        bead(p, (radius,)*3, color)


def arc(start, middle, end, radius, color):
    cord([tuple((1-t)**2*a+2*t*(1-t)*b+t*t*c for a,b,c in zip(start,middle,end))
          for t in (i/24 for i in range(25))], radius, color)


def eyes(y, z, spacing, r, cheek_depth=3, center=0):
    for k in SIDES:
        x = center+k*spacing
        bead((x,y,z),(r,.66*r,r*1.21),INK)
        bead((x-.27*r,y-.6*r,z+.42*r),(.35*r,.2*r,.36*r),'ffffff')
        bead((x+.38*r,y-.61*r,z-.34*r),(.14*r,.12*r,.14*r),SNOW)
        bead((x+.48*k*spacing,y+cheek_depth,z-r*1.22),(r,2,.56*r),PINK)


def smile(y, z, r=4, center=0):
    bead((center,y,z),(r*1.21,1.8,r),INK)
    bead((center,y-1.42,z-.38*r),(.81*r,.65,.44*r),PINK)
    for k in SIDES:
        bead((center+k*r,y-.25,z+.47*r),(.34*r,1.1,.38*r),INK)


def snowman():
    bead((0,0,-20),(29,27,24),SNOW)
    for z, y in [(-16,-27),(-29,-25)]:
        bead((0,y,z),(3.3,2.4,3.3),NAVY)
    for k in SIDES:
        cord([(20*k,0,-13),(41*k,-2,4)],2.4,WOOD)
        cord([(34*k,-1,-2),(35*k,-1,7)],2,WOOD)
    bead((0,0,12),(24,22,22),'f4faff')
    bead((0,0,-3),(26,24,6.6),RED)
    bead((14,-23,-14),(5.4,4,14),RED,-18)
    bead((16,-23,-21),(5.6,4.2,2),GOLD,-18)
    bead((11,-22,-5),(7,6,6),RED)
    bead((0,0,29),(25,23,3.4),NAVY)
    block((0,0,37),(16,14,9),NAVY,5)
    block((0,0,33),(16.4,14.4,2.6),TEAL,2)
    eyes(-20,14,9,3.9)
    arc((-5,-21,7),(0,-24,2),(5,-21,7),1.25,INK)
    def carrot(t,a):
        r = 5*(1-t)**.7*sin(pi*min(t*6,.5))
        return 6*t+r*cos(a), -16*t, r*sin(a)
    lathe(coll,'Carrot',root,(0,-20,11),clay('ff7118'),carrot)


def penguin():
    bead((0,0,-8),(31,26,34),NAVY)
    bead((0,-10,-11),(26,19,29),MILK)
    bead((0,0,15),(30,26,26),NAVY)
    bead((0,19,-28),(11,12,8),NAVY)
    for k in SIDES:
        bead((k*11,-17,12),(14,10,17),SNOW,k*14)
        bead((k*33,-1,-9),(8,9,22),'1c2443',-k*26)
        bead((k*14,-7,-39),(12,16,5.5),GOLD)
    eyes(-26,13,11,4.5,1.5)
    bead((0,-27,5),(6,7,3.2),'ec5b15')
    bead((0,-28,8),(8,8,4),GOLD)
    bead((7,0,39),(3,5,9),NAVY,48)
    bead((-1,0,41),(3,4,6),NAVY,-18)


def snowflake():
    # Six separate dendrites. The faceted blue spine stays broad on turns.
    for i in range(6):
        a = i*tau/6
        def spoke(u,v,d=0):
            return u*cos(a)+v*sin(a),d,v*cos(a)-u*sin(a)
        for u,v,w in [(0,11,46),(-10,26,36),(10,26,36)]:
            p, q = spoke(0,v), spoke(u,w)
            cord([p,q],3.9 if u else 4.5,BLUE)
            cord([spoke(0,v,-2),spoke(u,w,-2)],2.9 if u else 3.6,SKY)
        bead(spoke(0,45,-4),(2.6,2.6,2.6),SNOW)
    bead((0,0,0),(20,13,20),BLUE)
    bead((0,-4,0),(18.5,13,18.5),'b8f5ff')
    eyes(-16,2,7.3,3.65,2.5)
    smile(-16.6,-4.5,3.4)
    bead((0,11,0),(10,3.8,10),SKY)


def bear():
    bead((0,0,-17),(29,25,26),SNOW)
    bead((0,23,-25),(8,8,8),'ffffff')
    for k in SIDES:
        bead((k*17,-9,-35),(12,16,11),'f6fcff')
        bead((k*28,-11,-13),(11,13,15),SNOW,-22*k)
        bead((k*22,0,33),(10,8,10),SNOW)
        bead((k*22,-5,33),(6,4,6),'eea59e')
    bead((0,-1,13),(33,27,27),'f3fcff')
    eyes(-25,14,13,4.7,3)
    bead((0,-25,7),(14,10,10),MILK)
    smile(-34,4,3.5)
    bead((0,-35,10),(7.5,4.4,5),INK)
    bead((-2,-39,12),(2.4,.8,1.2),'bcd2ea')


def ice():
    # A frosted core under a clear tinted shell, with trapped bubbles and gleams.
    glass = finish('Ice glaze','61e6ff',rough=.18,spec=.45)
    glass.node_tree.nodes['Principled BSDF'].inputs['Transmission Weight'].default_value = .58
    glass.node_tree.nodes['Principled BSDF'].inputs['IOR'].default_value = 1.16
    block((0,0,0),(33,33,33),SKY,9).data.materials[0] = glass
    block((0,0,-1),(28,28,28),'42c1ff',8)
    block((0,0,-23),(29,29,7),'247fda',5)
    for k in SIDES:
        for i in range(3):
            r = (4,2.1,1.5)[i]
            bead((k*29,12-5*i,7+7*i),(r,)*3,SNOW)
        cord([(k*33,-20,18),(k*33,-6,26)],1.65,SNOW)
        cord([(k*33,-19,11),(k*33,-13,15)],1,SNOW)
    cord([(-21,-33,14),(-12,-33,24)],2.1,SNOW)
    cord([(-12,-33,16),(-6,-33,23)],1,SNOW)
    cord([(3,-14,33),(20,1,33)],1.65,SNOW)
    eyes(-33,0,13,5,0)
    smile(-33,-9,4.5)


def fox():
    fur, tips = 'ff751e', '702a28'
    # Taper the white-tipped brush away from the curled haunch.
    def brush(t,a):
        r = 14*sin(pi*t)**.72
        return 4+33*sin(t*1.85)+r*cos(a), 10+9*sin(t*pi)+r*sin(a), -37+51*t
    tail = lathe(coll,'Brush',root,(0,0,0),clay(fur),brush)
    tail.data.materials.append(clay(MILK))
    for poly in tail.data.polygons:
        poly.material_index = int(poly.center.z > -3)
    bead((-5,0,-19),(21,19,23),fur)
    bead((-5,-11,-18),(15,12,19),MILK)
    for k in SIDES:
        x = -5+19*k
        def ear(t,a):
            r = 15*(1-t)**.65*sin(pi*min(t*3,.5))
            return 9*k*t+r*cos(a),.78*r*sin(a),35*t
        outer = lathe(coll,'Ear',root,(x-3*k,0,13),clay(fur),ear)
        outer.data.materials.append(clay(tips))
        for poly in outer.data.polygons:
            poly.material_index = int(poly.center.z > 26)
        bead((x+k,-7,29),(6,3.4,10),PINK,k*17)
        bead((-5+13*k,-13,-33),(7.5,9,10),tips)
    bead((-5,0,10),(29,24,23),fur)
    for k in SIDES:
        bead((-5+14*k,-12,3),(18,11,9),MILK,-k*19)
    bead((-5,-21,4),(11,11,8),MILK)
    eyes(-22.8,12,10.8,4.25,1.2,-5)
    bead((-5,-31,7),(5.3,3.5,3.6),INK)
    arc((-9,-30,3),(-5,-33,-.5),(-1,-30,3),1,INK)


def ball():
    # Curved beach-ball panels meet at two slanted pole caps.
    colors = [RED, GOLD, MILK, TEAL, BLUE, 'ff4862', GOLD, BLUE]
    sphere = oval(coll,'Panels',root,(0,0,0),clay(colors[0]),(41,)*3,rows=48,sides=128)
    for color in colors[1:]:
        sphere.data.materials.append(clay(color))
    for poly in sphere.data.polygons:
        x,y,z = poly.center
        poly.material_index = int((atan2(y,x)+pi) * 8/tau) % 8
    sphere.rotation_euler.y = radians(-29)
    for k in SIDES:
        bead((-19*k,0,34*k),(12,12,3.8),MILK,-29)
    eyes(-39,1,13,5.3,4)
    smile(-40,-8,4.7)
    glint = bead((-20,-29,21),(3.3,1.3,7),'ffffff',36)
    glint.rotation_euler = (glint.location.to_track_quat('-Y','Z').to_matrix()
                            @ glint.rotation_euler.to_matrix()).to_euler()


def cup():
    # A continuous profile runs up the outside and back down the hollow bowl.
    profile = [(0,-33),(17,-33),(20,-32),(21,-30),(21,-28),(24,-26),
               (28,-21),(31,-12),(33,0),(34,22),(34,27),(33,29),(31,30),
               (29,29),(28,27),(28,1),(26,-13),(22,-20),(15,-24),(0,-24)]
    def bowl(t,a):
        r,h = profile[round(t*(len(profile)-1))]
        return r*cos(a),r*sin(a),h
    body = lathe(coll,'Bowl',root,(-8,0,0),clay(RED),bowl,len(profile)-1,80)
    body.data.materials.append(clay(MILK))
    for poly in body.data.polygons:
        poly.material_index = int(poly.center.z > 25)
    cord([(22+25*sin(t*pi/40)+2*cos(t*pi/40),0,1+19*cos(t*pi/40))
          for t in range(41)],5.5,RED)
    bead((-8,0,-30),(21.5,21.5,4),GOLD)
    eyes(-31,5,12,5,4,-8)
    smile(-33,-4,4.5,-8)


def bed():
    # Give the footboard a low rail so the pillow is visible even from the foot.
    block((0,0,-14),(42,25,5),WOOD,3)
    block((0,0,-6),(42,25,5.5),MILK,5)
    for k in SIDES:
        for j in SIDES:
            h = 30 if j == -1 else 6
            block((43*j,24*k,(h-31)/2),(3.4,3.4,(h+31)/2),OAK,2.4)
            bead((43*j,24*k,h),(4.5,)*3,GOLD)
    block((-43,0,5),(3.2,24,21),OAK,3)
    block((43,0,-7),(3.2,24,11),OAK,3)
    block((-29,0,5),(11,21,6),'fffaff',5.9).rotation_euler.y = radians(16)
    block((11,0,-4),(29,27,9),BLUE,5)
    block((-12,0,-2),(6,27.5,9),SKY,4.5)
    for x in (26,33):
        block((x,0,-4),(1.6,27.3,9.3),TEAL,1.4)
    # Keep the face upright on the hanging side of the quilt.
    eyes(-27,-2,7.2,3,0,10)
    smile(-27,-7,2.7,10)


def chair():
    for k in SIDES:
        for j in SIDES:
            block((k*21,j*19,-26),(4.3,4.3,18),WOOD,2.6)
        block((k*21,19,15),(4.3,4.3,25),WOOD,3)
        bead((k*21,19,40),(5,5,5),GOLD)
    block((0,0,-10),(28,25,5),OAK,4)
    block((0,0,-4),(26,23,5),TEAL,4.8)
    block((0,19,25),(23,5,18),OAK,4.8)
    bead((0,19,38),(23,5,8),OAK)
    eyes(14,28,9,4.2,0)
    smile(14,20,3.8)


HOME = [ball, cup, bed, chair]
WINTER = [snowman, penguin, snowflake, bear, ice, fox]


def render(output, models, *, views=None):
    global root, coll
    scene = bpy.context.scene
    scene.view_settings.view_transform = 'Standard'
    scene.view_settings.exposure = -.3
    scene.cycles.samples = 12
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 5
    scene.render.resolution_x = scene.render.resolution_y = 448
    for model in models:
        coll = group(model.__name__, scene.collection)
        root = place(coll, 'Turntable', None, (0,0,1))
        root.scale = (.02,)*3
        model()
        camera = scene.camera
        if views is None:
            pitch = {ice:17, cup:19, bed:31, chair:18}.get(model,8)
            front = {ice:-21, cup:-9, bed:-24, chair:-19}.get(model,0)
            side = {snowflake:42, cup:36, bed:53}.get(model,59)
            scale = 2.45 if model is bed else 2.2
        else:
            pitch, front, side, scale = views[model]
        camera.rotation_euler.x = radians(90-pitch)
        camera.location = Vector((0,0,1))+camera.rotation_euler.to_matrix() @ Vector((0,0,8))
        camera.data.ortho_scale = scale
        for i,angle in enumerate([front,-side,180+front,side]):
            root.rotation_euler.z = radians(angle)
            scene.render.filepath = str(output / f'{model.__name__}-{i}.png')
            bpy.ops.render.render(write_still=True)
        coll.hide_render = True


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--')+1:]
    render(Path(args[0]).resolve(), WINTER+HOME)
