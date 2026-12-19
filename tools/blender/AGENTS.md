# AGENTS – working on the games' Blender files

How an agent (Claude) edits, exports and promotes the Blender files described in `README.md`. Nothing here depends on a game name: everything comes from the game's `pipeline.json`.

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
  - outputs: `.glb`, navmeshes, game textures, the reference code folder (starship: `.generated/ship-interior/`, git-ignored);
  - pipeline: `fire-engine/tools/blender/**` and `<game>/scripts/blender/**`.
- **The game's code is written by hand and the export never writes into it** (starship: `src/three/world/models/environment/ship-interior/`, one React component per room type). The export writes a reference version of that code outside the sources. After an export whose report lists changed reference files, format the reference, `diff -r` it against the game's code, and edit the game's components by hand, **only where needed**, after reading them: never copy reference files over the game's code, never rewrite a component wholesale. Before any export, check `git status` of the game's code and ask if it has uncommitted changes the update could touch. Update the relevant README in the same pass. Never commit.
- Follow the modeling conventions:
  - single palette on the atlas, low poly, flat shading, origin on the floor, wall-mounted objects facing −Y;
  - every new asset goes into `assets-kit.blend` (scene `Assets`, in its category's row), is marked as an asset, filed in a catalog and given a preview;
  - projects only use copies of assets whose data is linked from the library (the project's `asset(name)` tool);
  - update the navmesh as soon as walkable surfaces change.

## Working copies (`modeling-wip/`)

`modeling-wip/.wip.json` records the state of the originals when each copy was created:

```json
{
	"library/assets-kit.blend": { "sha256": "…", "mtime": 0 },
	"projects/<game>/<game>.blend": { "sha256": "…", "mtime": 0 }
}
```

**At the start of a task**: the project links to the library through a relative path, so the working copies always form a complete set: the game project, the library and its textures. The library's catalog file (`library/blender_assets.cats.txt`) joins the set, copied and recorded the same way, as soon as a task adds a catalog: never edit the original.

1. **No copy**: copy these originals into `modeling-wip/` on the user's machine (`cp -p`), then record their `sha256` in `.wip.json`.
2. **Copies exist and the originals are unchanged** (same `sha256`): keep working on the copies.
3. **An original changed since its copy was created**: warn the user and ask whether to restart from the originals (losing the copies) or keep working on the copies.

If the user's Blender is open (Blender MCP tool), check which file is open. If it is a working copy, ask them to close it or stop editing it during the task; otherwise one would overwrite the other.

## Local execution (agent running on the user's machine)

When the agent runs directly on the Mac (Claude Code), no mirror and no `bpy` are needed: Blender 5.3.1 is installed (`/opt/homebrew/bin/blender`).

- Run Blender headless on the working copy, with a script stored outside the repository (scratchpad):

  ```bash
  blender -b <assets>/modeling-wip/projects/<game>/<game>.blend -P script.py -- <arguments> 2>&1 | grep -E "^@@|Error|Traceback"
  ```

  In the script, prefix report lines with `@@` so Blender's output can be filtered. Arguments after `--` are in `sys.argv`.

- Run the game scripts with `exec(compile(open(p).read(), p, "exec"), {"__file__": p, "__name__": "x"})`, as below.
- Before `bpy.ops.wm.save_mainfile()`, set `bpy.context.preferences.filepaths.save_version = 0` so no `.blend1` is created.
- The export writes the `.glb`, navmeshes and textures straight into the game, and the reference code into its git-ignored folder. Carry over the code changes by hand (see the rules above), then run `oxfmt` on the touched files and `bun run build` in the game.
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
   - the game's current outputs, so the export can detect what changes: `.glb`, navmeshes, game textures, the reference code folder with its `.generated.json`.

   Keep the returned `mtimeMs`: they are needed to write these files back.

3. **Run Python** with `-I`, from a script that does not shadow a standard module. Open the `.blend` with `bpy.ops.wm.open_mainfile`, then run the game scripts (`exec(compile(open(p).read(), p, "exec"), {"__file__": p, "__name__": "x"})`).
4. **Save** the modified copies with `bpy.ops.wm.save_mainfile()`. Delete the `.blend1` files produced in the mirror.
5. **Send back to the machine** with `device_commit_files`:
   - the working copies into `modeling-wip/`;
   - only the modified outputs (the export report lists them).

   An existing file is only replaced with its `expectedMtimeMs`. Write from `/mnt/user-data/outputs/`.

6. **Check on the machine** (`device_bash`, tools in `$HOME/tscheck`: typescript, oxfmt, oxlint):
   - the code changes carried over by hand into the game (from the reference diff), then `oxfmt` on the touched files, `tsc --noEmit -p tsconfig.json` in the game, `oxlint`;
   - `git status --short` must only show the expected files.

Preview renders (`preview`) happen in the mirror. Look at them, then send them to the user. One preview per visible change is enough.

### Saving tokens

- Only read the READMEs and the scripts' compact reports, never `.glb` files or whole reference files: read the reference diff.
- Never print Blender's output: filter (`grep`) for result and error lines.
- Images are expensive: one preview per visible change, not one per step.

## Promotion (working copy -> original)

Only when the user explicitly asks. The whole set (project, library, textures and, when it has a working copy, the catalog file) is promoted together so links stay consistent. Only files that differ from their original are copied.

1. Check that each original's current `sha256` equals the one in `.wip.json`. Otherwise stop and explain.
2. Check through the MCP tool that the user's Blender does not have the original open with unsaved changes. Otherwise ask them to save or close it.
3. On the machine, with `cp`:
   - original -> `<original>.blend1`, the only backup, replaced at each promotion;
   - copy -> original;
   - do the same for the library's textures.
4. Update `.wip.json` with the original's new state. The copy stays in place and becomes the starting point for what follows.
5. If the original is open in Blender, ask the user to reload it (File > Revert).
