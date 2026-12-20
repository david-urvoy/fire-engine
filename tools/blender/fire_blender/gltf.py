"""Fusion d'objets Blender et export .glb (un nœud par maillage, sans matériau)."""

import contextlib
import filecmp
import io
import os

import bmesh
import bpy

from .naming import base


def merged_meshes(items, glass_material=None, skip=()):
    """Fusionne des objets en maillages temporaires, séparés selon le matériau.

    items : [(objet, matrice monde)] (voir boxes.world_matrix) ; les objets dont le nom commence par un préfixe de `skip`
    sont ignorés. Les faces portant `glass_material` vont dans 'glass', les autres dans 'opaque'.
    Retourne {'opaque': Mesh, 'glass': Mesh} (clés absentes si vides). Ces maillages doivent être
    supprimés après usage (export_glb s'en charge).
    """
    parts = {"opaque": bmesh.new(), "glass": bmesh.new()}
    for obj, M in items:
        if obj.type != 'MESH' or base(obj).startswith(tuple(skip)):
            continue
        me = bpy.data.meshes.new_from_object(obj)
        me.transform(M)
        if M.determinant() < 0:
            me.flip_normals()
        if me.uv_layers:
            me.uv_layers[0].name = "UVMap"
        glass = {i for i, m in enumerate(me.materials) if m and glass_material and m.name == glass_material}
        selected = [p.material_index in glass for p in me.polygons]
        for part, keep in (("opaque", False), ("glass", True)):
            if keep and not any(selected):
                continue
            if not keep and all(selected):
                continue
            bm = bmesh.new()
            bm.from_mesh(me)
            bmesh.ops.delete(bm, geom=[f for f, s in zip(bm.faces, selected) if s != keep], context='FACES')
            tmp = bpy.data.meshes.new("_tmp")
            bm.to_mesh(tmp)
            bm.free()
            parts[part].from_mesh(tmp)
            bpy.data.meshes.remove(tmp)
        bpy.data.meshes.remove(me)
    out = {}
    for part, bm in parts.items():
        if len(bm.faces):
            m = bpy.data.meshes.new("_merged_" + part)
            bm.to_mesh(m)
            out[part] = m
        bm.free()
    return out


def export_glb(nodes, path, markers=()):
    """nodes : [(nom du nœud, Mesh)] -> fichier .glb. Les maillages sont supprimés ensuite.

    markers : repères [(nom, matrice, extras)] exportés comme nœuds sans géométrie (empties), avec
    leurs extras (voir markers.py) ; invisibles dans three.js.

    L'export passe par une scène temporaire, supprimée à la fin : le .blend retrouve son état.
    Les messages de l'exporteur glTF sont masqués. Le fichier n'est remplacé que si son contenu
    change. Retourne (taille en octets, modifié ?).
    """
    win = bpy.context.window
    previous = win.scene
    scene = bpy.data.scenes.new("_gltf_tmp")
    objs, renamed = [], []
    for name, data, M, extras in [(n, me, None, {}) for n, me in nodes] + [(n, None, M, x) for n, M, x in markers]:
        clash = bpy.data.objects.get(name)
        if clash:
            clash.name = name + "__tmp_export"
            renamed.append((clash, name))
        obj = bpy.data.objects.new(name, data)
        if M is not None:
            obj.matrix_world = M
            obj.empty_display_type = 'CUBE'
        for key, value in extras.items():
            obj[key] = value
        scene.collection.objects.link(obj)
        objs.append(obj)
    win.scene = scene
    try:
        os.makedirs(os.path.dirname(path), exist_ok=True)
        tmp = path + ".tmp.glb"
        with quiet():
            bpy.ops.export_scene.gltf(filepath=tmp, export_format='GLB', use_active_scene=True,
                                      export_materials='NONE', export_cameras=False, export_lights=False,
                                      export_extras=True, export_yup=True)
        changed = not (os.path.exists(path) and filecmp.cmp(tmp, path, shallow=False))
        if changed:
            os.replace(tmp, path)
        else:
            os.remove(tmp)
    finally:
        win.scene = previous
        for obj in objs:
            me = obj.data
            bpy.data.objects.remove(obj)
            if me is not None:
                bpy.data.meshes.remove(me)
        bpy.data.scenes.remove(scene)
        for obj, name in renamed:
            obj.name = name
    return os.path.getsize(path), changed


@contextlib.contextmanager
def quiet():
    """Masque la sortie (stdout/stderr Python) des opérateurs bavards, comme l'exporteur glTF."""
    with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
        yield
