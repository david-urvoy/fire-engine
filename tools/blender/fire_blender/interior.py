"""Export d'un intérieur vers un jeu React Three Fiber.

Un intérieur est un ensemble de salles réparties sur plusieurs niveaux, reliées par des
connecteurs (un .glb par niveau, ex. les couloirs d'un pont), avec un navmesh par niveau.
Chaque type de salle devient un .glb fusionné et un composant ; un composant racine place les
salles. Le format du code est défini par les modèles de `templates/interior/` (voir README.md).
"""

import hashlib
import json
import os
import re
from dataclasses import dataclass

from . import gltf, three
from .naming import camel, kebab, pascal

TEMPLATES = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "templates", "interior")


@dataclass
class InteriorConfig:
    name: str                       # composant racine, ex. 'ShipInterior' (fichiers 'ship-interior.*')
    code_dir: str                   # dossier du code généré (chemin absolu)
    models_dir: str                 # dossier des .glb des salles et des connecteurs (chemin absolu)
    navmesh_dir: str                # dossier des .glb de navmesh (chemin absolu)
    models_alias: str               # chemin d'import TS des .glb, ex. '@/assets/models/environment/ship-interior'
    navmesh_alias: str              # chemin d'import TS des navmeshes, ex. '@/assets/models/navmeshes'
    atlas: str                      # import TS de la texture de couleur
    emissive: str                   # import TS de la carte d'émission
    levels: tuple = ("Upper", "Middle", "Lower")
    level_type: str = "Level"       # type TS des niveaux, et suffixe de leurs composants (UpperLevel)
    connectors: str = "Corridors"   # objet exporté contenant un composant par niveau
    extra_navmeshes: tuple = ()     # navmeshes en plus des niveaux, ex. ('garden',)
    default_navmesh: str = ""       # navmesh chargé par défaut (premier niveau si vide)
    glass_material: str = ""        # matériau Blender dont les faces vont dans le nœud <Nom>Glass
    glass_color: str = "#77938e"
    glass_opacity: float = 0.25
    skip_visual: tuple = ()         # préfixes d'objets exclus du visuel (ex. battants de porte)


# ------------------------------------------------------------------ export .glb

def export_room(cfg, name, items, ceiling_items=()):
    """Salle -> <kebab>.glb avec les nœuds <Pascal>, <Pascal>Glass et <Pascal>Ceiling."""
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
    size, changed = gltf.export_glb(nodes, os.path.join(cfg.models_dir, kebab(name) + ".glb"))
    return [n for n, _ in nodes], size, changed


def export_connectors(cfg, level, items):
    """Connecteurs d'un niveau -> <connecteurs>-<niveau>.glb avec <Connecteurs><Niveau>(Glass)."""
    node = pascal(cfg.connectors) + level
    parts = gltf.merged_meshes(items, cfg.glass_material, cfg.skip_visual)
    nodes = [(node, parts["opaque"])]
    if "glass" in parts:
        nodes.append((node + "Glass", parts["glass"]))
    size, changed = gltf.export_glb(nodes, os.path.join(cfg.models_dir, f"{kebab(cfg.connectors)}-{level.lower()}.glb"))
    return [n for n, _ in nodes], size, changed


def export_navmesh(cfg, level, mesh):
    """Navmesh -> <intérieur>-<niveau>.glb avec un nœud NavMesh (le maillage source n'est pas modifié).
    Retourne (taille, modifié ?)."""
    return gltf.export_glb([("NavMesh", mesh.copy())], os.path.join(cfg.navmesh_dir, f"{kebab(cfg.name)}-{level}.glb"))


# ------------------------------------------------------------------ génération du code

MANIFEST = ".generated.json"


