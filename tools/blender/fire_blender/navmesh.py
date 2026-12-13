"""Navmesh en polygones convexes partageant leurs sommets, compatible Yuka NavMesh.

Le jeu fournit des rectangles praticables et des rectangles d'obstacles (déjà élargis du rayon
de l'agent) ; ils sont rastérisés sur une grille, nettoyés, puis recouverts de rectangles fusionnés.
Les sommets intermédiaires sont ajoutés le long des arêtes partagées (pas de jonction en T).
"""

import math
from collections import deque

import bpy
import numpy as np
from mathutils import Vector

CELL = 0.1      # résolution de la grille (m)
Z_OFF = 0.002   # hauteur au-dessus du sol


def aabb(M, x0, x1, y0, y1):
    """Rectangle local (repère de M) -> rectangle monde (x0, x1, y0, y1)."""
    pts = [M @ Vector((x, y, 0)) for x in (x0, x1) for y in (y0, y1)]
    return (min(p.x for p in pts), max(p.x for p in pts), min(p.y for p in pts), max(p.y for p in pts))


def obj_aabb(M, obj, grow):
    """Emprise au sol d'un objet (matrice M), élargie de `grow` (rayon de l'agent)."""
    pts = [M @ Vector(c) for c in obj.bound_box]
    return (min(p.x for p in pts) - grow, max(p.x for p in pts) + grow,
            min(p.y for p in pts) - grow, max(p.y for p in pts) + grow)


def rasterize(walk, obst, cell=CELL):
    """Grille booléenne : praticable = dans un rectangle de `walk` et hors de tout `obst`."""
    xs0 = min(r[0] for r in walk) - 1
    ys0 = min(r[2] for r in walk) - 1
    nx = int((max(r[1] for r in walk) - xs0) / cell) + 3
    ny = int((max(r[3] for r in walk) - ys0) / cell) + 3
    g = np.zeros((ny, nx), dtype=bool)

    def span(a0, a1, origin):
        i0 = int(math.ceil((a0 - origin) / cell - 0.5))
        i1 = int(math.floor((a1 - origin) / cell - 0.5))
        return max(i0, 0), i1

    for value, rects in ((True, walk), (False, obst)):
        for x0, x1, y0, y1 in rects:
            i0, i1 = span(x0, x1, xs0)
            j0, j1 = span(y0, y1, ys0)
            if i1 >= i0 and j1 >= j0:
                g[j0:j1 + 1, i0:i1 + 1] = value
    return g, xs0, ys0


def clean(g):
    """Ouverture morphologique (supprime les bandes d'une cellule) puis garde la plus grande zone connexe."""
    e = g.copy()
    e[1:, :] &= g[:-1, :]
    e[:-1, :] &= g[1:, :]
    e[:, 1:] &= g[:, :-1]
    e[:, :-1] &= g[:, 1:]
    d = e.copy()
    d[1:, :] |= e[:-1, :]
    d[:-1, :] |= e[1:, :]
    d[:, 1:] |= e[:, :-1]
    d[:, :-1] |= e[:, 1:]
    g = d & g
    labels = np.zeros(g.shape, dtype=np.int32)
    best, best_n, current = 0, 0, 0
    ny, nx = g.shape
    for j0, i0 in zip(*np.nonzero(g)):
        if labels[j0, i0]:
            continue
        current += 1
        n = 0
        queue = deque([(j0, i0)])
        labels[j0, i0] = current
        while queue:
            j, i = queue.popleft()
            n += 1
            for jj, ii in ((j + 1, i), (j - 1, i), (j, i + 1), (j, i - 1)):
                if 0 <= jj < ny and 0 <= ii < nx and g[jj, ii] and not labels[jj, ii]:
                    labels[jj, ii] = current
                    queue.append((jj, ii))
        if n > best_n:
            best, best_n = current, n
    return labels == best


def rectangles(g):
    """Recouvrement glouton de la grille par des rectangles (i0, i1, j0, j1), bornes exclusives."""
    ny, nx = g.shape
    used = np.zeros_like(g)
    rects = []
    for j in range(ny):
        i = 0
        while i < nx:
            if g[j, i] and not used[j, i]:
                i1 = i
                while i1 + 1 < nx and g[j, i1 + 1] and not used[j, i1 + 1]:
                    i1 += 1
                j1 = j
                while j1 + 1 < ny and g[j1 + 1, i:i1 + 1].all() and not used[j1 + 1, i:i1 + 1].any():
                    j1 += 1
                used[j:j1 + 1, i:i1 + 1] = True
                rects.append((i, i1 + 1, j, j1 + 1))
                i = i1 + 1
            else:
                i += 1
    return rects


def build_mesh(name, rects, xs0, ys0, z, collection, cell=CELL, z_off=Z_OFF):
    """Crée (ou remplace) l'objet `name` : une face par rectangle, sommets partagés aux jonctions."""
    pts = {}
    for i0, i1, j0, j1 in rects:
        for p in ((i0, j0), (i1, j0), (i1, j1), (i0, j1)):
            pts[p] = None
    by_row, by_col = {}, {}
    for (i, j) in pts:
        by_row.setdefault(j, []).append(i)
        by_col.setdefault(i, []).append(j)
    for d in (by_row, by_col):
        for k in d:
            d[k].sort()
    index = {p: n for n, p in enumerate(pts)}
    faces = []
    for i0, i1, j0, j1 in rects:
        f = [(i, j0) for i in by_row[j0] if i0 <= i < i1]
        f += [(i1, j) for j in by_col[i1] if j0 <= j < j1]
        f += [(i, j1) for i in reversed(by_row[j1]) if i0 < i <= i1]
        f += [(i0, j) for j in reversed(by_col[i0]) if j0 < j <= j1]
        faces.append([index[p] for p in f])
    verts = [(xs0 + i * cell, ys0 + j * cell, z + z_off) for (i, j) in pts]
    old = bpy.data.objects.get(name)
    if old:
        old_mesh = old.data
        bpy.data.objects.remove(old, do_unlink=True)
        if old_mesh.users == 0:
            bpy.data.meshes.remove(old_mesh)
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    obj = bpy.data.objects.new(name, me)
    collection.objects.link(obj)
    return obj


def build(name, walk, obst, z, collection, cell=CELL, z_off=Z_OFF):
    """Pipeline complet. Retourne (objet, surface praticable en m²)."""
    g, xs0, ys0 = rasterize(walk, obst, cell)
    g = clean(g)
    obj = build_mesh(name, rectangles(g), xs0, ys0, z, collection, cell, z_off)
    return obj, round(float(g.sum()) * cell * cell, 1)
