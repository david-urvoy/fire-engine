# Outils Blender de fire-engine

Ce dossier contient le pipeline qui va des modèles Blender à un jeu React Three Fiber :

- une librairie d'assets partagée entre les jeux ;
- un projet Blender par jeu ;
- des `.glb` fusionnés (un draw call par matériau) ;
- des colliders Rapier ;
- des navmeshes compatibles Yuka ;
- le code d'import TSX généré.

Ce dossier est de l'outillage. Il s'exécute dans Blender, avec ou sans interface (`bpy`). Il n'est ni importé par le runtime ni publié avec le paquet.

Le moteur ne connaît aucun jeu. Chaque jeu fournit un dossier `scripts/blender/` qui contient :

- `pipeline.json`, avec les chemins de la librairie, du projet et du jeu ;
- les scripts de son contenu (export, navmesh…) avec les règles propres à son kit de modélisation.

## Organisation des fichiers Blender

```
assets/
  modeling/                          fichiers de référence
    library/                         ← seule racine de la librairie d'assets de Blender
      blender_assets.cats.txt        catalogues (l'arborescence de l'Asset Browser)
      assets-kit.blend               assets partagés entre les jeux (scène Assets)
      textures/                      palette.png, screens.png -> atlas.png, atlas-emissive.png
    projects/<jeu>/<jeu>.blend       projet d'un jeu : salles, plans, brouillons
  modeling-wip/                      copies de travail (même structure que modeling/)
```

- **Librairie** :
  - les assets ne sont rangés que dans `assets-kit.blend`, organisés par catalogues ;
  - ses matériaux utilisent l'atlas de `textures/` ;
  - on peut la découper plus tard en plusieurs fichiers dans `library/` sans rien changer pour les projets.
- **Projet** :
  - il **lie** les maillages et matériaux des assets depuis la librairie, par un chemin relatif ;
  - les objets placés dans les salles sont locaux, mais leurs données viennent de la librairie : modifier un asset dans la librairie met à jour tous les projets ;
  - un asset absent du projet est lié à la demande par les outils de placement.
- **Copies de travail** :
  - les modifications se font dans `modeling-wip/`, jamais directement dans `modeling/` ;
  - `modeling-wip/` est à la même profondeur que `modeling/`, donc les chemins relatifs (lien vers la librairie, textures) fonctionnent à l'identique ;
  - une copie ne remplace l'original qu'à la demande explicite de l'utilisateur. On vérifie d'abord que l'original n'a pas changé depuis la création de la copie, et l'ancien original devient `<fichier>.blend1`.

## pipeline.json (dans `<jeu>/scripts/blender/`)

```json
{
	"game": "starship",
	"assets": "../../../../assets",
	"modeling": "modeling",
	"wip": "modeling-wip",
	"library": "library/assets-kit.blend",
	"textures": "library/textures",
	"project": "projects/starship/starship.blend",
	"game_textures": { "atlas.png": "../../src/assets/textures/spaceship-atlas.png" },
	"scripts": { "export": "export_ship_interior.py:export_all" }
}
```

- `assets` et `game_textures` sont relatifs au dossier de `pipeline.json`.
- `library`, `textures` et `project` sont relatifs au dossier de modélisation (`modeling`, ou `wip` pour les copies).
- `scripts` associe chaque rôle (`export`, `navmesh`, `atlas`, `preview`) à un `fichier.py:fonction` du jeu.
- `fire_blender.config.load(chemin)` lit ce fichier et donne les chemins absolus : `library(wip)`, `project(wip)`, `textures(wip)`, `game_textures()`.

Renommer le jeu, son projet Blender ou ses fichiers ne demande que de modifier `pipeline.json`.

## Contenu

