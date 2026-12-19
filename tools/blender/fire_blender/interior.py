"""Export d'un intérieur vers un jeu React Three Fiber.

Un intérieur est un ensemble de salles réparties sur plusieurs niveaux, reliées par des
connecteurs (un .glb par niveau, ex. les couloirs d'un pont), avec un navmesh par niveau.
Chaque type de salle devient un .glb fusionné. `generate` écrit en plus un code R3F de référence
(un composant par salle, un composant racine qui les place) dans `code_dir`, un dossier hors du jeu :
le code du jeu est écrit à la main et n'est jamais écrasé ; la référence sert à voir ce qui a changé
dans Blender et à le reporter à la main. Format : `templates/interior/` (voir README.md).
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
    code_dir: str                   # dossier du code de référence (chemin absolu), hors des sources du jeu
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
    sign_component: str = "RoomSign"  # composant d'écriteau du jeu, rendu par les salles qui en portent
    sign_module: str = "room-signs"   # son fichier, à la racine de code_dir (écrit par le jeu, pas par generate)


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
    """Écrit le code de référence de l'intérieur dans `code_dir` (jamais dans les sources du jeu) et
    supprime les composants de salles obsolètes de cette référence.

    Seuls les fichiers dont le contenu généré a changé sont réécrits : `.generated.json` garde
    l'empreinte de la dernière génération de chaque fichier ; `written` liste donc ce qui a changé
    depuis la dernière génération, à reporter à la main dans le code du jeu.

    rooms : {nom de salle: (nœuds, colliders[, sensor[, signs]])} ;
    connectors : {niveau: (nœuds, colliders)} ;
    placements : {niveau: [(nom de salle, x, y, z, rotation z en degrés[, id de zone])]} en coordonnées Blender ;
    colliders : [(nom, boîte Blender [x0, x1, y0, y1, z0, z1])] ;
    sensor : boîte Blender du ZoneSensor de la salle (détection des entrées et sorties), ou None ;
    signs : écriteaux portés par la salle, [(centre de la zone de texte (x, y, z), rotation z en degrés,
    (largeur, hauteur, épaisseur), deux faces ?)] dans le repère local Blender de la salle, face avant vers -Y.
    Retourne {'written': [...], 'unchanged': n, 'removed': [...]} (chemins relatifs à code_dir).
    """
    base = kebab(cfg.name)
    zones = zone_ids(cfg, placements)
    files = {f"rooms/{kebab(n)}.tsx": room_tsx(cfg, n, *rooms[n], zones=zones[n]) for n in sorted(rooms)}
    files["rooms/index.ts"] = render("rooms-index.ts.tmpl", exports=[f"export * from './{kebab(n)}'" for n in sorted(rooms)])
    files[f"{kebab(cfg.connectors)}.tsx"] = connectors_tsx(cfg, connectors)
    files[f"{base}.material.tsx"] = render("material.tsx.tmpl", **_common(cfg), atlas=cfg.atlas, emissive=cfg.emissive,
                                           glassColor=cfg.glass_color, glassOpacity=three.num(cfg.glass_opacity))
    files[f"{base}.tsx"] = interior_tsx(cfg, placements, zones)
    files[f"{base}.placements.ts"] = placements_ts(cfg, placements, zones)
    signs = any(len(info) > 3 and info[3] for info in rooms.values())
    files[f"{base}.types.ts"] = types_ts(cfg, zones, rooms)
    files["index.ts"] = render("index.ts.tmpl", **_common(cfg), signs=signs)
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


def room_tsx(cfg, name, nodes, colliders, sensor=None, signs=(), zones=()):
    component = pascal(name)
    ceiling = component + "Ceiling" in nodes
    shared = len(zones) > 1  # plusieurs instances : la zone est une prop
    zone_type = component + "Zone"  # type de la prop zone, seulement si shared
    keys = (["zone"] if shared else []) + (["ceiling = false"] if ceiling else [])
    props = f"RoomProps & {{ zone: {zone_type} }}" if shared else "RoomProps"
    params = f"{{ {', '.join(keys)}, ...props }}: {props}" if keys else f"props: {props}"
    sensor_line = ""
    if sensor is not None:
        half, center = three.box(sensor)
        sensor_line = fragment("zone-sensor.tsx.tmpl", args=", ".join(half), position=", ".join(center))
    sign_zone = "{zone}" if shared else f'"{zones[0] if zones else kebab(name)}"'
    sign_lines = [fragment("sign-slot.tsx.tmpl", component=cfg.sign_component, zone=sign_zone,
                           position=", ".join(three.position(*center)), rotation=three.rotation_y(rz) or "0",
                           size=f"{three.num(w)}, {three.num(h)}", depth=three.num(d),
                           twoSided="true" if two_sided else "false")
                  for center, rz, (w, h, d), two_sided in signs]
    return render("room.tsx.tmpl", **_common(cfg), component=component, file=kebab(name),
                  nodeTypes=[f"{n}: Mesh" for n in nodes], glass=component + "Glass" in nodes,
                  ceiling=ceiling, colliders=collider_lines(colliders), params=params, shared=shared,
                  zoneId=zones[0] if zones else kebab(name), typeImports=", ".join(sorted(["RoomProps"] + ([zone_type] if shared else []))),
                  engineImports="Zone, ZoneSensor" if sensor_line else "Zone", sensor=sensor_line, signs=sign_lines)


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


def interior_tsx(cfg, placements, zones):
    common = _common(cfg)
    navmeshes = _navmesh_levels(cfg)
    variable = lambda level: "navmesh" + pascal(level)
    path = lambda level: f"{cfg.navmesh_alias}/{kebab(cfg.name)}-{level}.glb?url"
    level_component = lambda level: level + pascal(cfg.level_type)
    rooms = sorted({pascal(room) for level in cfg.levels for room, *_ in placements[level]})
    blocks, used = [], {}
    for level in cfg.levels:
        lines = []
        for room, x, y, z, rz, *_ in placements[level]:
            rotation = three.rotation_y(rz)
            index = used[room] = used.get(room, -1) + 1
            zone = f' zone="{zones[room][index]}"' if len(zones[room]) > 1 else ""
            lines.append(fragment("placement.tsx.tmpl", component=pascal(room), position=", ".join(three.position(x, y, z)),
                                  rotation=rotation or "", zone=zone))
        blocks.append(fragment("interior-level.tsx.tmpl", **common, component=level_component(level), level=level,
                               name=f"{level.lower()}-{kebab(cfg.level_type)}", rooms=lines))
    return render("interior.tsx.tmpl", **common,
                  navmeshImports=[fragment("import.ts.tmpl", name=variable(l), path=path(l)) for l in sorted(navmeshes, key=path)],
                  rooms=[f"{r}," for r in rooms],
                  navmeshEntries=[f"{l}: {variable(l)}," for l in navmeshes],
                  defaultNavmesh=cfg.default_navmesh or navmeshes[0],
                  levelElements=[fragment("level-element.tsx.tmpl", component=level_component(l), levelId=l.lower(),
                                          levelProp=camel(cfg.level_type)) for l in cfg.levels],
                  levelType=pascal(cfg.level_type), levelProp=camel(cfg.level_type),
                  levels="\n\n".join(blocks),
                  navmeshPreload=", ".join(variable(l) for l in navmeshes))


def placements_ts(cfg, placements, zones):
    used, lines = {}, []
    for level in cfg.levels:
        for room, x, y, z, rz, *_ in placements[level]:
            index = used[room] = used.get(room, -1) + 1
            lines.append(fragment("zone-placement.ts.tmpl", zone=zones[room][index], levelProp=camel(cfg.level_type),
                                  level=level.lower(), position=", ".join(three.position(x, y, z)),
                                  rotation=three.rotation_y(rz) or "0"))
    return render("placements.ts.tmpl", **_common(cfg), levelType=pascal(cfg.level_type),
                  levelProp=camel(cfg.level_type), interiorVariable=camel(cfg.name), placements=lines)


def types_ts(cfg, zones, rooms):
    level_type = pascal(cfg.level_type)
    ordered = sorted(zones.items(), key=lambda i: kebab(i[0]))
    shared = {pascal(r) + "Zone": ids for r, ids in ordered if len(ids) > 1}
    member = lambda r, ids: pascal(r) + "Zone" if len(ids) > 1 else f"'{ids[0]}'"
    members = [member(r, ids) for r, ids in ordered]
    sign_members = [member(r, ids) for r, ids in ordered if len(rooms.get(r, ())) > 3 and rooms[r][3]]
    return render("types.ts.tmpl", **_common(cfg), levelType=level_type,
                  levelUnion=" | ".join(f"'{l.lower()}'" for l in cfg.levels),
                  navmeshUnion=" | ".join([level_type] + [f"'{e}'" for e in cfg.extra_navmeshes]),
                  zoneTypes=[f"export type {t} = " + " | ".join(f"'{i}'" for i in ids) for t, ids in shared.items()],
                  zoneUnion=" | ".join(members) or "never", signs=bool(sign_members),
                  signZoneUnion=" | ".join(sign_members))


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
        "signComponent": cfg.sign_component,
        "signModule": cfg.sign_module,
    }


def _navmesh_levels(cfg):
    return [l.lower() for l in cfg.levels] + list(cfg.extra_navmeshes)


def _remove_mesh(mesh):
    import bpy
    bpy.data.meshes.remove(mesh)
