"""Conversion Blender (Z vers le haut) -> three.js (Y vers le haut), écrite en littéraux TS."""

import math


def num(v):
    """Nombre arrondi à 3 décimales, sans zéros inutiles."""
    s = f"{v:.3f}".rstrip("0").rstrip(".")
    return "0" if s in ("-0", "") else s


def position(x, y, z):
    """(x, y, z) Blender -> [x, z, -y] three."""
    return [num(x), num(z), num(-y)]


def box(b):
    """Boîte Blender [x0, x1, y0, y1, z0, z1] -> (demi-tailles three, centre three)."""
    x0, x1, y0, y1, z0, z1 = b
    half = [num((x1 - x0) / 2), num((z1 - z0) / 2), num((y1 - y0) / 2)]
    return half, position((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)


def rotation_y(degrees):
    """Rotation Z Blender (degrés) -> rotation Y three, ou None si nulle."""
    d = round(degrees) % 360
    known = {0: None, 90: "Math.PI / 2", 180: "Math.PI", 270: "-Math.PI / 2"}
    return known[d] if d in known else num(math.radians(degrees))
