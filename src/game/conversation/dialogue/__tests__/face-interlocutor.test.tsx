import { act, createRoot } from '@react-three/fiber'
import { Vector3, type WebGLRenderer } from 'three'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { EntityControlsManager } from '../../../entity/controls/entity-controls.manager'
import { EntityControls } from '../../../entity/controls/entity-controls.model'
import { EntityProvider } from '../../../entity/entity.context'
import { EntityManager } from '../../../entity/entity.manager'
import { Entity } from '../../../entity/entity.model'
import { TURN_SPEED } from '../../../game.constants'
import { GameContext, type GameContextValue } from '../../../game.context'
import { game } from '../../../game.store'
import { createDialogue } from '../dialogue.model'
import { dialogueStore } from '../dialogue.store'
import { FaceInterlocutor } from '../face-interlocutor'

const positions = {
	player: [0, 0, -5],
	mother: [0, 0, 0],
	father: [5, 0, 0],
	aunt: [0, 0, 5],
} satisfies Record<string, [number, number, number]>
type Id = keyof typeof positions

describe('FaceInterlocutor', () => {
	let root: ReturnType<typeof createRoot>
	let characters: EntityControls[]

	beforeEach(async () => {
		vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
		vi.stubGlobal('Temporal', { Now: { instant: () => ({ epochMilliseconds: 0 }) } })
		game.controlledCharacter = 'player'

		const entityManager = new EntityManager()
		characters = Object.entries(positions).map(
			([id, initialPosition]) =>
				new EntityControls(entityManager.add(new Entity({ id, initialPosition, runtime: {} }))),
		)
		const context = {
			entityManager,
			controlsManager: new EntityControlsManager(),
		} as GameContextValue

		root = createRoot({ style: {} } as unknown as HTMLCanvasElement)
		await root.configure({
			frameloop: 'never',
			size: { width: 1, height: 1, top: 0, left: 0 },
			gl: {
				render() {},
				setPixelRatio() {},
				setSize() {},
				xr: { addEventListener() {}, removeEventListener() {} },
			} as unknown as WebGLRenderer,
		})
		await act(async () => {
			root.render(
				<GameContext.Provider value={context}>
					{characters.map((controls) => (
						<EntityProvider
							key={controls.id}
							entity={controls.entity}
							controls={controls}
							setRuntime={() => {}}
						>
							<FaceInterlocutor />
						</EntityProvider>
					))}
				</GameContext.Provider>,
			)
		})
	})

	afterEach(async () => {
		dialogueStore.active = undefined
		dialogueStore.all.splice(0)
		game.controlledCharacter = ''
		await act(async () => root.unmount())
		vi.unstubAllGlobals()
	})

	function startDialogue(participants: Id[], isNpcOnly: boolean) {
		createDialogue({
			id: 'greeting',
			participants: participants.map((id) => ({ id })),
			entryNodeId: 'start',
			nodes: { start: { lines: [{ speakerId: 'mother', text: 'Hello' }] } },
			isNpcOnly,
		})
		characters.forEach((controls) => controls.step(Math.PI / TURN_SPEED))
	}

	function facing(id: Id) {
		const { rotation } = characters.find((controls) => controls.id === id)!.entity
		return new Vector3(0, 0, 1).applyQuaternion(rotation)
	}

	it('should turn the character towards the player who talks to it', () => {
		startDialogue(['mother'], false)

		expect(facing('mother').z).toBeCloseTo(-1)
		expect(facing('father').z).toBeCloseTo(1)
	})

	it('should turn talking npcs towards each other', () => {
		startDialogue(['mother', 'father'], true)

		expect(facing('mother').x).toBeCloseTo(1)
		expect(facing('father').x).toBeCloseTo(-1)
		expect(facing('aunt').z).toBeCloseTo(1)
	})
})
