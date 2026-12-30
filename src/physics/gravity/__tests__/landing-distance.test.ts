import { describe, expect, it } from 'vitest'

import { LANDING_DISTANCE } from '../../../game/game.constants'
import { landingDistanceOn } from '../landing-distance'

describe('landingDistanceOn', () => {
	it('should grow with the gravity of the celestial body', () => {
		expect(landingDistanceOn(5)).toBeCloseTo(3)
		expect(landingDistanceOn(10)).toBeCloseTo(6)
	})

	it('should leave room to stand up on a celestial body with a weak gravity', () => {
		expect(landingDistanceOn(0.5)).toBe(LANDING_DISTANCE)
	})
})
