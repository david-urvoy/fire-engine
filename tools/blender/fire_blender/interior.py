"""Export d'un intérieur vers un jeu React Three Fiber.

Un intérieur est un ensemble de salles réparties sur plusieurs niveaux, reliées par des
connecteurs (un .glb par niveau, ex. les couloirs d'un pont), avec un navmesh par niveau.
Chaque type de salle devient un .glb fusionné, qui porte aussi ses repères : des nœuds sans
géométrie (colliders, sensor, écriteaux, points d'intérêt) que le code du jeu lit par leur nom.
Le code du jeu est écrit à la main ; l'export ne l'écrit jamais.
"""

import os
from dataclasses import dataclass

from . import gltf
from .naming import kebab, pascal


@dataclass
class InteriorConfig:
    name: str                       # nom de l'intérieur, ex. 'ShipInterior' (navmeshes 'ship-interior-<niveau>.glb')
    models_dir: str                 # dossier des .glb des salles et des connecteurs (chemin absolu)
    navmesh_dir: str                # dossier des .glb de navmesh (chemin absolu)
    levels: tuple = ("Upper", "Middle", "Lower")
    connectors: str = "Corridors"   # nom des connecteurs (fichiers '<connecteurs>-<niveau>.glb')
    glass_material: str = ""        # matériau Blender dont les faces vont dans le nœud <Nom>Glass
    skip_visual: tuple = ()         # préfixes d'objets exclus du visuel (ex. battants de porte)


# ------------------------------------------------------------------ export .glb

def export_room(cfg, name, items, ceiling_items=(), markers=(), doors=()):
    """Salle -> <kebab>.glb avec les nœuds <Pascal>, <Pascal>Glass, <Pascal>Ceiling et ses repères (`markers`).

    doors : battants mobiles [(id, objets)], chacun dans ses nœuds <Pascal>Door<Id>(Glass), hors du visuel fusionné."""
    node = pascal(name)
    parts = gltf.merged_meshes(items, cfg.glass_material, cfg.skip_visual)
    nodes = [(node, parts["opaque"])]
    if "glass" in parts:
        nodes.append((node + "Glass", parts["glass"]))
    if ceiling_items:
        ceiling = gltf.merged_meshes(ceiling_items, cfg.glass_material, cfg.skip_visual)
        if "opaque" in ceiling:
            nodes.append((node + "Ceiling", ceiling["opaque"]))
        if "glass" in ceiling:
            _remove_mesh(ceiling["glass"])
    for door, leaf_items in doors:
        for part, mesh in gltf.merged_meshes(leaf_items, cfg.glass_material).items():
            nodes.append((node + "Door" + pascal(door) + ("Glass" if part == "glass" else ""), mesh))
    size, changed = gltf.export_glb(nodes, os.path.join(cfg.models_dir, kebab(name) + ".glb"), markers)
    return [n for n, _ in nodes], size, changed


def export_connectors(cfg, level, items, markers=()):
    """Connecteurs d'un niveau -> <connecteurs>-<niveau>.glb avec <Connecteurs><Niveau>(Glass) et ses repères."""
    node = pascal(cfg.connectors) + level
    parts = gltf.merged_meshes(items, cfg.glass_material, cfg.skip_visual)
    nodes = [(node, parts["opaque"])]
    if "glass" in parts:
        nodes.append((node + "Glass", parts["glass"]))
    size, changed = gltf.export_glb(nodes, os.path.join(cfg.models_dir, f"{kebab(cfg.connectors)}-{level.lower()}.glb"),
                                    markers)
    return [n for n, _ in nodes], size, changed


def export_navmesh(cfg, level, mesh):
    """Navmesh -> <intérieur>-<niveau>.glb avec un nœud NavMesh (le maillage source n'est pas modifié).
    Retourne (taille, modifié ?)."""
    return gltf.export_glb([("NavMesh", mesh.copy())], os.path.join(cfg.navmesh_dir, f"{kebab(cfg.name)}-{level}.glb"))


# ------------------------------------------------------------------ zones

def zone_ids(cfg, placements):
    """{nom de salle: [identifiants de Zone]}, dans l'ordre des placements.

    Un placement peut porter son identifiant (6e élément, ex. 'anon-bedroom'). Sinon, une salle
    placée une fois a pour zone son nom en kebab-case ('kitchen') ; placée plusieurs fois, ses
    instances sont numérotées ('parents-room-1'…), par niveau si elle est sur plusieurs niveaux
    ('elevator-upper-1').
    """
    levels, explicit = {}, {}
    for level in cfg.levels:
        for room, *rest in placements[level]:
            levels.setdefault(room, []).append(level)
            explicit.setdefault(room, []).append(rest[4] if len(rest) > 4 else None)
    zones = {}
    for room, where in levels.items():
        if len(where) == 1:
            zones[room] = [kebab(room)]
        elif len(set(where)) == 1:
            zones[room] = [f"{kebab(room)}-{i}" for i in range(1, len(where) + 1)]
        else:
            counts, ids = {}, []
            for level in where:
                counts[level] = counts.get(level, 0) + 1
                ids.append(f"{kebab(room)}-{level.lower()}-{counts[level]}")
            zones[room] = ids
        zones[room] = [e or z for e, z in zip(explicit[room], zones[room])]
    every = [z for ids in zones.values() for z in ids]
    duplicates = sorted({z for z in every if every.count(z) > 1})
    if duplicates:
        raise ValueError(f"identifiants de zone en double : {duplicates}")
    return zones


def _remove_mesh(mesh):
    import bpy
    bpy.data.meshes.remove(mesh)
