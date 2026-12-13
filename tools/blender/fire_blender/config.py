"""Configuration Blender d'un jeu : `<jeu>/scripts/blender/pipeline.json`.

Tous les chemins y sont relatifs au fichier pipeline.json, sauf `library`, `project` et `textures`
(relatifs au dossier de modélisation). Renommer le jeu ou ses fichiers ne demande que de modifier
ce fichier. Exemple :

    {
        "game": "starship",
        "assets": "../../../../assets",
        "modeling": "modeling",
        "wip": "modeling-wip",
        "library": "library/assets-kit.blend",
        "textures": "library/textures",
        "project": "projects/starship/starship.blend",
        "game_textures": {"atlas.png": "../../src/assets/textures/spaceship-atlas.png"}
    }
"""

import json
import os


class Pipeline:
    def __init__(self, path):
        self.file = os.path.abspath(path)
        self.dir = os.path.dirname(self.file)
        with open(self.file, encoding="utf-8") as f:
            self.data = json.load(f)
        self.game = self.data["game"]
        self.game_dir = os.path.normpath(os.path.join(self.dir, "..", ".."))
        self.assets = self._here(self.data["assets"])

    def modeling(self, wip=False):
        """Dossier de modélisation (librairie et projets), ou son miroir de travail."""
        return os.path.join(self.assets, self.data["wip" if wip else "modeling"])

    def library(self, wip=False):
        return os.path.join(self.modeling(wip), self.data["library"])

    def project(self, wip=False):
        return os.path.join(self.modeling(wip), self.data["project"])

    def textures(self, wip=False):
        """Textures de la librairie (palette, écrans, atlas)."""
        return os.path.join(self.modeling(wip), self.data["textures"])

    def game_textures(self):
        """{nom dans la librairie: chemin absolu dans le jeu}."""
        return {k: self._here(v) for k, v in self.data.get("game_textures", {}).items()}

    def in_game(self, *parts):
        return os.path.join(self.game_dir, *parts)

    def _here(self, rel):
        return os.path.normpath(os.path.join(self.dir, rel))


def load(path):
    return Pipeline(path)
