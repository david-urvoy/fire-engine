"""Repères exportés dans les .glb : nœuds sans géométrie que le code du jeu lit par leur nom.

Un repère est un triplet (nom du nœud, matrice Blender, extras). Une boîte (collider, sensor,
écriteau) est un cube unité transformé : sa position et sa rotation sont celles de la boîte, son
échelle ses demi-tailles. C'est ce que donne un empty Blender affiché en cube de taille 1, et ce que
lit le domaine `gltf` de fire-engine. Les extras deviennent le `userData` du nœud dans three.js.
"""

from mathutils import Matrix, Vector

COLLIDER = "COL_"            # préfixe des colliders (empties cubes dans Blender, nœuds dans le .glb)
POINT_OF_INTEREST = "POI_"   # préfixe des points d'intérêt (empties : position et orientation)
ITEM = "ITEM_"               # préfixe des emplacements d'objets (empties : position et orientation)
PANEL = "PANEL_"             # préfixe des panneaux de commande (empties : centre de leur face, ou base au sol, et orientation)
DOOR = "DOOR_"               # préfixe des portes mobiles (empties cubes : le battant fermé)
GRAVITY = "GRAVITY_"         # préfixe des volumes de gravité artificielle (empties cubes)
HIDING_SPOT = "HIDING_"      # préfixe des cachettes (empties cubes : le meuble, sa face avant vers -Y)


def box_matrix(b):
    """Boîte alignée Blender [x0, x1, y0, y1, z0, z1] -> matrice du cube unité équivalent."""
    x0, x1, y0, y1, z0, z1 = b
    center = Vector(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2))
    half = ((x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2)
    return Matrix.Translation(center) @ Matrix.Diagonal((*half, 1.0))


def empty_matrix(M, empty):
    """Matrice monde `M` d'un empty cube -> matrice du cube unité (taille d'affichage comprise)."""
    return M @ Matrix.Scale(empty.empty_display_size, 4)


def placed_boxes(objects, prefix, world):
    """Repères des empties cubes de `objects` dont le nom commence par `prefix`, triés par nom
    (`world` : objet -> matrice monde)."""
    return sorted(((o.name.split(".")[0], empty_matrix(world(o), o), {})
                   for o in objects if o.type == 'EMPTY' and o.name.startswith(prefix)), key=lambda m: m[0])


def is_collider(obj):
    return obj.type == 'EMPTY' and obj.name.startswith(COLLIDER)


def colliders(named):
    """[(type, boîte alignée ou matrice)] -> repères 'COL_<type>_<n>', numérotés par type dans l'ordre."""
    counts, out = {}, []
    for kind, box in named:
        counts[kind] = counts.get(kind, 0) + 1
        M = box if isinstance(box, Matrix) else box_matrix(box)
        out.append((f"{COLLIDER}{kind}_{counts[kind]}", M, {}))
    return out
