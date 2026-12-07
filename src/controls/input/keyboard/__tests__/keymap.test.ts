import { describe, expect, it } from 'vitest'

import { Keymap, mapCodesToActions, type KeymapDefinition } from '../keymap'

const azerty: KeymapDefinition = {
	...Keymap,
	movement: {
		...Keymap.movement,
		up: ['ArrowUp', 'KeyZ'],
		left: ['ArrowLeft', 'KeyQ'],
	},
}

describe('mapCodesToActions', () => {
	it('should bind every code of the default keymap to its action', () => {
		const bindings = mapCodesToActions(Keymap)

		expect(bindings['KeyW']).toEqual({ action: 'up', category: 'movement' })
		expect(bindings['ArrowUp']).toEqual({ action: 'up', category: 'movement' })
		expect(bindings['KeyP']).toEqual({ action: 'pause', category: 'uiCommand' })
		expect(bindings['Space']).toEqual({ action: 'nextDialogue', category: 'dialogue' })
	})

	it('should follow a rebound keymap', () => {
		const bindings = mapCodesToActions(azerty)

		expect(bindings['KeyZ']).toEqual({ action: 'up', category: 'movement' })
		expect(bindings['KeyQ']).toEqual({ action: 'left', category: 'movement' })
		expect(bindings['KeyW']).toBeUndefined()
		expect(bindings['KeyA']).toBeUndefined()
		expect(bindings['KeyP']).toEqual({ action: 'pause', category: 'uiCommand' })
	})
})
