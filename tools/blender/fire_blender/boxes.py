"""Boîtes alignées sur les axes, en coordonnées monde Blender : [x0, x1, y0, y1, z0, z1]."""

from mathutils import Vector


def world_matrix(obj):
    """Matrice monde calculée depuis les transformations de l'objet et de ses parents.

    N'utilise pas obj.matrix_world : Blender ne la met pas à jour pour les objets masqués
    (plafonds, murs de coupe) ni pour les objets créés sans interface. Les contraintes ne sont pas
    prises en compte.
    """
    M = obj.matrix_basis
    if obj.parent is not None:
        M = world_matrix(obj.parent) @ obj.matrix_parent_inverse @ M
    return M.copy()


def box_world(M, x0, x1, y0, y1, z0, z1):
    """Boîte locale (dans le repère de la matrice M) -> boîte englobante monde."""
    pts = [M @ Vector((x, y, z)) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]
    return _bounds(pts)


def obj_box(obj, M=None):
    """Boîte englobante monde d'un objet (M remplace sa matrice monde, pour les instances)."""
    M = world_matrix(obj) if M is None else M
    return _bounds([M @ Vector(c) for c in obj.bound_box])


def opening_wall(M, half, opening, opening_height, y0, y1, height):
    """Mur de largeur 2*half (axe X local) percé d'une ouverture centrée de largeur 2*opening :
    deux montants et un linteau au-dessus de l'ouverture."""
    return [
        box_world(M, -half, -opening, y0, y1, 0, height),
        box_world(M, opening, half, y0, y1, 0, height),
        box_world(M, -opening, opening, y0, y1, opening_height, height),
    ]


def union(boxes, z0=None, z1=None):
    """Boîte englobant toutes les boîtes ; z0/z1 remplacent la hauteur si fournis."""
    b = [min(x[0] for x in boxes), max(x[1] for x in boxes), min(x[2] for x in boxes),
         max(x[3] for x in boxes), min(x[4] for x in boxes), max(x[5] for x in boxes)]
    if z0 is not None:
        b[4] = z0
    if z1 is not None:
        b[5] = z1
    return b


def merge_boxes(boxes, eps=1e-3):
    """Fusionne les boîtes identiques sur deux axes et contiguës (ou chevauchantes) sur le troisième."""
    boxes = [[round(v, 3) for v in b] for b in boxes]
    changed = True
    while changed:
        changed = False
        for i in range(len(boxes)):
            for j in range(i + 1, len(boxes)):
                a, b = boxes[i], boxes[j]
                for ax in range(3):
                    others = [k for k in range(3) if k != ax]
                    same = all(abs(a[2 * k] - b[2 * k]) < eps and abs(a[2 * k + 1] - b[2 * k + 1]) < eps for k in others)
                    if same and a[2 * ax] <= b[2 * ax + 1] + eps and b[2 * ax] <= a[2 * ax + 1] + eps:
                        a[2 * ax] = min(a[2 * ax], b[2 * ax])
                        a[2 * ax + 1] = max(a[2 * ax + 1], b[2 * ax + 1])
                        boxes.pop(j)
                        changed = True
                        break
                if changed:
                    break
            if changed:
                break
    return boxes


def _bounds(pts):
    return [min(p.x for p in pts), max(p.x for p in pts), min(p.y for p in pts),
            max(p.y for p in pts), min(p.z for p in pts), max(p.z for p in pts)]
