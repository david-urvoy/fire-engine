"""fire_blender : outils Blender du moteur fire-engine.

- `gltf` : fusion d'objets en un maillage par matériau et export .glb sans matériau.
- `boxes` : boîtes englobantes alignées (colliders) et fusion des boîtes contiguës.
- `three` : conversion des coordonnées Blender (Z vers le haut) vers three.js (Y vers le haut).
- `navmesh` : navmesh triangulé le long de ses contours exacts (compatible Yuka).
- `interior` : export d'un intérieur (salles, connecteurs, navmeshes) en .glb.
- `markers` : repères des .glb (colliders, sensors, écriteaux, points d'intérêt, cachettes), nœuds sans géométrie.
- `preview` : rendu d'aperçu d'une scène sans interface.
- `atlas` : atlas de textures (palette + écrans) et sa carte d'émission.
- `config` : lecture du pipeline.json d'un jeu (chemins de la librairie, du projet, du jeu).

Le module ne connaît aucun jeu : chaque jeu fournit sa configuration et ses règles (voir README.md).
Il s'exécute dans Blender (bpy, bmesh, mathutils).
"""

from . import atlas, boxes, config, gltf, interior, markers, naming, navmesh, preview, three

__all__ = ["atlas", "boxes", "config", "gltf", "interior", "markers", "naming", "navmesh", "preview", "three"]
