"""Rendu d'aperçu d'une scène, sans interface (Cycles sur CPU).

La caméra cadre automatiquement les objets visibles, en vue plongeante. Caméra et lumières sont
supprimées après le rendu, et les objets masqués sont rétablis : le .blend retrouve son état.
"""

import math

import bpy
from mathutils import Vector

from .boxes import world_matrix
from .gltf import quiet


def render(scene_name, out, hide=(), direction=(1.0, 1.0, -0.9), size=(960, 640), samples=32, lens=24):
    """Rend la scène `scene_name` dans le fichier PNG `out`.

    hide : noms de collections masquées pour la vue (plafonds, murs de coupe).
    direction : direction du regard de la caméra (par défaut depuis le sud-ouest et au-dessus, vers le bas).
    """
    scene = bpy.data.scenes[scene_name]
    hidden = []
    for name in hide:
        for o in _objects(bpy.data.collections.get(name)):
            if not o.hide_render:
                o.hide_render = True
                hidden.append(o)
    pts = []
    for o in scene.objects:
        if o.type == 'MESH' and not o.hide_render:
            M = world_matrix(o)
            pts += [M @ Vector(c) for c in o.bound_box]
        elif o.type == 'EMPTY' and o.instance_collection and not o.hide_render:
            M = world_matrix(o)
            for io in _objects(o.instance_collection):
                if io.type == 'MESH' and not io.hide_render:
                    pts += [M @ world_matrix(io) @ Vector(c) for c in io.bound_box]
    lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    center, radius = (lo + hi) / 2, (hi - lo).length / 2

    cam = bpy.data.objects.new("_preview_camera", bpy.data.cameras.new("_preview_camera"))
    cam.data.lens = lens
    fov = 2 * math.atan(18 / lens)  # demi-largeur du capteur 36 mm
    d = Vector(direction).normalized()
    cam.location = center - d * (radius / math.sin(fov / 2)) * 0.9
    cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    sun = bpy.data.objects.new("_preview_sun", bpy.data.lights.new("_preview_sun", 'SUN'))
    sun.data.energy = 3
    sun.rotation_euler = (math.radians(50), 0, math.radians(30))
    fill = bpy.data.objects.new("_preview_fill", bpy.data.lights.new("_preview_fill", 'AREA'))
    fill.data.energy = 60 * radius * radius
    fill.data.size = radius
    fill.location = center + Vector((0, 0, hi.z - center.z - 0.2))
    added = (cam, sun, fill)
    for o in added:
        scene.collection.objects.link(o)

    r = scene.render
    saved = (scene.camera, r.engine, r.resolution_x, r.resolution_y, r.resolution_percentage, r.filepath)
    scene.camera = cam
    r.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = samples
    scene.cycles.use_denoising = True
    r.resolution_x, r.resolution_y, r.resolution_percentage = size[0], size[1], 100
    r.filepath = out
    try:
        with quiet():
            bpy.ops.render.render(write_still=True, scene=scene.name)
    finally:
        scene.camera, r.engine, r.resolution_x, r.resolution_y, r.resolution_percentage, r.filepath = saved
        for o in added:
            data = o.data
            bpy.data.objects.remove(o)
            if isinstance(data, bpy.types.Camera):
                bpy.data.cameras.remove(data)
            else:
                bpy.data.lights.remove(data)
        for o in hidden:
            o.hide_render = False
    return out


def _objects(coll):
    """Objets d'une collection et de ses enfants (all_objects n'est pas fiable sans interface)."""
    if coll is None:
        return []
    out = list(coll.objects)
    for child in coll.children:
        out += _objects(child)
    return out
