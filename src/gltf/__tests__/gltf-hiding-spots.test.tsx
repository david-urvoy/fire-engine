import { act, createRoot, events, extend, type RootStore } from '@react-three/fiber'
import { BoxGeometry, Group, Mesh, Object3D, Vector3, type WebGLRenderer } from 'three'
import { proxySet } from 'valtio/utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ZoneContext } from '../../ai/navigation/zone/zone.context'
import { EntityControlsManager } from '../../game/entity/controls/entity-controls.manager'
import { EntityManager } from '../../game/entity/entity.manager'
import { GameContext, type GameContextValue } from '../../game/game.context'
import { game } from '../../game/game.store'
import { hidingStore } from '../../game/hiding/hiding.store'
import { GameLoopProvider } from '../../game/system/game-loop.context'
import { useReticleInteraction } from '../../ui/hud/reticle'
import { GLTFHidingSpots } from '../gltf-hiding-spots'

extend({ BoxGeometry, Group, Mesh })

const SCREEN = { width: 100, height: 100, top: 0, left: 0 }
const SCREEN_CENTER = { offsetX: 50, offsetY: 50 }
const PLAYER = 'player'
const ROOM = { position: [10, 0, 0], yaw: Math.PI / 2 } as const

function wardrobe() {
	const marker = new Object3D()
	marker.position.set(0, 1, -2)
	marker.scale.set(0.5, 1, 0.3)
	marker.userData.label = 'Wardrobe'
	return marker
}

function Reticle() {
	useReticleInteraction()
	return null
}

describe('GLTFHidingSpots', () => {
	let root: ReturnType<typeof createRoot>

	beforeEach(() => {
		vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
		game.controlledCharacter = PLAYER
		game.interactable.clear()
		root = createRoot({
			style: {},
			addEventListener() {},
			removeEventListener() {},
		} as unknown as HTMLCanvasElement)
	})

	afterEach(async () => {
		await act(async () => root.unmount())
		hidingStore.leave()
		game.controlledCharacter = ''
		vi.unstubAllGlobals()
	})

	async function aimAtWardrobe({ characters }: { characters: string[] }) {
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
				camera.position.set(9, 1.5, 0)
				camera.lookAt(8, 1.5, 0)
				camera.updateMatrixWorld()
			},
		})

		const gameContext = {
			entityManager: new EntityManager(),
			controlsManager: new EntityControlsManager(),
		} as GameContextValue

		let store!: RootStore
		await act(async () => {
			store = root.render(
				<GameContext.Provider value={gameContext}>
					<GameLoopProvider>
						<Reticle />
						<ZoneContext.Provider value={{ id: 'bedroom', characters: proxySet(characters) }}>
							<group position={ROOM.position} rotation-y={ROOM.yaw}>
								<GLTFHidingSpots nodes={{ HIDING_1: wardrobe(), COL_wardrobe_1: wardrobe() }} />
							</group>
						</ZoneContext.Provider>
					</GameLoopProvider>
				</GameContext.Provider>,
			)
		})
		store.getState().scene.updateMatrixWorld()
		await act(async () => store.getState().advance(0))
		return store
	}

	async function click(store: RootStore) {
		const { handlers } = store.getState().events
		const event = { ...SCREEN_CENTER, target: {} } as unknown as PointerEvent
		await act(async () => {
			handlers?.onPointerDown(event)
			handlers?.onClick(event)
		})
	}

	it('should name the spot after its marker', async () => {
		await aimAtWardrobe({ characters: [PLAYER] })

		expect(game.interactable.active).toBe('Wardrobe')
	})

	it('should hide the player behind the front of the marker, wherever the room is', async () => {
		await click(await aimAtWardrobe({ characters: [PLAYER] }))

		const { spot } = hidingStore
		expect(spot?.id).toBe('bedroom/HIDING_1')

		const [x, y, z] = spot!.viewpoint
		expect(x).toBeCloseTo(8.3)
		expect(y).toBeCloseTo(1.5)
		expect(z).toBeCloseTo(0)

		const front = new Vector3(0, 0, -1).applyAxisAngle(new Vector3(0, 1, 0), spot!.view.yaw.center)
		expect(front.x).toBeCloseTo(1)
		expect(front.z).toBeCloseTo(0)
	})

	it('should let the player out on the floor in front of the marker', async () => {
		await click(await aimAtWardrobe({ characters: [PLAYER] }))

		const [x, y, z] = hidingStore.spot!.exit
		expect(x).toBeGreaterThan(8.3 + 0.25)
		expect(x).toBeLessThan(8.3 + 0.5)
		expect(y).toBeCloseTo(0)
		expect(z).toBeCloseTo(0)
	})

	it('should be out of reach from another room', async () => {
		await click(await aimAtWardrobe({ characters: [] }))

		expect(game.interactable.active).toBe('')
		expect(hidingStore.spot).toBeNull()
	})
})