def generate(cfg, rooms, connectors, placements):
    """Écrit le code de l'intérieur et supprime les composants de salles obsolètes.

    Seuls les fichiers dont le contenu généré a changé sont réécrits : `.generated.json` garde
    l'empreinte de la dernière génération de chaque fichier, ce qui permet au jeu de reformater
    le code (oxfmt) sans qu'il soit considéré comme modifié.

    rooms : {nom de salle: (nœuds, colliders)} ; connectors : {niveau: (nœuds, colliders)} ;
    placements : {niveau: [(nom de salle, x, y, z, rotation z en degrés)]} en coordonnées Blender ;
    colliders : [(nom, boîte Blender [x0, x1, y0, y1, z0, z1])].
    Retourne {'written': [...], 'unchanged': n, 'removed': [...]} (chemins relatifs à code_dir).
    """
    base = kebab(cfg.name)
    files = {f"rooms/{kebab(n)}.tsx": room_tsx(cfg, n, *rooms[n]) for n in sorted(rooms)}
    files["rooms/index.ts"] = render("rooms-index.ts.tmpl", exports=[f"export * from './{kebab(n)}'" for n in sorted(rooms)])
    files[f"{kebab(cfg.connectors)}.tsx"] = connectors_tsx(cfg, connectors)
    files[f"{base}.material.tsx"] = render("material.tsx.tmpl", **_common(cfg), atlas=cfg.atlas, emissive=cfg.emissive,
                                           glassColor=cfg.glass_color, glassOpacity=three.num(cfg.glass_opacity))
    files[f"{base}.types.ts"] = types_ts(cfg)
    files[f"{base}.tsx"] = interior_tsx(cfg, placements)
    files["index.ts"] = render("index.ts.tmpl", **_common(cfg))
    manifest_path = os.path.join(cfg.code_dir, MANIFEST)
    try:
        with open(manifest_path, encoding="utf-8") as f:
            previous = json.load(f)
    except (OSError, ValueError):
        previous = {}
    hashes, written = {}, []
    for rel, text in sorted(files.items()):
        hashes[rel] = hashlib.sha256(text.encode("utf-8")).hexdigest()[:16]
        path = os.path.join(cfg.code_dir, rel)
        if previous.get(rel) != hashes[rel] or not os.path.exists(path):
            write(path, text)
            written.append(rel)
    removed = []
    rooms_dir = os.path.join(cfg.code_dir, "rooms")
    for f in sorted(os.listdir(rooms_dir)):
        if f.endswith(".tsx") and f"rooms/{f}" not in files:
            os.remove(os.path.join(rooms_dir, f))
            removed.append(f"rooms/{f}")
    write(manifest_path, json.dumps(hashes, indent="\t", sort_keys=True) + "\n")
    return {"written": written, "unchanged": len(files) - len(written), "removed": removed}


def room_tsx(cfg, name, nodes, colliders):
    component = pascal(name)
    return render("room.tsx.tmpl", **_common(cfg), component=component, file=kebab(name),
                  nodeTypes=[f"{n}: Mesh" for n in nodes], glass=component + "Glass" in nodes,
                  ceiling=component + "Ceiling" in nodes, colliders=collider_lines(colliders))


def connectors_tsx(cfg, info):
    common = _common(cfg)
    variable = lambda level: camel(cfg.connectors) + level
    path = lambda level: f"{cfg.models_alias}/{kebab(cfg.connectors)}-{level.lower()}.glb?url"
    blocks = []
    for level in cfg.levels:
        nodes, colliders = info[level]
        node = pascal(cfg.connectors) + level
        blocks.append(fragment("connector-level.tsx.tmpl", **common, level=level, variable=variable(level), node=node,
                               nodeTypes=[f"{n}: Mesh" for n in nodes], glass=node + "Glass" in nodes,
                               colliders=collider_lines(colliders)))
    imports = [fragment("import.ts.tmpl", name=variable(l), path=path(l)) for l in sorted(cfg.levels, key=path)]
    return render("connectors.tsx.tmpl", **common, imports=imports, levels="\n\n".join(blocks),
                  members=[f"{l}," for l in cfg.levels], preload=", ".join(variable(l) for l in cfg.levels))


