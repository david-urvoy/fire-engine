# @david-urvoy/fire-engine

3D game engine for React Three Fiber: entities and characters, physics (Rapier), navigation (Yuka navmesh, zones, points of interest), dialogues, quests, items, mini-games, camera, controls, UI and persistence (Dexie).

```bash
bun install          # from the monorepo root
bun run compile      # dist/ (consumed by games through package.json#exports)
bun run dev          # compile in watch mode
./node_modules/.bin/vitest run
```

- Architecture, domains and conventions: [AGENTS.md](AGENTS.md).
- Blender pipeline (environments exported as .glb + R3F code): [tools/blender/README.md](tools/blender/README.md).
