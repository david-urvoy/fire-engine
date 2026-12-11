import { afterEach, describe, expect, it } from 'vitest'

import { game } from '../../game.store'
import { hidingStore, type HidingSpotState } from '../hiding.store'

function spot(id: string): HidingSpotState {
	return {
		id,
		viewpoint: [0, 1.5, 0],
		exit: [1, 0, 0],
		view: { yaw: { center: 0, halfRange: Math.PI / 4 }, pitch: { min: -0.5, max: 0.5 } },
	}
}

describe('hidingStore', () => {
	afterEach(() => hidingStore.leave())

	it('should enter then leave a hiding spot', () => {
		hidingStore.enter(spot('wardrobe'))
		expect(hidingStore.spot?.id).toBe('wardrobe')

		hidingStore.leave()
		expect(hidingStore.spot).toBeNull()
	})

	it('should not switch spot while already hidden', () => {
		hidingStore.enter(spot('wardrobe'))
		hidingStore.enter(spot('bed'))

		expect(hidingStore.spot?.id).toBe('wardrobe')
	})

	it('should put the game in hiding mode', () => {
		expect(game.uiMode).toBe('gameplay')

		hidingStore.enter(spot('wardrobe'))
		expect(game.uiMode).toBe('hiding')
	})
})
