import { describe, expect, it } from 'vitest'

import { Keymap, mapCodesToActions, type KeymapDefinition } from '../keymap'

const azerty: KeymapDefinition = {
	...Keymap,
	movement: {
		...Keymap.movement,
		up: ['ArrowUp', 'KeyZ'],
		left: ['ArrowLeft', 'KeyQ'],
	},
	flight: { ...Keymap.flight, rollLeft: ['KeyA'] },
}

describe('mapCodesToActions', () => {
	it('should bind every code of the default keymap to its action', () => {
		const bindings = mapCodesToActions(Keymap)

		expect(bindings['KeyW']).toMatchObject([{ action: 'up', category: 'movement' }])
		expect(bindings['ArrowUp']).toMatchObject([{ action: 'up', category: 'movement' }])
		expect(bindings['KeyP']).toMatchObject([{ action: 'pause', category: 'uiCommand' }])
		expect(bindings['Space']).toMatchObject([
			{ action: 'thrustUp', category: 'flight' },
			{ action: 'nextDialogue', category: 'dialogue' },
		])
	})

	it('should keep every action of a shared key', () => {
		const bindings = mapCodesToActions({
			...Keymap,
			action: { ...Keymap.action, interact: ['Enter'] },
			dialogue: { nextDialogue: ['Enter'] },
		})

		expect(bindings['Enter']).toMatchObject([
			{ action: 'interact', category: 'action' },
			{ action: 'nextDialogue', category: 'dialogue' },
		])
	})

	it('should follow a rebound keymap', () => {
		const bindings = mapCodesToActions(azerty)

		expect(bindings['KeyZ']).toMatchObject([{ action: 'up', category: 'movement' }])
		expect(bindings['KeyQ']).toMatchObject([{ action: 'left', category: 'movement' }])
		expect(bindings['KeyW']).toBeUndefined()
		expect(bindings['KeyA']).toMatchObject([{ action: 'rollLeft', category: 'flight' }])
		expect(bindings['KeyP']).toMatchObject([{ action: 'pause', category: 'uiCommand' }])
	})
})
