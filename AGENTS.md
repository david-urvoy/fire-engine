# AGENTS – fire-engine

Reusable game engine, published as `@david-urvoy/fire-engine` (GitHub Packages). React 19 + React Three Fiber + Rapier (physics) + Yuka (navmesh) + Valtio (state) + Dexie (IndexedDB persistence). No game-specific logic.

- `src/`: browser runtime, single entry point `src/index.ts` (one barrel per domain).
- `tools/blender/`: Python Blender pipeline (see [tools/blender/AGENTS.md](tools/blender/AGENTS.md) and [README.md](tools/blender/README.md)), unrelated to the bundle.
- `assets/`: copied to `dist/assets/` on compile.
- `package.json#exports` also declares `./tools` -> `dist/tools/index.js`, which does not exist (there is no TS code in `tools/`): dead export.

## Commands

- `bun run compile`: `tsc --build` -> `dist/` + copy of `*.glsl|vert|frag` and `assets/`. **Required for starship to see a change** (it consumes `dist/`).
- `bun run dev`: same, in watch mode.
- `bun run compile:check`: `tsc` only.
- Tests: `./node_modules/.bin/vitest run` (vitest resolves `@david-urvoy/fire-engine` to `src/`). Tests live in `**/__tests__/*.test.ts(x)`: closest navmesh region, POI registry, replanning and roaming, view clamping, player view, hidden view, keymap, game store, dialogue model and DSL, order of the dialogue options, avoidance, entity controls, systems, jetpack, hiding (store, spots of a `.glb`), damping, mini-games, reach of the clicks and of the reticle's label (`Visual` mounted in a React Three Fiber root without WebGL), and walking, flying and standing on moving ground under any gravity in a real Rapier world without React (`physics/__tests__/`), landing distance.

## Publishing

Every push to `develop` publishes `<version>.<workflow run number>` (e.g. `0.1.0-alpha.57`) to GitHub Packages. The workflow adds the number, to alphas only: never write it in `package.json`. Only the 20 latest alphas are kept, so a game may pin one only temporarily.

Change the version by hand for stable milestones only: `0.1.0` (publishable once: the next push fails until the version changes), then `0.2.0-alpha`, which also requires updating the range in `starship/package.json` (`^0.1.0-alpha` does not cover it).

## Runtime model

Expected mounting on the game side (see `starship/src/game.tsx`):

```
<GameProvider database>             context: EntityManager, EntityControlsManager, Dexie database
  QuestsProvider > NavMeshProvider > NavigationProvider > DialogueProvider
  <Canvas> <MaterialProvider> <GameLoopProvider>   loop: useFrame -> GameLoopSystem.step(delta)
      <Physics> (Rapier) … world, characters, quests
      <Camera/> <Hud/> <Inventory/> …
  <Interface/>                      DOM UI: pause, mini-game, info, reticle, dialogue, debug
  <Controls/>                       keyboard / gamepad
```

