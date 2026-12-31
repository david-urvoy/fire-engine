# AGENTS – working on the games' Blender files

How an agent (Claude) edits, exports and promotes the Blender files described in `README.md`. Nothing here depends on a game name: everything comes from the game's `pipeline.json`.

This file is the reference for the whole pipeline: an agent that reads it, the `README.md` next to it and the game's `scripts/blender/README.md` has everything it needs. The user's Claude skills `/edit-environment`, `/export-environment` and `/promote-blend` (user-level, outside the repositories, written in French) are shortcuts that run the [Procedures](#procedures) below; where they disagree with this file, this file wins.

Reading order for any 3D environment task: this file, then the game's `pipeline.json` and `scripts/blender/README.md`; `README.md` (file formats, markers, navmesh) when the task touches them; the game's `AGENTS.md` for the code side.

## Finding the configuration

- The monorepo has one `pipeline.json` per game: `<game>/scripts/blender/pipeline.json`. List them (`find . -path '*/scripts/blender/pipeline.json'`). If there are several and the request does not name the game, ask which one.
- `fire_blender.config.load()` resolves the paths. With the current configuration:
  - **Reference files**: `modeling/library/assets-kit.blend` and `modeling/projects/<game>/<game>.blend`.
  - **Working copies**: the same paths under `modeling-wip/`.
  - **Library textures**: `textures` (palette.png, screens.png, atlas.png, atlas-emissive.png).
  - **Game scripts**: `scripts` maps a role to a `file.py:function` (`export`, `navmesh`, `atlas`, `preview`).

## Rules

- **Never write into `modeling/`** (library, projects, textures), except during a promotion the user explicitly asked for.
- Every change happens in `modeling-wip/`, where the agent may save freely. It never creates dated copies.
- **Never save the user's open Blender session.**
- In the code, only touch the export outputs and the pipeline:
  - outputs: `.glb` (with their markers), navmeshes, game textures;
  - pipeline: `fire-engine/tools/blender/**` and `<game>/scripts/blender/**`.
- **The game's code is written by hand and the export never writes into it** (starship: `src/three/world/models/environment/ship-interior/`, one React component per room type). Positions computed or placed in Blender (colliders, zone sensors, signs, points of interest, hiding spots) reach the code only as markers in the `.glb` (README, "Markers"), read by name: the code holds no coordinates to carry over. Edit a component by hand only when the set of nodes it reads changes (a new room, a new sign, a new point of interest, the first hiding spot of a room), or when a room moves (`placements_report()` gives the positions written in `ship-interior.tsx`); read it first, change only what must change, model a new room on an existing one. Before any export, check `git status` of the game's code and ask if it has uncommitted changes the update could touch. Update the relevant README in the same pass. Never commit.
- Follow the modeling conventions:
  - single palette on the atlas, low poly, flat shading, origin on the floor, wall-mounted objects facing −Y;
  - every new asset goes into `assets-kit.blend` (scene `Assets`, in its category's row), is marked as an asset, filed in a catalog and given a preview;
  - colliders and points of interest are empties: `COL_*` cubes (display size 1; children `COL_<Asset>*` of a library asset when every copy needs them, e.g. an oriented box for a rotated piece of furniture), `POI_<id>` in the room; item spots are empties too, `ITEM_<id>` in the room, on the furniture the item rests on; hiding spots are `HIDING_*` cubes (display size 1) covering the part of a piece of furniture a character fits in, standing or crouched, front towards −Y, with a `label` custom property (the displayed name), children `HIDING_<Asset>` of the library asset or standalone in the room; keep each kind in its own collection so they can be hidden;
  - projects only use copies of assets whose data is linked from the library (the project's `asset(name)` tool);
  - update the navmesh as soon as walkable surfaces change;
  - update the points of interest whenever a room's layout or shape changes (furniture moved, added or removed, walls, navmesh regenerated): unlike colliders and zone sensors, the export does not recompute them. Check that each `POI_*` of the room still stands next to its furniture, inside the room and on the navmesh of every instance of the room; move, add or remove them as needed, and update the room component's list of ids when the set changes (the game's rules: `<game>/scripts/blender/README.md`).

## Working copies (`modeling-wip/`)

`modeling-wip/.wip.json` records the state of the originals when each copy was created, one entry per file of the set, keyed by its path relative to `modeling/` (`mtime` in seconds):

```json
{
	"library/assets-kit.blend": { "sha256": "…", "mtime": 0 },
	"library/textures/atlas.png": { "sha256": "…", "mtime": 0 },
	"library/textures/atlas-emissive.png": { "sha256": "…", "mtime": 0 },
	"library/textures/palette.png": { "sha256": "…", "mtime": 0 },
	"library/textures/screens.png": { "sha256": "…", "mtime": 0 },
	"library/blender_assets.cats.txt": { "sha256": "…", "mtime": 0 },
	"projects/<game>/<game>.blend": { "sha256": "…", "mtime": 0 }
}
```

`shasum -a 256 <file>` gives the hash on the Mac.

**At the start of a task**: the project links to the library through a relative path, so the working copies always form a complete set: the game project, the library and its textures. The library's catalog file (`library/blender_assets.cats.txt`) joins the set, copied and recorded the same way, as soon as a task adds a catalog: never edit the original.

1. **No copy**: copy these originals into `modeling-wip/` on the user's machine (`cp -p`), then record their `sha256` in `.wip.json`.
2. **Copies exist and the originals are unchanged** (same `sha256`): keep working on the copies.
3. **An original changed since its copy was created**: warn the user and ask whether to restart from the originals (losing the copies) or keep working on the copies.

If the user's Blender is open, check which file is open: through the Blender MCP tool when the session has one (cloud workspace), otherwise with `pgrep -lf Blender` (the file shows only when Blender was launched with it): when Blender runs and the file is unknown, ask the user. If it is a working copy, ask them to close it or stop editing it during the task; otherwise one would overwrite the other.

## Setting up a machine

- Blender 5.3.1 (`brew install --cask blender` gives `/opt/homebrew/bin/blender`). The `.glb` record the exporter version in `asset.generator`.
- For the Asset Browser in the UI only (the scripts do not need it): Preferences > File Paths > Asset Libraries, one library on `<assets>/modeling/library/`. The working copies are reached through the project's relative link, never through this preference.
- `assets/` sits next to `code/` (`pipeline.json#assets`), outside every git repository: the `.blend` files and the library textures are not versioned. Their only backups are the `.blend1` left by a promotion.

## Tools stored inside the `.blend` files

Part of the pipeline lives in text blocks of the `.blend` files, not in the repository: they travel with their file (working copy, then promotion). Read one by extracting it to the scratchpad (`bpy.data.texts["<name>"].as_string()`), never by printing the whole file in the conversation; run it headless with `ns = {}; exec(bpy.data.texts["<name>"].as_string(), ns)`, then call `ns["<function>"](…)`. Change one by writing the edited source back (`text.from_string(src)`) in the working copy, then saving it.

Library (`assets-kit.blend`: a single scene `Assets`, whose collection `Assets library` holds one collection per category (`Walls`, `Kitchen`, `Cryo`…, matching the catalogs), plus `Labels` and `wip`):

- `asset_builder.py`: builds low-poly meshes painted on the atlas. `B()` is a bmesh builder: `box(mn, mx, code, M)`, `cyl(seg, r1, r2, h, M, code)`, `prism(poly, a0, a1, axis, code)`, `face(pts, code, toward)`, `inset(f, t, d, ring, center)`, `screen(center, xdir, ydir, w, h, k, normal_hint)`, then `finish(name, collection)` creates the object (replacing one of the same name) with `Palette_Material` and, if used (`mi=1`), `Palette_Glass`, flat shading. A palette `code` is a row letter and a column digit: rows from the bottom `L` (lights: the only emissive row), `A`, `C`, `B`, `W`, `N`, columns `0`–`5` (6×6 palette); `screen(…, k)` maps the face onto screen `k` of `screens.png` (2 columns × 3 rows of 512×320 px). Helpers `T`, `Rx`, `Ry`, `Rz` (matrices), `tris(o)` (triangle count).
- `assets_layout.py`: `layout_assets()` lines up the `Assets` scene, one row per group of categories (`ROWS`), and rewrites the floor labels (`Labels`, `LBL_*`). Run it after adding an asset, and add a new category to `ROWS`.

The game's own text blocks (starship: `ship_tools.py`) are described in its `scripts/blender/README.md`.

## Creating a library asset

In the library's working copy (headless works, preview included):

1. Build the mesh with `asset_builder.py` (or by hand), origin on the floor (on the ceiling attachment for a suspended asset, on the base for a small prop), facing −Y when wall-mounted, faces of different colours never coplanar.
2. Link it to its category's collection under `Assets library` (a new category: create the collection, add it to `ROWS`, and a catalog line in `blender_assets.cats.txt`).
3. `o.asset_mark()`, `o.asset_data.catalog_id = "<uuid of its catalog in blender_assets.cats.txt>"`, `o.asset_generate_preview()`.
4. Markers every copy needs, as cube empties parented to the asset: `COL_<Asset>*` colliders, `HIDING_<Asset>` if the player can hide in it. Copies already placed in a project do not get them: give them theirs with the project's tool (starship: `refresh_markers(name)`).
5. `layout_assets()`, save, then place it in the project by linking it (`asset(name)`).

## Local execution (agent running on the user's machine)

When the agent runs directly on the Mac (Claude Code), no mirror and no `bpy` are needed: Blender 5.3.1 is installed (`/opt/homebrew/bin/blender`).

- Run Blender headless on the working copy, with a script stored outside the repository (scratchpad):

  ```bash
  blender -b <assets>/modeling-wip/projects/<game>/<game>.blend -P script.py -- <arguments> 2>&1 | grep -E "^@@|Error|Traceback"
  ```

  In the script, prefix report lines with `@@` so Blender's output can be filtered. Arguments after `--` are in `sys.argv`.

- Run the game scripts with `exec(compile(open(p).read(), p, "exec"), {"__file__": p, "__name__": "x"})`, as below.
- Before `bpy.ops.wm.save_mainfile()`, set `bpy.context.preferences.filepaths.save_version = 0` so no `.blend1` is created.
- The export writes the `.glb` (with their markers), navmeshes and textures straight into the game. Update the components by hand only where the rules above say so, then run `oxfmt` on the touched files and `bun run build` in the game.
- To place objects, mimic `asset(name)` from `ship_tools.py`: link the object from the library (`bpy.data.libraries.load(lib.filepath, link=True, relative=True)`), then copy it.

## Headless execution (agent's cloud workspace)

1. **Install `bpy`** matching the user's Blender version, if not done yet. Read the version through the MCP tool (`bpy.app.version_string`) or from the `.blend` header.

   ```bash
   uv venv --python 3.13 ~/bpyenv && uv pip install --python ~/bpyenv/bin/python bpy==5.3.1
   ```

   Packages only exist for x86_64: the user's ARM machine shell is not suitable.

2. **Rebuild a mirror**: `~/work/<root>/` reproduces the relative paths between `assets/` and `code/`, so `pipeline.json` and the relative links stay valid. Copy into it with `device_stage_files`:
   - the working copies (project, library, library textures);
   - `fire-engine/tools/blender/**` and `<game>/scripts/blender/**`;
   - the game's current outputs, so the export can detect what changes: `.glb`, navmeshes, game textures.

   Keep the returned `mtimeMs`: they are needed to write these files back.

3. **Run Python** with `-I`, from a script that does not shadow a standard module. Open the `.blend` with `bpy.ops.wm.open_mainfile`, then run the game scripts (`exec(compile(open(p).read(), p, "exec"), {"__file__": p, "__name__": "x"})`).
4. **Save** the modified copies with `bpy.ops.wm.save_mainfile()`. Delete the `.blend1` files produced in the mirror.
5. **Send back to the machine** with `device_commit_files`:
   - the working copies into `modeling-wip/`;
   - only the modified outputs (the export report lists them).

   An existing file is only replaced with its `expectedMtimeMs`. Write from `/mnt/user-data/outputs/`.

6. **Check on the machine** (`device_bash`, tools in `$HOME/tscheck`: typescript, oxfmt, oxlint):
   - the code changes made by hand in the game (new nodes read, moved rooms), then `oxfmt` on the touched files, `tsc --noEmit -p tsconfig.json` in the game, `oxlint`;
   - `git status --short` must only show the expected files.

Preview renders (`preview`) happen in the mirror. Look at them, then send them to the user. One preview per visible change is enough.

### Saving tokens

- Only read the READMEs and the scripts' compact reports, never `.glb` files: to check markers, list the node names from the `.glb`'s JSON chunk.
- Never print Blender's output: filter (`grep`) for result and error lines.
- Images are expensive: one preview per visible change, not one per step.

## Procedures

### Driver script (local execution)

Every step below runs the game's scripts through one driver kept in the scratchpad, never in the repository:

```python
# blender -b <project.blend> -P run.py -- <pipeline.json> <role | file.py:function> [save] 2>&1 | grep -E "^@@|Error|Traceback"
import json, os, sys
import bpy

pipeline, target, *rest = sys.argv[sys.argv.index("--") + 1:]
target = json.load(open(pipeline))["scripts"].get(target, target)  # role (export, navmesh…) or file.py:function
file, function = target.split(":")
path = os.path.join(os.path.dirname(os.path.abspath(pipeline)), file)
ns = {"__file__": path, "__name__": "pipeline"}
exec(compile(open(path).read(), path, "exec"), ns)
before = (len(bpy.data.scenes), len(bpy.data.objects), len(bpy.data.meshes))
result = ns[function]()
for line in result if isinstance(result, list) else [result]:
	print("@@", line)
print("@@ datablocks (scenes, objects, meshes):", before, "->", (len(bpy.data.scenes), len(bpy.data.objects), len(bpy.data.meshes)))
if "save" in rest:  # only on a working copy
	bpy.context.preferences.filepaths.save_version = 0  # no .blend1
	bpy.ops.wm.save_mainfile()
```

Roles that take arguments (`preview`: `render_room(room, png)`) or modeling work (the game's text-block tools) need a dedicated script built the same way. The datablock counts must be equal before and after an export: the pipeline leaves no temporary scene, object or mesh.

### Edit the environment (a request in game terms)

The user describes a change seen in the game (enlarge a room, add furniture, open a passage); the agent picks the means.

1. **Prepare**: working copies ([above](#working-copies-modeling-wip)), the user's open Blender, `git status` of the game's code.
2. **Change**, by the simplest path:
   - room, furniture, ship plan: in the project, with the game's tools (text block, e.g. `asset(name)`, `place`, `build_room`), which link assets from the library;
   - new or modified asset: always in the library ([Creating a library asset](#creating-a-library-asset)), then placed in the project. Modifying an asset changes every room and every project that uses it: say so in the report; for a change in one place only, make a variant under a new name;
   - collider, zone sensor or navmesh rule: the game's scripts; file format or markers: `fire_blender` (and `README.md`).
3. **Navmesh**: if walkable surfaces changed, run the `navmesh` role and save. Check every navmesh: a single connected area, faces pointing up, no non-manifold edge. A walkable area at a new height (new deck, mezzanine) first needs a new level: the game's navmesh rules, its export configuration (`levels`, navmesh objects) and the code's navmesh type, then regenerate.
4. **Placed markers**: after any change to a room's layout or shape, check and update its `POI_*` and `ITEM_*` empties (Rules above), and keep 0.55 m free in front of its hiding spots, where the player gets out; after moving a room or a corridor, re-place what the game derives from the surroundings (starship: `place_room_signs()`).
5. **Atlas**: if `palette.png` or `screens.png` changed, run the `atlas` role.
6. **Preview** the touched rooms or scenes (`preview` role) and look at the image: orientation, overlaps, scale. Fix, then re-render.
7. **Save** the working copies, then **export** (below).
8. **Report**, short, in the user's language: what changed, the preview, the game files touched, the checks; the originals are untouched until the user asks for a promotion.

### Export

When the user asks for an export alone ("re-export", "update the game's .glb"), or as the last step of an edit.

1. **Source**: the working copies if they exist, otherwise the originals, read-only (never saved: if the navmesh must be regenerated, go through working copies).
2. `git status` of the game's code: ask before going on if uncommitted changes could be touched.
3. Run the `export` role (navmesh first if walkable surfaces changed). It returns `{"changed": [<path> (<size> Ko)…], "unchanged": <n>}` and only rewrites files whose content changed: `.glb`, navmeshes, game textures.
4. **Code by hand**, only where the Rules say so: a new room, sign, point of interest or item spot (the set of nodes a component reads), or a moved room (`placements_report()` gives the positions). The game's `scripts/blender/README.md` lists what to touch.
5. **Check** in the game: `oxfmt` on the touched source files, `bun run build`, `oxlint`, then `git status --short`, which must only show the expected files. To check a `.glb`'s markers, list the node names from its JSON chunk; never read the file.
6. **Report**: changed files, checks, and that the originals stay untouched.

## Promotion (working copy -> original)

Only when the user explicitly asks. The whole set (project, library, textures and, when it has a working copy, the catalog file) is promoted together so links stay consistent. Only files that differ from their original are copied.

1. Check that each original's current `sha256` equals the one in `.wip.json`. Otherwise stop and explain.
2. Check through the MCP tool that the user's Blender does not have the original open with unsaved changes. Otherwise ask them to save or close it.
3. List the files about to be replaced (those whose copy differs from the original); if the user's request already asked for the promotion, go on without asking again.
4. On the machine, with `cp -p`:
   - original `.blend` -> `<original>.blend1`, the only backup, replaced at each promotion;
   - copy -> original;
   - textures and catalog file: copy -> original, without backup.
5. Update `.wip.json` with the originals' new state. The copies stay in place and become the starting point for what follows.
6. Check that the promoted project opens headless and finds its linked library (`bpy.data.libraries`, no missing data).
7. If the original is open in Blender, ask the user to reload it (File > Revert).
