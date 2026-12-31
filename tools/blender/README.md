# fire-engine Blender tools

This folder holds the pipeline from Blender models to a React Three Fiber game:

- an asset library shared between games;
- one Blender project per game;
- merged `.glb` files (one draw call per material);
- markers in those `.glb` (colliders, zone sensors, signs, points of interest, hiding spots), read by the game's hand-written components;
- Yuka-compatible navmeshes.

This folder is tooling. It runs inside Blender, with or without UI (`bpy`). It is neither imported by the runtime nor published with the package.

The engine knows no game. Each game provides a `scripts/blender/` folder containing:

- `pipeline.json`, with the paths of the library, the project and the game;
- the scripts for its content (export, navmesh…) with the rules specific to its modeling kit.

## Blender file layout

```
assets/
  modeling/                          reference files
    library/                         ← Blender's single asset library root
      blender_assets.cats.txt        catalogs (the Asset Browser tree)
      assets-kit.blend               assets shared between games (scene Assets)
      textures/                      palette.png, screens.png -> atlas.png, atlas-emissive.png
    projects/<game>/<game>.blend     a game's project: rooms, plans, drafts
    characters/                      rigged characters (<name>.blend), Mixamo animations (.fbx): outside this pipeline
    spaceship/                       legacy spaceship-assets.blend, before library/ and projects/: not used by the pipeline
    blender_assets.cats.txt          legacy catalogs (the asset library root is now library/): not used
  modeling-wip/                      working copies (same structure as modeling/, library and project only)
```

