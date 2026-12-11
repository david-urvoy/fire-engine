import { describe, expect, it } from 'vitest'

import { dampingFactor } from '../damping'

describe('dampingFactor', () => {
	it('should not move without elapsed time and stay below a full step', () => {
		expect(dampingFactor(8, 0)).toBe(0)
		expect(dampingFactor(8, 1)).toBeLessThan(1)
	})

	it('should converge the same way whatever the frame rate', () => {
		const converge = (fps: number) => {
			let value = 0
			for (let i = 0; i < fps; i++) value += (1 - value) * dampingFactor(8, 1 / fps)
			return value
		}

		expect(converge(30)).toBeCloseTo(converge(144), 10)
	})
})