- **Global store** `game` (`game/game.store.ts`, Valtio): aggregates the domain stores (`interface`, `camera`, `pointer`, `dialogue`, `hiding`, `narrative`, `audio`, `debug`, `tweaks`, `responsive`), plus `controlledCharacter`, `isPaused` (pause menu or blocking mini-game) and `uiMode`.
- **Loop** `GameLoopSystem`: `gravity` -> `controls` -> `physic` -> `dialogue`, delta capped at `MAX_FRAME_DELTA`, suspended while `game.isPaused`.
- **Events**: `eventBus` (`game/game.events.ts`) typed by `DefaultEventMap` = `character_interacted`, `item_collected`, `clear_inventory` + dialogue, quest and mini-game events. `on()` returns the unsubscribe function. `character_interacted` and `item_collected` are only emitted while the pointer is locked.
- **Persistence**: `createDatabase({ name, version, stores })` (Dexie). Tables the engine expects: `items` (`id, collectedAt`), `quests` (`id, status`); read through `useLiveQuery` hooks.
- **Entities**: `<Entity id name position size>` registers an `Entity` model and its `EntityControls` (path following, avoidance); `useEntity()` exposes them to children. `name`, `position` and `size` are only read on mount. `name` is what the player reads (label of the aimed thing, speaker of a dialogue): a character's first name, an item's `name`, the id by default. `entity.size` (`height`, `radius`) is a point by default, as for items, whose collider comes from their mesh.
- **Gravity** has a direction: each frame, an entity takes the acceleration of the strongest field it is in (`GravityBox`, `GravitySphere`, which follow their parent when it moves; fields never add up), otherwise the ambient one (Earth's by default, `AmbientGravity` to change it). `entity.gravity` is that acceleration, `entity.up` its opposite direction, kept as is while `entity.isWeightless`. Anything that depends on the vertical uses `entity.up`, never the Y axis: movement (steering in the plane orthogonal to `up`), slopes, body orientation, view. The body itself is upright along `up` only while `entity.isStanding`: a flying one keeps its orientation until just before landing, at the landing distance of its field (from its center to the ground below): proportional to `surfaceAcceleration` for a `GravitySphere` (3 m for 5 m/s², `landingDistanceOn`), `LANDING_DISTANCE` (1.5 m) everywhere else, which is also the minimum, since the body needs half its height to turn.
- **Flight**: while `entity.physic.isFlying`, `ControlSystem` skips the entity, which keeps its momentum, changed only by gravity and by the obstacles blocking it (`CharacterMotor`: Rapier's character controller computes a movement and knows nothing of `entity.velocity`).
- **Dialogue**: the participants of any dialogue, with the player or between NPCs (`dialogueStore.isTalking`), stand still until it ends: `EntityControls.canMove` holds their path, or the one they are given meanwhile, and they walk it afterwards. When it starts, `FaceInterlocutor` (mounted by `Character`) turns each of them on the spot (`EntityControls.face`, at the constant `TURN_SPEED`) towards the player, or towards the other participant between NPCs.
- **Moving ground**: `CharacterMotor` carries a character standing on a moving body, which keeps its place and its heading on it; `entity.velocity` stays relative to that ground. The body must be `dynamic` (to float undisturbed: no `gravityScale`, and a `density` high enough not to be spun by the steps of the characters): on a `kinematic` one, Rapier's character controller adds its own motion and blocks the walk on faceted meshes.
- **Jetpack**: not a system but a component (`JetpackModel`, stepped by its own `useFrame`), for the player only since it reads their controls. An entity wearing one is either walking (`EntityControls`, as usual) or flying: weightless, off the ground, or thrust stronger than gravity. Flying, its momentum is also changed by the thrust and the brake. The thrust follows the view, except while `entity.isStanding`, near the ground, where it follows the upright body (so that the player takes off while looking at the ground). While flying, its `RollControls` roll the camera.
- **First-person view**: `PlayerView` (`camera/view/player-view.model.ts`), driven by `MouseControls` or `TouchControls`, measures yaw and pitch against the player's body (`entity.rotation`, upright along `entity.up`) and turns that body with the view. While flying, the view turns freely around its own axes and ignores the body, which does not follow it either (the capsule would turn into the hull it brushes) until just before landing; the horizon levels out on landing. Never read yaw or pitch from the camera's Euler angles.
- **Characters**: `<Character character height>` (`height` of the 3D model, 1.8 m by default: it sets `entity.size`, hence the capsule, the eyes and the center of the body) = `Entity` + `KinematicMotor` (capsule) + clickable `Visual` (emits `character_interacted`) + `Gravity` + `Obstacle`. The player adds `<Controllable/>` (keyboard/gamepad movement, camera, hiding).

## Domains (`src/`) and main public exports

- **`3d`**: `Visual` (clickable group: `interactable`, `interactionDistance`, measured from the camera like the reticle's label, which always shows up to `INTERACTION_MAX_DISTANCE`), `MaterialProvider` / `useTextureMaterial` (shared palette texture), lights (`PointLight`, `AmbientLight`, `StarLight`), `Grid`, `Bark` (3D speech bubble), `MergedGeometries`, `Adjustable`, `useSkinnedMeshGLTF`.
- **`ai`** (navigation):
  - `NavMeshProvider` / `useLoadNavMesh(url)`: navmesh .glb loaded by Yuka, one active at a time. A path may start or end off the navmesh: it then goes through the region with the closest side (`NavMesh`, `navmesh.model.ts`; Yuka's own compares the centers and may pick one behind a wall).
  - `Zone` (registers a zone and provides `ZoneContext`; read it with `useZone()` -> `{ id, characters }`, `characters` being a Valtio set of the character ids inside) and `ZoneSensor` (sensor collider placed inside a `Zone`; updates `characters` and logs `<character> entered/left <zone>`, the character id comes from the rigid body's `userData.id` set by `Character`).
  - `usePlayerInZone()`: whether the controlled character (`game.controlledCharacter`) is inside the enclosing `Zone`.
  - `PointOfInterest`: position **local to its parent**, converted to world space on mount; registered in the enclosing `Zone` unless a `zone` prop is given; in debug mode, a `2 * radius` square just above the navmesh marks it. `PointOfInterestNavigation` (`zone`, `pointOfInterest`; finds its path again every `REPATH_INTERVAL`, since avoiding or bumping into another character leads off the first one), `PointOfInterestRoam` (`zones`, `interval`: randomly visits the free POIs of these zones, a zone drawn first, then one of its points, and stays there for `interval` ms before leaving; blocked for that long on its way, it goes elsewhere; the zones must lie on the active navmesh), `PointOfInterestSpawn` (`zone`, `pointOfInterest`: places its entity on the point at mount, the entity staying disabled until the point is registered).
  - `NavigationRegister` / `ZoneId`: zone ids are `string` unless the game augments the interface once (`declare module '@david-urvoy/fire-engine' { interface NavigationRegister { zone: … } }`); every zone id of the API (`Zone`, `useZone`, POIs, registry) then takes that type.
  - `PointOfInterestRegistry`: zones -> POIs, occupations.
- **`animation`**: `CharacterAnimation`, `useBindAnimations`.
- **`audio`**: `BackgroundAudio`, `PositionalAudio`, `AudioControls`, `audioStore`.
- **`camera`**: `Camera` (first-person view or `OrbitControls` depending on `game.camera.type`), `CameraTracking`, `CameraTweak`, `HorizontalFov`. Internal: pointer lock (`pointer`), views, X-ray.
- **`controls`**: `Controls`, `KeyboardControls`, `useKeyboard`, keymap (`Keymap`, `mapCodesToActions`: a key may trigger several actions, e.g. Space advances a dialogue and thrusts up; category `flight` = Space / left Shift up and down, Q / E roll, F brake), `useKeyLabel()` (what to display for a key code: `KeyW` is "Z" on an AZERTY keyboard; Firefox and Safari do not tell the layout, the QWERTY letter is shown), touch gamepad (`Gamepad`, `useJoystick`, `useActionPad`, `gamepad`), `Controllable`, `Jetpack` (mount it inside the player's `Character` to equip it), `useEnableFullscreen`.
- **`game`**:
  - core: `GameProvider`, `game`, `eventBus`, constants (`game.constants.ts`), `Entity`, `Character`, `CharacterType`, `useCharacter`, `GameLoopProvider`;
  - conversation: DSL `createDialogueBuilder<CharacterId>()` -> `DialogueDefinition` (an option's `color`: `cyan` by default, `pink` or `green`; the option a quest adds to a dialogue is `green` by default), `<Dialogues resolver>` (starts a dialogue when the character is clicked), `dialogueStore`, `DialogueSystem`, barks;
  - quests: `<Quest id name definition autostart>` (a `definition` extends dialogues), `useQuest`; start/complete with `eventBus.emit('start_quest')` / `eventBus.emit('complete_quest')`;
  - items: `Item.Fixed`, `Item.Kinematic`, `Item.Dynamic`, `Items.useIsCollected`, `Inventory`;
  - hiding: `HidingSpot` (hides the player inside its entity; viewpoint, exit and yaw are local to that entity; on entering, the camera turns to the center of that yaw, then stays within its `halfRange` on each side), `hidingStore`.
- **`gltf`**: components that read the markers of a `.glb` exported from Blender (see `tools/blender/README.md`, "Markers"): `<GLTFColliders nodes>` (one `CuboidCollider` per `COL_*` box), `<GLTFZoneSensor nodes>` (`ZoneSensor` over the `ZONE_SENSOR` box, inside a `Zone`), `<GLTFPointsOfInterest nodes names>` (one `PointOfInterest` per id of `names` on its `POI_<id>` marker, radius from its `radius` extra, inside a `Zone`), `<GLTFHidingSpots nodes>` (one `HidingSpot` per `HIDING_*` box, inside a `Zone`: the player looks out and leaves through the front of the box, at 3/4 of its height; its `label` extra is the displayed name; mounted only while the player is in the zone, so that no spot is within reach through a wall), `<GLTFGravityBoxes nodes prefix acceleration>` (one `GravityBox` per `GRAVITY_*` box). `prefix` (also on `GLTFColliders`) restricts to some markers. Internal: `gltfCuboid(node)` (props of a box marker: position, rotation, half sizes in its scale). `physics` and `navigation` know nothing of glTF.
- **`lib`**: `EventBus`, `createDatabase`, `useFlag`, `useWindowFocus`, `dampingFactor`, types (`GroupProps` = `<group>` props without `id`, `Vec3`…), `LAYERS`, shadcn design system (`#design/*`, aliases in `package.json#imports`).
- **`physics`**: `KinematicMotor`, `Gravity` (subjects its entity to gravity), the gravity fields `AmbientGravity`, `GravityBox`, `GravitySphere` (full strength up to `radius`, then fading with the square of the distance, cut off beyond `range`). Internal: `PhysicBody`, `CharacterMotor` (the only one moving the Rapier body of a character), `GravitySystem`, `PhysicSystem`.
- **`settings`**: `settings`, `isDev`.
- **`time`**: `gameTime` / `useGameTime`, `GameTimeControls`, periods of the day.
- **`ui`**: `Interface` (hosts `PauseMenu`, `MiniGameHost`, `InfoPanel`, `Reticle`, `DialogueBox`, debug), `Panel` and `PanelLabel` (see the looks below), `Hud`, `HudMarker` (on-screen name and distance of a far place, or of its surface with a `radius`, hidden when close), `PlayerMenu` (inventory, quests), `Tweaks` (leva), `WindowVisibility`. Mini-games: `defineMiniGame({ component, title, pauseGame, dismissible })`, then `defineMiniGames({ … }).open(id, config)`, which resolves to `{ status: 'success' or 'failure', result }` or `{ status: 'aborted' }`.
  - Looks: what the character sees is light emitted by a device (cyan, monospace, glow, scan lines, corner brackets), either laid over the view (`Panel`: the hiding hint, the game's own HUD; lighter for the names of things: a fading band between two lines for the aimed one, plain text for `HudMarker`) or a full screen (`Terminal`, internal: player menu, mini-games). The pause menu speaks to the player, outside the fiction, so no device shows it: the image freezes (gray, frosted edges) behind plain white text, without frame nor glow. No device shows voices either: a dialogue line is a dark band fading to the right at the bottom of the screen (sans serif, amber accent), which hides the reticle label. The choices below it are the player's actions, hence in the look of the devices, in the `color` of each option and sorted by it: green, pink, then cyan (in the order they are written within a color).

## Conventions

- Suffixes: `*.store.ts` (Valtio proxy), `*.context.tsx` (Provider + hook that throws outside the Provider), `*.system.ts` (loop step), `*.manager.ts` (registry), `*.model.ts`, `*.types.ts`, `*.events.ts` (event types merged into `DefaultEventMap`).
- New public export: add it to the domain barrel, which `src/index.ts` re-exports.
- tsconfig is stricter than starship's: `noUncheckedIndexedAccess`, `verbatimModuleSyntax` (type imports as `import type`), `noImplicitOverride`.
- Peer dependencies (React, three, R3F, drei, rapier, valtio…) are provided by the game.
