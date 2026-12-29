"""Blender modelling tools in studio coordinates. Front is -Y, Z is up."""
from math import cos, sin, pi, tau, sqrt, copysign
from mathutils import Vector
import bpy
from build_redbok import place, lathe, finish, rgb, blend, group

SIDES = ((-1, ".R"), (1, ".L"))  # anatomical sides


def power(x, n):
    return copysign(abs(x)**n, x)


def step(t):
    return (1-cos(pi*t))/2


def wash(low, high):
    a, b = rgb(low), rgb(high)
    return lambda t, angle, point: blend(a, b, step(t))


class Clay:
    """Build in world coordinates, then articulate at the named pivots."""
    def __init__(self, scene, name):
        self.base = group(name, scene.collection)
        self.root = place(self.base, name + "_Root", None, (0, 0, 0))
        self.sections = {}
        self.origins = {self.root: Vector()}
        self.section("Body")
        self.ink = finish("Black cherry", "290e20", .54, .1)
        self.tongue = finish("Watermelon pink", "ff5368", .46, .18, glow=.15)
        self.white = finish("Porcelain", "fff9e8", .44, .18)
        self.glint = finish("Window light", "fff9f3", .26, glow=.65)
        self.spark = finish("Reflected sky", "ffbdb2", .29, glow=.33)
        self.eye = finish("Polished damson", "1f1529", .245, .16, paint=True)
        self.rose = finish("Peony", "ff7881", .49, .15, glow=.06)

    def section(self, name, parent=None):
        if name not in self.sections:
            self.sections[name] = group(name, self.base)
        self.coll = self.sections[name]
        self.parent = parent or self.root

    def pivot(self, name, pos):
        ob = place(self.coll, name, self.parent, Vector(pos)-self.origins[self.parent])
        self.origins[ob] = Vector(pos)
        self.parent = ob
        return ob

    def form(self, name, pos, mat, surface, paint=None, rows=32, sides=48):
        return lathe(self.coll, name, self.parent, Vector(pos)-self.origins[self.parent],
                     mat, surface, rows, sides, paint)

    def lump(self, name, pos, radii, mat, n=1, lean=0, taper=0,
             paint=None, warp=None, roll=0, rows=32, sides=48):
        """Rounded block with optional asymmetry, taper and painted surface."""
        rx, ry, rz = radii
        def surface(t, a):
            h = power(-cos(pi*t), n)
            r = sin(pi*t)**n * (1+taper*h)
            pt = rx*r*power(cos(a), n), ry*r*power(sin(a), n), rz*h
            return warp(*pt) if warp else pt
        o = self.form(name, pos, mat, surface, paint, rows, sides)
        o.rotation_euler = (0, lean, roll)
        return o

    def body(self, name, z, radii, mat, n=1, taper=0, paint=None, rows=64, sides=96):
        """Return the matching depth function so facial relief hugs the surface."""
        self.lump(name, (0, 0, z), radii, mat, n, taper=taper, paint=paint, rows=rows, sides=sides)
        rx, ry, rz = radii
        p = 2/n
        def skin(x, height):
            h = (height-z)/rz
            r = max(0, 1-abs(h)**p)**(1/p)*(1+taper*h)
            return -ry*max(0, r**p-abs(x/rx)**p)**(1/p)
        self.skin = skin
        return skin

    def stroke(self, name, mat, pts, width, radii=None):
        """Bezier tube with editable pressure at each knot."""
        c = bpy.data.curves.new(name, "CURVE")
        c.dimensions = "3D"
        c.bevel_depth, c.bevel_resolution, c.use_fill_caps = width, 4, True
        c.materials.append(mat)
        sp = c.splines.new("BEZIER")
        sp.bezier_points.add(len(pts)-1)
        for i, (k, pt) in enumerate(zip(sp.bezier_points, pts)):
            k.co = Vector(pt)-Vector(pts[0])
            k.handle_left_type = k.handle_right_type = "AUTO"
            k.radius = radii[i] if radii else 1
        return place(self.coll, name, self.parent, Vector(pts[0])-self.origins[self.parent], c)

    def line(self, name, mat, pts, width, offset=.009, radii=None):
        return self.stroke(name, mat, [(x, self.skin(x, z)-offset, z) for x, z in pts], width, radii)

    def patch(self, name, mat, x, z, w, h, depth, offset=0, bend=0, tilt=0,
              paint=None, profile=None, skin=None):
        skin = skin or self.skin
        y = skin(x, z)-offset
        def surface(t, a):
            u, v = sin(pi*t)*cos(a), sin(pi*t)*sin(a)
            if profile:
                u, v = profile(u, v)
            dx, dz = w*u, h*v + bend*u*u + tilt*u
            return dx, skin(x+dx, z+dz)-offset-y+depth*cos(pi*t), dz
        return self.form(name, (x, y, z), mat, surface, paint, 32, 64)

    def eyes(self, x, z, w, h, cheek, *, setback=.002, tilt=0):
        top, bottom = rgb("140e1d"), rgb("604565")
        for s, suffix in SIDES:
            cx = s*x
            d = .33*w
            def shade(t, a, p):
                return blend(top, bottom, min((-p[2]/h-.30)*1.5,
                             4*((p[0]/w)**2+((p[2]-.16*h)/h)**2-.74)))
            self.patch("Eye"+suffix, self.eye, cx, z, w, h, d, setback, tilt=s*tilt, paint=shade)
            def cornea(xx, zz):
                u = (xx-cx)/w
                v = (zz-z-s*tilt*u)/h
                return self.skin(xx, zz)-setback-d*sqrt(max(0, 1-u*u-v*v))
            for label, mat, u, v, r in (("Gleam", self.glint, -.27, .39, .404),
                                         ("Spark", self.spark, .45, -.48, .155)):
                self.patch(label+suffix, mat, cx+w*u, z+h*v+s*tilt*u, w*r, h*r*.78,
                           .006, .001, tilt=.004, skin=cornea)
            if cheek:
                xx, zz, a, b = cheek
                self.patch("Blush"+suffix, self.rose, s*xx, zz, a, b, .012)

    def smile(self, z, w, h, bend=.03):
        def contour(u, v):
            return u*(1+.18*v), v*(1-.18*v)
        self.patch("Smile", self.ink, 0, z, w, h, .014, .003, bend, profile=contour)
        self.patch("Tongue", self.tongue, 0, z-.58*h, w*.64, h*.49, .01, .016, bend*.37)