Only `library/` and `projects/` belong to this pipeline. Characters and standalone items are exported by hand (the game's `scripts/blender/README.md`, "Outside the scripted pipeline").

- **Library**:
  - assets only live in `assets-kit.blend`, organized by catalogs; its modeling helpers are text blocks of the file (`AGENTS.md`, "Tools stored inside the `.blend` files");
  - its materials use the atlas from `textures/`;
  - it can later be split into several files under `library/` without any change for the projects.
- **Project**:
  - it **links** the assets' meshes and materials from the library, through a relative path;
  - objects placed in rooms are local, but their data comes from the library: editing an asset in the library updates every project;
  - an asset missing from the project is linked on demand by the placement tools.
- **Working copies**:
  - changes happen in `modeling-wip/`, never directly in `modeling/`;
  - `modeling-wip/` sits at the same depth as `modeling/`, so relative paths (library link, textures) work the same;
  - a copy only replaces the original when the user explicitly asks. We first check that the original has not changed since the copy was created, and the previous original becomes `<file>.blend1`.

## pipeline.json (in `<game>/scripts/blender/`)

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

- `assets` and `game_textures` are relative to the folder of `pipeline.json`.
- `library`, `textures` and `project` are relative to the modeling folder (`modeling`, or `wip` for the copies).
- `scripts` maps each role (`export`, `navmesh`, `atlas`, `preview`) to a game `file.py:function`.
- `fire_blender.config.load(path)` reads this file and returns absolute paths: `library(wip)`, `project(wip)`, `textures(wip)`, `game_textures()`.

Renaming the game, its Blender project or its files only requires editing `pipeline.json`.

## Contents

```
tools/blender/
  fire_blender/            Python package (Blender)
    config.py              reads pipeline.json
    naming.py              naming conventions (kebab, Pascal, base name)
    boxes.py               computed world matrices, bounding boxes, walls with openings, box merging
    three.py               Blender (Z up) -> three.js (Y up) conversion, TS numbers (reports)
    gltf.py                merges objects per material, silent export without materials, markers as empties
    markers.py             markers: unit-cube boxes, marker naming (COL_, POI_, ITEM_, DOOR_, PANEL_, GRAVITY_, HIDING_)
    navmesh.py             navmesh triangulated along its exact contours (Yuka), oriented obstacles
    interior.py            exports an interior (rooms, connectors, navmeshes), zone ids
    preview.py             headless preview render (Cycles CPU)
    atlas.py               palette + screens atlas and emission map
```

## Running

A game script adds `fire-engine/tools/blender` to `sys.path`, then imports `fire_blender`, reloading its files. It sets `sys.dont_write_bytecode = True` so no `__pycache__` appears in the repository.

**Inside Blender or with headless `bpy`:**

```python
bpy.ops.wm.open_mainfile(filepath=".../modeling-wip/projects/<game>/<game>.blend")  # headless
path = ".../<game>/scripts/blender/export_ship_interior.py"
ns = {"__file__": path, "__name__": "export"}
exec(compile(open(path).read(), path, "exec"), ns)
ns["export_all"]()
```

With a local Blender install, `blender -b <file>.blend -P <script>.py` does the same (see `AGENTS.md`). Headless Blender also installs as a Python module: `pip install bpy==<Blender version>`, with the Python version that Blender version requires. The package only exists for Linux x86_64, macOS arm64 and Windows. The script's folder must not contain a file that shadows a standard library module (such as `inspect.py`).

**Pipeline guarantees:**

- **Positions**: world positions are recomputed by `boxes.world_matrix` from each object's and its parents' transforms. They do not rely on `matrix_world`, which Blender does not update for hidden objects (ceilings, cutaway walls) or objects created headless.
- **Logs**: the glTF exporter's messages are silenced.
- **Only changed files**: a `.glb` is only replaced when its content changes. The game's code is never written.
- **No trace in the `.blend`**: temporary scenes, meshes, cameras and lights are deleted after use.

## .glb files

- One `.glb` per room **type**: `<kebab>.glb`. It merges every object of the room, origin on the floor, in the room's space.
- Room nodes:
  - `<Pascal>`: every opaque face (required);
  - `<Pascal>Glass`: faces using `glass_material`, if any;
  - its markers (see [Markers](#markers)).
- Connectors (e.g. corridors): one `.glb` per level, `<connectors>-<level>.glb`, in world coordinates. Nodes: `<Connectors><Level>`, `<Connectors><Level>Glass` and their `COL_*` markers.
- Navmeshes: `<interior>-<level>.glb`, with a single `NavMesh` node.
- Content: no material or texture, the game applies its own. Attributes: `POSITION`, `NORMAL` and `TEXCOORD_0` (atlas UVs). The game's export script copies the library atlas into the game (`game_textures`).
- Objects whose name starts with a `skip_visual` prefix are not exported (e.g. door leaves).

## Markers

A marker is a `.glb` node without geometry (a glTF empty), exported with the room or the connectors it belongs to and read by the game's hand-written code by name. three.js loads it as an invisible `Object3D`: nothing shows in the game. Markers are the only way positions computed or placed in Blender reach the code: the export writes no code, and the game never copies coordinates.

- **Boxes** (colliders, zone sensors, signs, hiding spots) are unit cubes: the node's position and rotation are the box's, its scale its half sizes. In Blender, that is an empty displayed as a cube of size 1 (`markers.empty_matrix` folds in another display size). fire-engine's `gltf` domain reads them: `<GLTFColliders nodes>` renders one collider per `COL_*` node, `<GLTFZoneSensor nodes>` the zone sensor of `ZONE_SENSOR`, `<GLTFGravityBoxes nodes>` one gravity field per `GRAVITY_*` node, `<GLTFHidingSpots nodes>` one hiding spot per `HIDING_*` node.
- **Names**, in the room's (or the level's) space:
  - `COL_<type>_<n>`: colliders, numbered per type (`COL_wall_2`, `COL_cryo_pod_7`);
  - `ZONE_SENSOR`: the room's zone sensor;
  - `SIGN_<n>`: a sign's text area (half width, half panel thickness, half height in Blender's local x, y, z; front towards −Y Blender, +Z three), extra `twoSided`;
  - `POI_<id>`: a point of interest (position and orientation, no scale), extra `radius` when the empty has that custom property; `<GLTFPointsOfInterest nodes names>` renders them;
  - `ITEM_<id>`: where an item rests (position and orientation, no scale), on a piece of furniture; the game's code places its item there;
  - `DOOR_<id>`: the box a door fills when closed; its leaf is exported apart from the room's visual, closed, as `<Room>Door<Id>` and `<Room>Door<Id>Glass` (`export_room(…, doors=)`), so that the code can move it;
  - `PANEL_<id>`: where a control panel goes (position and orientation, no scale): its button on a wall, or its base when it stands on the floor;
  - `GRAVITY_<type>_<n>`: a volume of artificial gravity (box);
  - `HIDING_<n>`: a hiding spot: the box of the piece of furniture, whose front, towards −Y Blender (+Z three), is where the player looks out and leaves; extra `label`, the name displayed in the game.
- **Extras**: custom properties of a marker become the node's `userData` in three.js.
- **Where they come from** (the game's export script decides):
  - boxes computed by the game's rules (walls, floors, door openings, merged and aligned);
  - empties placed in Blender: `COL_*` and `HIDING_*` cube empties, standalone in a room or children of a library asset (every copy of the asset carries them, rotation included), and `POI_*` / `ITEM_*` / `DOOR_*` / `PANEL_*` / `GRAVITY_*` empties placed in a room or a scene (`markers.placed_boxes` reads the boxes).
- Ids must be unique within a `.glb`.

`interior.zone_ids(cfg, placements)` gives each room instance its zone id: the instance's `zone` property, otherwise the room's kebab-case name (`kitchen`), numbered when the room is placed several times (`showers-1`), per level when on several levels (`elevator-upper-1`). Duplicates raise an error.

## Navmesh (`navmesh.py`)

The game provides walkable rectangles and obstacles, in world coordinates. It inflates the obstacles itself by the agent radius, with `obj_aabb(M, object, radius)`, or `oriented_box(M, radius)` for a rotated box (a `COL_*` marker), which gives a convex polygon. Then `navmesh.build(name, walk, obst, z, collection)`:

1. `walkable`: subtracts the obstacles from the walkable rectangles, exactly, at any angle (`mathutils.geometry.delaunay_2d_cdt`), corners rounded to 1 cm (`SNAP`);
2. `largest_area`: keeps the largest connected area;
3. `contours`: extracts its outline and holes, without the vertices closer than 5 mm to the line between their neighbours (`FLATNESS`): add it to the agent radius;
4. `triangulate`: Delaunay triangulation of these contours, without any other vertex.

The number of triangles only depends on the corners of the obstacles, not on the size of the area nor on their angle. Do not cut the area further: Yuka compares two routes by the distance between the centers of their polygons, which works best with few compact triangles.

The mesh sits 2 mm above the floor. The object is replaced if it already exists, and the function returns `(object, area in m²)`.

## Preview (`preview.py`) and atlas (`atlas.py`)

- `preview.render(scene, png, hide=(collections…), direction=(1, 1, -0.9), size=(960, 640), samples=32, lens=24)`:
  - automatically frames the visible objects, seen from `direction` (default: from the south-west, above);
  - renders with Cycles on CPU (denoised);
  - then deletes the camera and lights.
- `atlas.build(palette, screens, atlas, emissive, cells=6, emissive_rows=(0,))` produces the atlas:
  - the enlarged palette fills the left half, the screens the right half;
  - the emission map is aligned: the palette's glowing rows and the screens.
- UV coordinates: palette cell `(col, row)` is at `(0.5 * (col + 0.5) / N, (row + 0.5) / N)`, rows counted from the bottom.
