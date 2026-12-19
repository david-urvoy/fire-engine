# fire-engine Blender tools

This folder holds the pipeline from Blender models to a React Three Fiber game:

- an asset library shared between games;
- one Blender project per game;
- merged `.glb` files (one draw call per material);
- Rapier colliders;
- Yuka-compatible navmeshes;
- a reference R3F code, to carry over by hand into the game's hand-written components.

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
  modeling-wip/                      working copies (same structure as modeling/)
```

- **Library**:
  - assets only live in `assets-kit.blend`, organized by catalogs;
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
    naming.py              naming conventions (kebab, Pascal, camel, base name)
    boxes.py               computed world matrices, bounding boxes, walls with openings, box merging
    three.py               Blender (Z up) -> three.js (Y up) conversion, TS numbers
    gltf.py                merges objects per material, silent export without materials
    navmesh.py             navmesh of merged rectangles with shared vertices (Yuka)
    interior.py            exports an interior + writes its reference code from the templates
    preview.py             headless preview render (Cycles CPU)
    atlas.py               palette + screens atlas and emission map
  templates/interior/      templates of the reference code (its format lives here)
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
- **Only changed files**: a `.glb` is only replaced when its content changes. The reference code is only rewritten when it changes (see [Reference code](#reference-code)); the game's code is never written.
- **No trace in the `.blend`**: temporary scenes, meshes, cameras and lights are deleted after use.

## .glb files

- One `.glb` per room **type**: `<kebab>.glb`. It merges every object of the room, origin on the floor, in the room's space.
- Room nodes:
  - `<Pascal>`: every opaque face (required);
  - `<Pascal>Glass`: faces using `glass_material`, if any;
  - `<Pascal>Ceiling`: the ceiling, if the game provides one.
- Connectors (e.g. corridors): one `.glb` per level, `<connectors>-<level>.glb`, in world coordinates. Nodes: `<Connectors><Level>` and `<Connectors><Level>Glass`.
- Navmeshes: `<interior>-<level>.glb`, with a single `NavMesh` node.
- Content: no material or texture, the game applies its own. Attributes: `POSITION`, `NORMAL` and `TEXCOORD_0` (atlas UVs). The game's export script copies the library atlas into the game (`game_textures`).
- Objects whose name starts with a `skip_visual` prefix are not exported (e.g. door leaves).

## Reference code

The game's code is **written by hand** (starship: `src/three/world/models/environment/ship-interior/`, one React component per room type) and the export never writes into it. `generate` writes a **reference** version of that code into `code_dir`, a folder outside the game's sources (starship: `.generated/ship-interior/`, ignored by git and outside `tsconfig`):

- After a change in the `.blend`, the export's report lists the reference files that changed (`.generated.json` keeps the hash of each file's last generation).
- Format the reference the same way as the game (`oxfmt --ignore-path=<empty file> $(find .generated/ship-interior -name '*.ts*')`: the folder is git-ignored, and oxfmt finds no target when given the hidden folder itself), compare it with the game's code (`diff -r`), and carry over **by hand, only what changed** (a collider, a sensor, a placement, a new room…). Never copy reference files over the game's code: they do not contain the game's own additions.
- On the day both match, the formatted reference and the game's code are identical, except for the files that only exist in the game (starship: `room-signs.tsx`).

The format lives in `templates/interior/`. Template syntax:

- `{{key}}` is replaced by its value.
- A line containing only `{{key}}` whose value is a list becomes one line per item, with the line's indentation.
- A line prefixed with `{{#key}}` is kept only if the value is truthy; with `{{^key}}`, only if it is falsy.

The examples below use starship's names: `name="ShipInterior"`, `level_type="Deck"`, `connectors="Corridors"`, levels `Upper`, `Middle` and `Lower`, plus the `garden` navmesh.

### Layout (`code_dir`)

```
index.ts                     export * from './<sign_module>' (when there are signs), './ship-interior', './ship-interior.placements' + export type * of the types
ship-interior.tsx            root component             (interior.tsx.tmpl, interior-level, placement, level-element)
ship-interior.types.ts       shared types               (types.ts.tmpl)
ship-interior.placements.ts  room placements by zone    (placements.ts.tmpl, zone-placement.ts.tmpl)
ship-interior.material.tsx   materials provider         (material.tsx.tmpl)
corridors.tsx                connectors per level       (connectors.tsx.tmpl, connector-level.tsx.tmpl)
rooms/index.ts               export * of each room, sorted (rooms-index.ts.tmpl)
rooms/<kebab>.tsx            one component per room type (room.tsx.tmpl, collider.tsx.tmpl, zone-sensor.tsx.tmpl, sign-slot.tsx.tmpl)
.generated.json              hashes of the last generation
```

Components of rooms no longer placed in the interior are removed from the reference's `rooms/`.

### Room component (`rooms/<kebab>.tsx`)

- `type GLTFResult = { nodes: { <Pascal>: Mesh; … } }` only lists the nodes present in the `.glb`. Loading uses `useGLTF(filepath) as unknown as GLTFResult`, and `useGLTF.preload(filepath)` is called at the end of the file.
- `export type <Pascal>PointsOfInterest = never` is the extension point for the game's points of interest.
- Props: `RoomProps` (fire-engine's `GroupProps & { ceiling?: boolean }`).
  - If the room has a ceiling, the signature is `({ ceiling = false, ...props }: RoomProps)` and the ceiling is rendered with `visible={ceiling}`.
  - Otherwise it is `(props: RoomProps)`.
  - If the room is placed several times, it also receives its zone: `({ zone, ceiling = false, ...props }: RoomProps & { zone: <Pascal>Zone })`.
- Materials: `use<Interior>Material()` provides `material` and, if the glass node exists, `glass`.
- Rendered inside a fire-engine `Zone` that receives `{...props} dispose={null}`:
  - room placed once: `<Zone id="<kebab>">` (the id is checked against the zones the game registers in fire-engine's `NavigationRegister`);
  - room placed several times: `<Zone id={zone}>`.

  It contains:
  1. the room's `ZoneSensor`, if the game provides its box;
  2. the colliders;
  3. the opaque mesh (`castShadow receiveShadow`);
  4. the glass;
  5. the ceiling;
  6. its signs, if any: `<<sign_component> zone position rotationY size depth twoSided />` (see [Signs](#signs)).

### Zones

Each room instance is a navigation zone (`Zone`). A placement may carry its own id as a sixth element (`(room, x, y, z, rz, 'showers-north')`); otherwise the id is generated:

- room placed once: its kebab-case name (`kitchen`);
- room placed several times on a single level: numbered in placement order (`showers-1`, `showers-2`…);
- room placed on several levels: numbered per level (`elevator-upper-1`, `elevator-middle-1`…).

Ids must be unique: `generate` raises an error on a duplicate.

`generate(cfg, rooms, connectors, placements)` takes `rooms[room] = (nodes, colliders[, sensor[, signs]])`, where `sensor` is a Blender box `[x0, x1, y0, y1, z0, z1]` in the room's space (or `None` for no sensor).

### Colliders

- Each collider is a `<CuboidCollider name="<type>_<n>" args={[hx, hy, hz]} position={[x, y, z]} />`. Names are numbered per type within each component: `floor_1`, `wall_1`, `wall_2`…
- The game provides named Blender boxes `[x0, x1, y0, y1, z0, z1]`. `boxes.py` helps building them:
  - `obj_box` gives an object's world bounding box (scale included);
  - `opening_wall` splits a wall with a doorway into two jambs and a lintel;
  - `merge_boxes` merges aligned, contiguous boxes to keep their number low;
  - `union` merges several boxes into one (single floor).
- Conversion to three:
  - position `(x, y, z)` becomes `[x, z, -y]`;
  - half sizes `(hx, hy, hz)` become `[hx, hz, hy]`;
  - numbers are rounded to 3 decimals, without trailing zeros.

### Connectors (`corridors.tsx`)

- One non-exported function per level (`Upper`, `Middle`, `Lower`), with `ThreeElements['group']` props, its `<Level>GLTFResult` type, its colliders, its opaque mesh and, if the node exists, its glass.
- The exported object groups these functions: `export const Corridors = { Upper, Middle, Lower }`.
- Connectors are exported in world coordinates: they get no position.

### Materials (`ship-interior.material.tsx`)

- `<Interior>MaterialProvider` loads the atlas and its emission map with `useTexture`, with `flipY = false` and `SRGBColorSpace`.
- It exposes `{ material, glass }`:
  - `material`: `MeshStandardMaterial({ map, emissiveMap, emissive: white })`;
  - `glass`: color `glass_color`, transparent, opacity `glass_opacity`, `roughness` 0.1, `depthWrite: false`.
- `use<Interior>Material()` throws when called outside the provider.

### Types (`ship-interior.types.ts`)

```ts
export type RoomProps = GroupProps & { ceiling?: boolean } // fire-engine's GroupProps
export type Deck = 'upper' | 'middle' | 'lower' // level_type and levels
export type NavMeshLevel = Deck | 'garden' // + extra_navmeshes
export type ShowersZone = 'showers-1' | 'showers-2' // one per room placed several times
export type ShipInteriorZone = ShowersZone | 'cafeteria' | … // every zone of the interior
export type ShipInteriorSignZone = ShowersZone | 'cafeteria' | … // zones of the rooms with signs (only when there are signs)
```

### Root component (`ship-interior.tsx`)

- Signature: `<Interior>({ deck, navMesh = deck ?? '<default_navmesh>', ceilings = false, ...props })`. The level prop is named after `level_type` (`deck`); when set, only that level is mounted (visuals, colliders, zones), otherwise all of them.
- It wraps everything in the materials provider, then in `<group {...props} dispose={null}>`, and renders:
  - one component per level (`UpperDeck`…), each behind `{(!deck || deck === 'upper') && …}`;
  - the selected navmesh.
- Each level is a `<group name="upper-deck">` containing `<Corridors.Upper />` and one room instance per placement: `<Kitchen position={[x, y, z]} rotation-y={…} ceiling={ceilings} />`.
  - A room placed several times receives its zone: `<Showers zone="showers-1" … />`.
  - `rotation-y` is omitted when 0.
  - Multiples of 90° are written `Math.PI / 2`, `Math.PI` or `-Math.PI / 2`.
  - Other angles are written in radians.
- `<Interior>NavMesh`:
  - picks the file from `navmeshes` (`as const satisfies Record<NavMeshLevel, string>`);
  - calls `useLoadNavMesh`;
  - shows the mesh in `hotpink` when the game's debug mode is on.
- Navmeshes are preloaded.

### Placements (`ship-interior.placements.ts`)

- `export type <Interior>Placement = { deck: Deck; position: [number, number, number]; rotationY: number }` (the level key is named after `level_type`).
- `export const <interior>Placements: Record<<Interior>Zone, <Interior>Placement>`: every room instance by zone id, with the same position and rotation as in the root component (`0` when there is no rotation), in the root group's space. Lets the game place things in a room, or reach a room of an unmounted level, without copying coordinates.

### Signs

A room carries its signs: `rooms[room]`'s fourth element, `[(center, rz, (width, height, depth), two_sided)]` in the room's Blender space, `center` being the middle of the sign's text area and its front facing the sign's local −Y. The sign panels are ordinary meshes of the room (exported in its `.glb`); only their content (text…) is left to the game. Every instance of a room therefore has the same signs, in its own zone.

The room components render `<<sign_component> zone={…} position={[…]} rotationY={…} size={[w, h]} depth={…} twoSided={…} />`, imported from `../<sign_module>` (`InteriorConfig.sign_component` and `sign_module`, default `RoomSign` and `room-signs`): that file is not part of the reference, the game writes it (starship: `RoomSign` places a group at the text area, which faces +Z, and draws the zone's label in it).

## Navmesh (`navmesh.py`)

The game provides walkable rectangles and obstacles, in world coordinates. It inflates them itself by the agent radius, with `obj_aabb(M, object, radius)`. Then `navmesh.build(name, walk, obst, z, collection)`:

1. rasterizes on a 0.1 m grid: walkable inside `walk` and outside `obst`;
2. removes one-cell-wide strips (morphological opening);
3. keeps the largest connected area;
4. covers the area with merged rectangles;
5. adds intermediate vertices along shared edges. Polygons are convex and share their vertices, which makes them Yuka-compatible.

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
