"""Navmesh triangulé le long des contours exacts, compatible Yuka NavMesh.

Le jeu fournit des surfaces praticables (rectangles) et des obstacles (rectangles ou polygones convexes
orientés, déjà élargis du rayon de l'agent). La zone praticable est leur différence ; seul son contour
est triangulé (Delaunay) : un obstacle en biais ne coûte que ses quatre coins, un couloir vide deux
triangles, et les triangles restent compacts, ce dont Yuka a besoin pour bien choisir entre deux
itinéraires (il les compare de centre en centre).
"""

from collections import deque

import bpy
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt

Z_OFF = 0.002      # hauteur au-dessus du sol
SNAP = 0.01        # arrondi des coins (m) : évite les triangles filiformes entre deux bords presque alignés
FLATNESS = 0.005   # écart au contour en deçà duquel un sommet est superflu (m)
EPSILON = 1e-4
CONVEX_HULL, INSIDE_FACES = 0, 1   # types de sortie de delaunay_2d_cdt


def aabb(M, x0, x1, y0, y1):
    """Rectangle local (repère de M) -> rectangle monde (x0, x1, y0, y1)."""
    pts = [M @ Vector((x, y, 0)) for x in (x0, x1) for y in (y0, y1)]
    return (min(p.x for p in pts), max(p.x for p in pts), min(p.y for p in pts), max(p.y for p in pts))


def obj_aabb(M, obj, grow):
    """Emprise au sol d'un objet (matrice M), élargie de `grow` (rayon de l'agent)."""
    pts = [M @ Vector(c) for c in obj.bound_box]
    return (min(p.x for p in pts) - grow, max(p.x for p in pts) + grow,
            min(p.y for p in pts) - grow, max(p.y for p in pts) + grow)


def oriented_box(M, grow):
    """Emprise au sol d'une boîte orientée (cube unité de matrice M, voir markers.py), élargie de `grow` :
    polygone [(x, y)] de ses 4 coins."""
    c, ex, ey = M.translation.xy, M.col[0].xy, M.col[1].xy
    ux, uy = ex.normalized(), ey.normalized()
    hx, hy = ex.length + grow, ey.length + grow
    return [tuple(c + ux * sx * hx + uy * sy * hy) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]


def _polygon(shape):
    """Rectangle (x0, x1, y0, y1) ou polygone convexe -> sommets en sens direct."""
    if not isinstance(shape[0], (tuple, list)):
        x0, x1, y0, y1 = shape
        return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)] if x1 > x0 and y1 > y0 else []
    return list(shape) if _area([Vector(p) for p in shape]) > 0 else list(shape)[::-1]


def _area(points):
    return sum(a.cross(b) for a, b in zip(points, points[1:] + points[:1])) / 2


def _sides(face):
    return zip(face, face[1:] + face[:1])


def walkable(walk, obst):
    """Triangles couverts par un rectangle de `walk` et par aucun obstacle : (sommets, triangles).

    Les rectangles praticables sont élargis d'un demi-arrondi, pour que deux surfaces qui se touchent
    restent reliées une fois leurs coins arrondis."""
    joint = SNAP / 2
    floors = [_polygon((x0 - joint, x1 + joint, y0 - joint, y1 + joint)) for x0, x1, y0, y1 in walk]
    shapes = [p for p in floors if p]
    floor_count = len(shapes)
    shapes += [p for p in map(_polygon, obst) if p]
    points, faces = [], []
    for shape in shapes:
        faces.append(range(len(points), len(points) + len(shape)))
        points += [Vector((round(x / SNAP) * SNAP, round(y / SNAP) * SNAP)) for x, y in shape]
    verts, _, triangles, _, _, sources = delaunay_2d_cdt(points, [], [list(f) for f in faces], INSIDE_FACES, EPSILON)
    return verts, [t for t, covering in zip(triangles, sources) if covering and max(covering) < floor_count]


def largest_area(verts, triangles):
    """Triangles de la plus grande zone d'un seul tenant."""
    neighbours = {}
    for n, triangle in enumerate(triangles):
        for side in _sides(triangle):
            neighbours.setdefault(frozenset(side), []).append(n)
    best, best_area, seen = [], 0.0, set()
    for start in range(len(triangles)):
        if start in seen:
            continue
        seen.add(start)
        zone, queue = [], deque([start])
        while queue:
            triangle = triangles[queue.popleft()]
            zone.append(triangle)
            for side in _sides(triangle):
                for n in neighbours[frozenset(side)]:
                    if n not in seen:
                        seen.add(n)
                        queue.append(n)
        area = sum(_area([verts[i] for i in t]) for t in zone)
        if area > best_area:
            best, best_area = zone, area
    return best


def contours(verts, triangles):
    """Contours d'une zone, extérieur et trous, sans leurs sommets superflus."""
    sides = {side for t in triangles for side in _sides(t)}
    following = {}
    for a, b in sides:
        if (b, a) not in sides:
            following.setdefault(a, []).append(b)
    out = []
    while following:
        start = current = next(iter(following))
        contour = []
        while True:
            contour.append(verts[current])
            after = following[current].pop()
            if not following[current]:
                del following[current]
            current = after
            if current == start:
                break
        out.append(_simplified(contour))
    return out


def _simplified(contour):
    points, i = list(contour), 0
    while i < len(points) and len(points) > 3:
        before, point, after = points[i - 1], points[i], points[(i + 1) % len(points)]
        base, offset = after - before, point - before
        is_between = 0 < offset.dot(base) < base.length_squared
        if is_between and abs(offset.cross(base)) < FLATNESS * base.length:
            points.pop(i)
            i = max(i - 1, 0)
        else:
            i += 1
    return points


def triangulate(outlines):
    """Triangulation de Delaunay de l'intérieur des contours (règle pair-impair) : (sommets, triangles)."""
    points = [p for outline in outlines for p in outline]
    sides, first = [], 0
    for outline in outlines:
        sides += _sides(list(range(first, first + len(outline))))
        first += len(outline)
    verts, _, triangles, *_ = delaunay_2d_cdt(points, sides, [], CONVEX_HULL, EPSILON)

    def is_inside(p):
        crossed = [a for a, b in ((points[i], points[j]) for i, j in sides)
                   if (a.y > p.y) != (b.y > p.y) and p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x]
        return len(crossed) % 2 == 1

    return verts, [t for t in triangles if is_inside(sum((verts[i] for i in t), Vector((0, 0))) / 3)]


def build(name, walk, obst, z, collection, z_off=Z_OFF):
    """Crée (ou remplace) l'objet `name`. Retourne (objet, surface praticable en m²)."""
    verts, triangles = walkable(walk, obst)
    verts, triangles = triangulate(contours(verts, largest_area(verts, triangles)))
    old = bpy.data.objects.get(name)
    if old:
        old_mesh = old.data
        bpy.data.objects.remove(old, do_unlink=True)
        if old_mesh.users == 0:
            bpy.data.meshes.remove(old_mesh)
    me = bpy.data.meshes.new(name)
    me.from_pydata([(p.x, p.y, z + z_off) for p in verts], [], triangles)
    me.update()
    obj = bpy.data.objects.new(name, me)
    collection.objects.link(obj)
    return obj, round(sum(p.area for p in me.polygons), 1)
