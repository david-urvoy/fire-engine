# AGENTS – travailler sur les fichiers Blender des jeux

Ce document décrit comment un agent (Claude) modifie, exporte et promeut les fichiers Blender décrits dans `README.md`. Il ne dépend d'aucun nom de jeu : tout vient du `pipeline.json` du jeu.

## Trouver la configuration

- Le monorepo contient un `pipeline.json` par jeu : `<jeu>/scripts/blender/pipeline.json`. Le lister (`find . -path '*/scripts/blender/pipeline.json'`). S'il y en a plusieurs et que la demande ne désigne pas le jeu, demander lequel.
- `fire_blender.config.load()` donne les chemins. Avec la configuration actuelle :
  - **Fichiers de référence** : `modeling/library/assets-kit.blend` et `modeling/projects/<jeu>/<jeu>.blend`.
  - **Copies de travail** : les mêmes chemins sous `modeling-wip/`.
  - **Textures de la librairie** : `textures` (palette.png, screens.png, atlas.png, atlas-emissive.png).
  - **Scripts du jeu** : `scripts` associe un rôle à un `fichier.py:fonction` (`export`, `navmesh`, `atlas`, `preview`).

## Règles

- **Ne jamais écrire dans `modeling/`** (librairie, projets, textures), sauf lors d'une promotion demandée explicitement par l'utilisateur.
- Toutes les modifications se font dans `modeling-wip/`, et l'agent peut y enregistrer librement. Il ne crée aucune copie datée.
- **Ne jamais sauvegarder le Blender ouvert de l'utilisateur.**
- Dans le code, ne toucher qu'aux sorties de l'export et au pipeline :
  - les sorties : `.glb`, navmeshes, textures du jeu, dossier du code généré ;
  - le pipeline : `fire-engine/tools/blender/**` et `<jeu>/scripts/blender/**`.
- Ne jamais retoucher le code généré à la main : modifier un modèle (`templates/`) ou un script, puis réexporter. Mettre à jour le README concerné dans la même passe. Ne rien commiter.
- Respecter les conventions de modélisation :
  - palette unique sur l'atlas, low poly, flat shading, origine au sol, objets muraux face à −Y ;
  - chaque nouvel asset va dans `assets-kit.blend` (scène `Assets`, rangée de sa catégorie), est marqué comme asset, rangé dans un catalogue et doté d'un aperçu ;
  - les projets n'utilisent que des copies d'assets dont les données sont liées depuis la librairie (outil `asset(nom)` du projet) ;
  - mettre à jour le navmesh dès que les surfaces praticables changent.

## Copies de travail (`modeling-wip/`)

`modeling-wip/.wip.json` mémorise l'état des originaux au moment où chaque copie a été créée :

```json
{
	"library/assets-kit.blend": { "sha256": "…", "mtime": 0 },
	"projects/<jeu>/<jeu>.blend": { "sha256": "…", "mtime": 0 }
}
```

**Au début d'une tâche** : le projet est lié à la librairie par un chemin relatif. Les copies de travail forment donc toujours un ensemble complet, avec le projet du jeu, la librairie et ses textures.

1. **Pas de copie** : copier ces originaux vers `modeling-wip/` sur la machine de l'utilisateur (`device_bash`, `cp -p`), puis noter leur `sha256` dans `.wip.json`.
2. **Les copies existent et les originaux n'ont pas changé** (mêmes `sha256`) : continuer sur les copies.
3. **Un original a changé depuis la création de sa copie** : prévenir l'utilisateur et lui demander s'il faut repartir des originaux (en perdant les copies) ou continuer sur les copies.

Si le Blender de l'utilisateur est ouvert (outil MCP Blender), vérifier quel fichier y est ouvert. Si c'est une copie de travail, lui demander de la fermer ou de ne plus la modifier pendant la tâche, sinon l'un écraserait l'autre.

## Exécution sans interface (espace cloud de l'agent)

1. **Installer `bpy`** à la version de Blender de l'utilisateur, si ce n'est pas déjà fait. La version se lit avec l'outil MCP (`bpy.app.version_string`) ou dans l'en-tête du `.blend`.

   ```bash
   uv venv --python 3.13 ~/bpyenv && uv pip install --python ~/bpyenv/bin/python bpy==5.3.1
   ```

   Les paquets n'existent qu'en x86_64 : le shell de la machine de l'utilisateur, en ARM, ne convient pas.

2. **Reconstituer un miroir** : `~/work/<racine>/` reproduit les chemins relatifs entre `assets/` et `code/`, pour que `pipeline.json` et les liens relatifs restent valides. Y copier avec `device_stage_files` :
   - les copies de travail (projet, librairie, textures de la librairie) ;
   - `fire-engine/tools/blender/**` et `<jeu>/scripts/blender/**` ;
   - les sorties actuelles du jeu, pour que l'export puisse détecter ce qui change : `.glb`, navmeshes, textures du jeu, dossier du code généré avec son `.generated.json`.

   Garder les `mtimeMs` renvoyés : ils serviront à réécrire ces fichiers.

3. **Lancer Python** avec `-I`, depuis un script qui ne masque pas de module standard. Ouvrir le `.blend` avec `bpy.ops.wm.open_mainfile`, puis exécuter les scripts du jeu (`exec(compile(open(p).read(), p, "exec"), {"__file__": p, "__name__": "x"})`).
4. **Enregistrer** les copies modifiées avec `bpy.ops.wm.save_mainfile()`. Supprimer les `.blend1` produits dans le miroir.
5. **Renvoyer sur la machine**, avec `device_commit_files` :
   - les copies de travail vers `modeling-wip/` ;
   - les seules sorties modifiées (le rapport de l'export les liste).

   Un fichier existant n'est remplacé qu'avec son `expectedMtimeMs`. Écrire depuis `/mnt/user-data/outputs/`.

6. **Vérifier sur la machine** (`device_bash`, outils dans `$HOME/tscheck` : typescript, oxfmt, oxlint) :
   - `oxfmt` sur le dossier du code généré, `tsc --noEmit -p tsconfig.json` dans le jeu, `oxlint` ;
   - `git status --short` ne doit montrer que les fichiers attendus.

Les rendus d'aperçu (`preview`) se font dans le miroir. Les regarder, puis les envoyer à l'utilisateur. Un aperçu par modification visible suffit.

### Économie de tokens

- Ne lire que les README et les rapports compacts des scripts, jamais les `.glb` ni le code généré en entier.
- Ne jamais afficher les sorties de Blender : filtrer (`grep`) sur les lignes de résultat et d'erreur.
- Une image coûte cher : un aperçu par modification visible, pas à chaque étape.

## Promotion (copie de travail -> original)

Uniquement sur demande explicite de l'utilisateur. L'ensemble (projet, librairie et textures) est promu en même temps, pour que les liens restent cohérents. On ne copie que les fichiers qui diffèrent de leur original.

1. Vérifier que le `sha256` actuel de chaque original est égal à celui de `.wip.json`. Sinon, s'arrêter et expliquer.
2. Vérifier avec l'outil MCP que le Blender de l'utilisateur n'a pas l'original ouvert avec des modifications non sauvegardées. Sinon, lui demander de sauvegarder ou de fermer.
3. Sur la machine, avec `cp` :
   - original -> `<original>.blend1`, la seule sauvegarde, remplacée à chaque promotion ;
   - copie -> original ;
   - pour la librairie, faire de même avec ses textures.
4. Mettre à jour `.wip.json` avec le nouvel état de l'original. La copie reste en place et devient le point de départ de la suite.
5. Si l'original est ouvert dans Blender, demander à l'utilisateur de le recharger (File > Revert).