```
tools/blender/
  fire_blender/            paquet Python (Blender)
    config.py              lecture de pipeline.json
    naming.py              conventions de noms (kebab, Pascal, camel, nom de base)
    boxes.py               matrices monde calculées, boîtes englobantes, murs percés, fusion de boîtes
    three.py               conversion Blender (Z haut) -> three.js (Y haut), nombres TS
    gltf.py                fusion des objets par matériau, export .glb silencieux et sans matériau
    navmesh.py             navmesh en rectangles fusionnés à sommets partagés (Yuka)
    interior.py            export d'un intérieur + génération du code à partir des modèles
    preview.py             rendu d'aperçu sans interface (Cycles CPU)
    atlas.py               atlas palette + écrans et carte d'émission
  templates/interior/      modèles du code généré (le format du code est ici)
```

## Exécution

Le script d'un jeu ajoute `fire-engine/tools/blender` à `sys.path`, puis importe `fire_blender` en relisant ses fichiers. Il fixe `sys.dont_write_bytecode = True` pour qu'aucun `__pycache__` n'apparaisse dans le dépôt.

**Dans Blender ou avec `bpy` sans interface :**

```python
bpy.ops.wm.open_mainfile(filepath=".../modeling-wip/projects/<jeu>/<jeu>.blend")  # sans interface
path = ".../<jeu>/scripts/blender/export_ship_interior.py"
ns = {"__file__": path, "__name__": "export"}
exec(compile(open(path).read(), path, "exec"), ns)
ns["export_all"]()
```

Blender sans interface s'installe en module Python : `pip install bpy==<version de Blender>`, avec la version de Python que demande cette version de Blender. Le paquet n'existe que pour Linux x86_64, macOS arm64 et Windows. Le dossier du script ne doit pas contenir de fichier qui masque un module de la bibliothèque standard (comme `inspect.py`).

**Garanties du pipeline :**

- **Positions** : les positions monde sont recalculées par `boxes.world_matrix`, à partir des transformations de chaque objet et de ses parents. Elles ne dépendent pas de `matrix_world`, que Blender ne met pas à jour pour les objets masqués (plafonds, murs de coupe) ni pour les objets créés sans interface.
- **Logs** : les messages de l'exporteur glTF sont masqués.
- **Fichiers modifiés uniquement** : un `.glb` n'est remplacé que si son contenu change. Pour le code, `.generated.json` garde l'empreinte de la dernière génération de chaque fichier ; un fichier n'est réécrit que si le code généré change, ce qui permet au jeu de le reformater (oxfmt) sans qu'il soit considéré comme modifié.
- **Aucune trace dans le `.blend`** : scènes, maillages, caméras et lumières temporaires sont supprimés après usage.

## Fichiers .glb

- Un `.glb` par **type** de salle : `<kebab>.glb`. Il fusionne tous les objets de la salle, origine au sol, dans le repère de la salle.
- Nœuds d'une salle :
  - `<Pascal>` : toutes les faces opaques (obligatoire) ;
  - `<Pascal>Glass` : les faces portant `glass_material`, s'il y en a ;
  - `<Pascal>Ceiling` : le plafond, si le jeu en fournit un.
- Connecteurs (par exemple les couloirs) : un `.glb` par niveau, `<connecteurs>-<niveau>.glb`, en coordonnées monde. Nœuds : `<Connecteurs><Niveau>` et `<Connecteurs><Niveau>Glass`.
- Navmeshes : `<intérieur>-<niveau>.glb`, avec un seul nœud `NavMesh`.
- Contenu : aucun matériau ni texture, c'est le jeu qui applique les siens. Attributs : `POSITION`, `NORMAL` et `TEXCOORD_0` (UV de l'atlas). L'atlas de la librairie est copié dans le jeu par son script d'export (`game_textures`).
- Les objets dont le nom commence par un préfixe de `skip_visual` ne sont pas exportés (par exemple les battants de porte).

## Code généré

Le format du code se trouve dans `templates/interior/`. Pour le changer, on modifie le modèle concerné et on relance l'export : on ne retouche jamais les fichiers générés à la main.

Syntaxe des modèles :

