"""Atlas de textures d'une librairie low poly : palette de couleurs + écrans.

- palette (N×N cases) -> moitié gauche de l'atlas, agrandie au plus proche ;
- écrans (carré) -> moitié droite ;
- carte d'émission alignée : les rangées lumineuses de la palette et les écrans, le reste en noir.
UV : une case (col, row) de la palette est au centre (0.5 * (col + 0.5) / N, (row + 0.5) / N),
rangées comptées depuis le bas ; un point (u, v) des écrans est en (0.5 + 0.5 * u, v).
"""

import os

import bpy
import numpy as np


def build(palette, screens, atlas, emissive, cells=6, emissive_rows=(0,), height=1024):
    """Construit `atlas` et `emissive` (PNG 2*height × height). Retourne leurs chemins."""
    pal, scr = _load(palette), _load(screens)
    idx = np.arange(height)
    cell = np.minimum(idx * cells // height, cells - 1)
    left = pal[cell][:, cell]
    color = np.concatenate([left, scr], axis=1)
    color[..., 3] = 1.0
    glow = np.zeros_like(left)
    glow[..., 3] = 1.0
    for row in emissive_rows:
        glow[cell == row] = left[cell == row]
    emis = np.concatenate([glow, scr], axis=1)
    emis[..., 3] = 1.0
    _save(atlas, color)
    _save(emissive, emis)
    return atlas, emissive


def _load(path):
    img = bpy.data.images.load(path, check_existing=True)
    img.reload()
    a = np.empty(img.size[0] * img.size[1] * 4, dtype=np.float32)
    img.pixels.foreach_get(a)
    return a.reshape(img.size[1], img.size[0], 4)


def _save(path, arr):
    h, w = arr.shape[:2]
    name = os.path.basename(path)
    img = next((i for i in bpy.data.images if i.library is None and bpy.path.abspath(i.filepath) == path), None)
    img = img or bpy.data.images.get(name) or bpy.data.images.new(name, w, h, alpha=True)
    if tuple(img.size) != (w, h):
        img.scale(w, h)
    img.filepath_raw = path
    img.file_format = 'PNG'
    img.pixels.foreach_set(arr.ravel())
    img.save()
    img.reload()
