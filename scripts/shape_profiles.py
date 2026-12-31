"""Canvas paths from src/ui/shapeTextures.js for clay cutters and print proofs."""
from math import cos, sin, tau


def heart_points():
    points = []
    for a,b,c,d in [((128,222),(92,192),(24,148),(24,93)),
                    ((24,93),(24,42),(83,18),(128,68))]:
        for i in range(16):
            t = i/16
            u = 1-t
            points.append(tuple(u**3*p+3*u*u*t*q+3*u*t*t*r+t**3*s
                                for p,q,r,s in zip(a,b,c,d)))
    return points+[(128,68)]+[(256-x,y) for x,y in points[:0:-1]]


PROFILES = {
    'circle': ('f6bb51', [(128+90*cos(i*tau/72),128+90*sin(i*tau/72)) for i in range(72)]),
    'square': ('70c6de', [(42,42),(214,42),(214,214),(42,214)]),
    'triangle': ('8acc57', [(128,32),(234,210),(22,210)]),
    'rectangle': ('a78ce5', [(23,68),(233,68),(233,188),(23,188)]),
    'star': ('f69d4d', [(128+r*sin(i*tau/10),135-r*cos(i*tau/10))
                        for i,r in enumerate([106,48]*5)]),
    'heart': ('ef8199', heart_points()),
}
