import { afterEach, describe, expect, it } from 'vitest'

import { game } from '../game.store'

afterEach(() => {
	game.resume()
	game.responsive.isMobile = false
})

describe('game store', () => {
	it('should pause and resume through detached methods, as keyboard actions call them', () => {
		const { pause, resume } = game

		pause()
		expect(game.isPaused).toBe(true)

		resume()
		expect(game.isPaused).toBe(false)
	})

	it('should toggle the mobile mode through a detached method', () => {
		const { toggle } = game.responsive

		toggle()

		expect(game.responsive.isMobile).toBe(true)
	})
})
