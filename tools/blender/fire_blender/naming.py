"""Conventions de nommage entre Blender et le code généré."""

import re


def base(obj):
    """Nom d'un objet sans son suffixe de duplication Blender ('Room_Wall.012' -> 'Room_Wall')."""
    return obj.name.split(".")[0]


def kebab(name):
    """'Captain_Room' -> 'captain-room', 'ShipInterior' -> 'ship-interior' (noms de fichiers)."""
    return re.sub(r"(?<=[a-z0-9])(?=[A-Z])", "-", name).replace("_", "-").lower()


def pascal(name):
    """'Captain_Room' -> 'CaptainRoom' (composants et nœuds glTF)."""
    return "".join(part[:1].upper() + part[1:] for part in name.split("_"))


def camel(name):
    """'Corridors' -> 'corridors', 'Captain_Room' -> 'captainRoom' (variables)."""
    p = pascal(name)
    return p[:1].lower() + p[1:]
