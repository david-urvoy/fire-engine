import { act, createRoot, events, extend, type RootStore } from '@react-three/fiber'
import { Group, Mesh, SphereGeometry, Vector3, type WebGLRenderer } from 'three'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { EntityControlsManager } from '../../../game/entity/controls/entity-controls.manager'
import { EntityControls } from '../../../game/entity/controls/entity-controls.model'
import { EntityProvider } from '../../../game/entity/entity.context'
import { EntityManager } from '../../../game/entity/entity.manager'
import { Entity } from '../../../game/entity/entity.model'
import { INTERACTION_MAX_DISTANCE } from '../../../game/game.constants'
import { GameContext, type GameContextValue } from '../../../game/game.context'
import { game } from '../../../game/game.store'
import { useReticleInteraction } from '../../../ui/hud/reticle'
import { Visual } from '../visual'

extend({ Group, Mesh, SphereGeometry })

const EYES = new Vector3(0, 1.62, 0)
const SCREEN = { width: 100, height: 100, top: 0, left: 0 }
const SCREEN_CENTER = { offsetX: 50, offsetY: 50 }
const TARGET_RADIUS = 0.01

const targets = {
	face: new Vector3(0, 0, -1),
	waist: new Vector3(0, -0.4, -1),
	floor: new Vector3(0, -1.5, -1),
}

function Reticle() {
	useReticleInteraction()
	return null
}

describe('Visual', () => {
	const onClick = vi.fn()
	let root: ReturnType<typeof createRoot>

	beforeEach(() => {
		vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
		onClick.mockClear()
		game.interactable.clear()
		root = createRoot({
			style: {},
			addEventListener() {},
			removeEventListener() {},
		} as unknown as HTMLCanvasElement)
	})

	afterEach(async () => {
		await act(async () => root.unmount())
		vi.unstubAllGlobals()
	})

	async function aimAt(direction: Vector3, distance: number) {
		const entityManager = new EntityManager()
		const target = entityManager.add(
			new Entity({ id: 'target', runtime: { object3D: null, rigidBody: null, animations: null } }),
		)
		const position = EYES.clone().addScaledVector(
			direction.clone().normalize(),
			distance + TARGET_RADIUS,
		)
		const gameContext = {
			entityManager,
			controlsManager: new EntityControlsManager(),
		} as GameContextValue

		await root.configure({
			events,
			frameloop: 'never',
			size: SCREEN,
			gl: {
				render() {},
				setPixelRatio() {},
				setSize() {},
				xr: { addEventListener() {}, removeEventListener() {} },
			} as unknown as WebGLRenderer,
			onCreated: ({ camera }) => {
				camera.position.copy(EYES)
				camera.lookAt(position)
				camera.updateMatrixWorld()
			},
		})

		let store!: RootStore
		await act(async () => {
			store = root.render(
				<GameContext.Provider value={gameContext}>
					<Reticle />
					<EntityProvider
						entity={target}
						controls={new EntityControls(target)}
						setRuntime={() => {}}
					>
						<Visual interactable onClick={onClick}>
							<mesh position={position}>
								<sphereGeometry args={[TARGET_RADIUS]} />
							</mesh>
						</Visual>
					</EntityProvider>
				</GameContext.Provider>,
			)
		})
		store.getState().scene.updateMatrixWorld()
		await act(async () => store.getState().advance(0))
		return store
	}

	function click(store: RootStore) {
		const { handlers } = store.getState().events
		const event = { ...SCREEN_CENTER, target: {} } as unknown as PointerEvent
		handlers?.onPointerDown(event)
		handlers?.onClick(event)
	}

	it.each(Object.entries(targets))(
		'should be clickable as far as labeled: %s',
		async (_, direction) => {
			const store = await aimAt(direction, INTERACTION_MAX_DISTANCE - 0.05)
			click(store)

			expect(game.interactable.active).toBe('target')
			expect(onClick).toHaveBeenCalledOnce()
		},
	)

	it.each(Object.entries(targets))(
		'should ignore clicks out of reach: %s',
		async (_, direction) => {
			const store = await aimAt(direction, INTERACTION_MAX_DISTANCE + 0.05)
			click(store)

			expect(game.interactable.active).toBe('')
			expect(onClick).not.toHaveBeenCalled()
		},
	)
})