- `{{clé}}` est remplacé par sa valeur.
- Une ligne qui ne contient que `{{clé}}` et dont la valeur est une liste devient une ligne par élément, avec l'indentation de la ligne.
- Une ligne préfixée par `{{#clé}}` n'est gardée que si la valeur est vraie ; avec `{{^clé}}`, seulement si elle est fausse.

Les fichiers sortent indentés avec des tabulations. Le jeu les passe ensuite à son formateur.

Les exemples ci-dessous utilisent les noms de starship :

- `name="ShipInterior"`, `level_type="Deck"`, `connectors="Corridors"` ;
- niveaux `Upper`, `Middle` et `Lower`, plus le navmesh `garden`.

### Arborescence (`code_dir`)

```
index.ts                     export * from './ship-interior' + export type * des types
ship-interior.tsx            composant racine           (interior.tsx.tmpl, interior-level, placement, level-element)
ship-interior.types.ts       types partagés             (types.ts.tmpl)
ship-interior.material.tsx   provider des matériaux     (material.tsx.tmpl)
corridors.tsx                connecteurs par niveau     (connectors.tsx.tmpl, connector-level.tsx.tmpl)
rooms/index.ts               export * de chaque salle, triés (rooms-index.ts.tmpl)
rooms/<kebab>.tsx            un composant par type de salle (room.tsx.tmpl, collider.tsx.tmpl)
.generated.json              empreintes de la dernière génération
```

Les composants de salles qui ne sont plus placés dans l'intérieur sont supprimés de `rooms/`.

### Composant de salle (`rooms/<kebab>.tsx`)

Il suit le schéma des modèles existants du jeu :

- `type GLTFResult = { nodes: { <Pascal>: Mesh; … } }` ne liste que les nœuds présents dans le `.glb`. Le chargement se fait avec `useGLTF(filepath) as unknown as GLTFResult`, et `useGLTF.preload(filepath)` est appelé en fin de fichier.
- `export type <Pascal>PointsOfInterest = never` est le point d'extension pour les points d'intérêt du jeu.
- Props : `RoomProps` (`ThreeElements['group'] & { ceiling?: boolean }`).
  - Si la salle a un plafond, la signature est `({ ceiling = false, ...props }: RoomProps)` et le plafond est rendu avec `visible={ceiling}`.
  - Sinon, c'est `(props: RoomProps)`.
- Matériaux : `use<Intérieur>Material()` fournit `material` et, si le nœud verre existe, `glass`.
- Rendu, dans `<group {...props} dispose={null}>` :
  1. les colliders ;
  2. le maillage opaque (`castShadow receiveShadow`) ;
  3. le verre ;
  4. le plafond.

### Colliders

- Chaque collider est un `<CuboidCollider name="<type>_<n>" args={[hx, hy, hz]} position={[x, y, z]} />`. Les noms sont numérotés par type dans chaque composant : `floor_1`, `wall_1`, `wall_2`…
- Le jeu fournit des boîtes Blender `[x0, x1, y0, y1, z0, z1]` nommées. `boxes.py` aide à les construire :
  - `obj_box` donne la boîte englobante d'un objet ;
  - `opening_wall` découpe un mur percé d'une porte en deux montants et un linteau ;
  - `merge_boxes` fusionne les boîtes alignées et contiguës, pour limiter leur nombre ;
  - `union` réunit plusieurs boîtes en une (sol unique).
- Conversion vers three :
  - la position `(x, y, z)` devient `[x, z, -y]` ;
  - les demi-tailles `(hx, hy, hz)` deviennent `[hx, hz, hy]` ;
  - les nombres sont arrondis à 3 décimales, sans zéros inutiles.

### Connecteurs (`corridors.tsx`)

- Il y a une fonction non exportée par niveau (`Upper`, `Middle`, `Lower`), avec ses props `ThreeElements['group']`, son type `<Niveau>GLTFResult`, ses colliders, son maillage opaque et, si le nœud existe, son verre.
- L'objet exporté regroupe ces fonctions : `export const Corridors = { Upper, Middle, Lower }`.
- Les connecteurs sont exportés en coordonnées monde : on ne leur donne pas de position.