def interior_tsx(cfg, placements):
    common = _common(cfg)
    navmeshes = _navmesh_levels(cfg)
    variable = lambda level: "navmesh" + pascal(level)
    path = lambda level: f"{cfg.navmesh_alias}/{kebab(cfg.name)}-{level}.glb?url"
    level_component = lambda level: level + pascal(cfg.level_type)
    rooms = sorted({pascal(room) for level in cfg.levels for room, *_ in placements[level]})
    blocks = []
    for level in cfg.levels:
        lines = []
        for room, x, y, z, rz in placements[level]:
            rotation = three.rotation_y(rz)
            lines.append(fragment("placement.tsx.tmpl", component=pascal(room), position=", ".join(three.position(x, y, z)),
                                  rotation=rotation or ""))
        blocks.append(fragment("interior-level.tsx.tmpl", **common, component=level_component(level), level=level,
                               name=f"{level.lower()}-{kebab(cfg.level_type)}", rooms=lines))
    return render("interior.tsx.tmpl", **common,
                  navmeshImports=[fragment("import.ts.tmpl", name=variable(l), path=path(l)) for l in sorted(navmeshes, key=path)],
                  rooms=[f"{r}," for r in rooms],
                  navmeshEntries=[f"{l}: {variable(l)}," for l in navmeshes],
                  defaultNavmesh=cfg.default_navmesh or navmeshes[0],
                  levelElements=[fragment("level-element.tsx.tmpl", component=level_component(l)) for l in cfg.levels],
                  levels="\n\n".join(blocks),
                  navmeshPreload=", ".join(variable(l) for l in navmeshes))


def types_ts(cfg):
    level_type = pascal(cfg.level_type)
    return render("types.ts.tmpl", levelType=level_type,
                  levelUnion=" | ".join(f"'{l.lower()}'" for l in cfg.levels),
                  navmeshUnion=" | ".join([level_type] + [f"'{e}'" for e in cfg.extra_navmeshes]))


def collider_lines(named):
    """[(nom, boîte Blender)] -> lignes <CuboidCollider>, numérotées par nom (wall_1, wall_2…)."""
    counts, lines = {}, []
    for name, b in named:
        counts[name] = counts.get(name, 0) + 1
        half, center = three.box(b)
        lines.append(fragment("collider.tsx.tmpl", name=f"{name}_{counts[name]}", args=", ".join(half),
                              position=", ".join(center)))
    return lines


# ------------------------------------------------------------------ modèles

_CONDITION = re.compile(r"^\{\{([#^])(\w+)\}\}")
_VARIABLE = re.compile(r"\{\{(\w+)\}\}")
_LIST = re.compile(r"^(\s*)\{\{(\w+)\}\}\s*$")


def render(template, **values):
    """Remplit un modèle de templates/interior.

    - `{{clé}}` : remplacé par la valeur.
    - Ligne ne contenant que `{{clé}}` avec une liste : une ligne par élément, avec l'indentation
      de la ligne (un élément sur plusieurs lignes est indenté en entier).
    - Ligne préfixée par `{{#clé}}` : conservée seulement si la valeur est vraie ; `{{^clé}}` : si fausse.
    """
    with open(os.path.join(TEMPLATES, template), encoding="utf-8") as f:
        lines = f.read().split("\n")

    def value(key):
        if key not in values:
            raise KeyError(f"{template} : aucune valeur pour {{{{{key}}}}}")
        return values[key]

    out = []
    for line in lines:
        keep = True
        while (m := _CONDITION.match(line)):
            kind, key = m.groups()
            if bool(value(key)) != (kind == "#"):
                keep = False
                break
            line = line[m.end():]
        if not keep:
            continue
        m = _LIST.match(line)
        if m and isinstance(value(m.group(2)), (list, tuple)):
            for item in value(m.group(2)):
                out += [m.group(1) + l if l else l for l in str(item).split("\n")]
            continue
        out.append(_VARIABLE.sub(lambda v: str(value(v.group(1))), line))
    return "\n".join(out)


def fragment(template, **values):
    """Modèle partiel (sans le retour à la ligne final), à insérer dans un autre."""
    return render(template, **values).rstrip("\n")


def write(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)


def _common(cfg):
    return {
        "interior": pascal(cfg.name),
        "interiorFile": kebab(cfg.name),
        "modelsAlias": cfg.models_alias,
        "connectors": pascal(cfg.connectors),
        "connectorsFile": kebab(cfg.connectors),
    }


def _navmesh_levels(cfg):
    return [l.lower() for l in cfg.levels] + list(cfg.extra_navmeshes)


def _remove_mesh(mesh):
    import bpy
    bpy.data.meshes.remove(mesh)