### Matériaux (`ship-interior.material.tsx`)

- `<Intérieur>MaterialProvider` charge l'atlas et sa carte d'émission avec `useTexture`, en `flipY = false` et `SRGBColorSpace`.
- Il expose `{ material, glass }` :
  - `material` : `MeshStandardMaterial({ map, emissiveMap, emissive: white })` ;
  - `glass` : couleur `glass_color`, transparent, opacité `glass_opacity`, `roughness` 0,1, `depthWrite: false`.
- `use<Intérieur>Material()` lève une erreur s'il est appelé hors du provider.

### Types (`ship-interior.types.ts`)

```ts
export type RoomProps = ThreeElements['group'] & { ceiling?: boolean }
export type Deck = 'upper' | 'middle' | 'lower' // level_type et levels
export type NavMeshLevel = Deck | 'garden' // + extra_navmeshes
```

### Composant racine (`ship-interior.tsx`)

- Signature : `<Intérieur>({ navMesh = '<default_navmesh>', ceilings = false, ...props })`.
- Il enveloppe tout dans le provider de matériaux, puis dans `<group {...props} dispose={null}>`, et rend :
  - un composant par niveau (`UpperDeck`…) ;
  - le navmesh choisi.
- Chaque niveau est un `<group name="upper-deck">` qui contient `<Corridors.Upper />` et une instance de salle par placement : `<Kitchen position={[x, y, z]} rotation-y={…} ceiling={ceilings} />`.
  - `rotation-y` est omis quand il vaut 0.
  - Les multiples de 90° s'écrivent `Math.PI / 2`, `Math.PI` ou `-Math.PI / 2`.
  - Les autres angles s'écrivent en radians.
- `<Intérieur>NavMesh` :
  - choisit le fichier dans `navmeshes` (`as const satisfies Record<NavMeshLevel, string>`) ;
  - appelle `useLoadNavMesh` ;
  - affiche le maillage en rose (`hotpink`) quand le mode debug du jeu est actif.
- Les navmeshes sont préchargés.

## Navmesh (`navmesh.py`)

Le jeu fournit des rectangles praticables et des obstacles, en coordonnées monde. Il les élargit lui-même du rayon de l'agent, avec `obj_aabb(M, objet, rayon)`. Puis `navmesh.build(nom, walk, obst, z, collection)` :

1. rastérise sur une grille de 0,1 m : praticable dans `walk` et hors de `obst` ;
2. retire les bandes d'une cellule (ouverture morphologique) ;
3. garde la plus grande zone connexe ;
4. recouvre la zone de rectangles fusionnés ;
5. ajoute les sommets intermédiaires le long des arêtes partagées. Les polygones sont convexes et partagent leurs sommets, ce qui les rend compatibles Yuka.

Le maillage est posé 2 mm au-dessus du sol. L'objet est remplacé s'il existe déjà, et la fonction retourne `(objet, surface en m²)`.

## Aperçu (`preview.py`) et atlas (`atlas.py`)

- `preview.render(scène, png, hide=(collections…))` :
  - cadre automatiquement les objets visibles, vus depuis le sud-ouest et au-dessus ;
  - fait le rendu avec Cycles sur CPU (960 × 640, 32 échantillons, débruité) ;
  - supprime ensuite la caméra et les lumières.
- `atlas.build(palette, screens, atlas, emissive, cells=6, emissive_rows=(0,))` produit l'atlas :
  - la palette agrandie occupe la moitié gauche, les écrans la moitié droite ;
  - la carte d'émission est alignée : rangées lumineuses de la palette et écrans.
- Coordonnées UV : une case `(col, row)` de la palette est en `(0.5 * (col + 0.5) / N, (row + 0.5) / N)`, rangées comptées depuis le bas.
