import { Euler, Quaternion } from 'three'
import { describe, expect, it } from 'vitest'

import type { HidingView } from '../../../game/hiding/hiding.store'
import { clampView } from '../clamp-view'

const view: HidingView = {
	yaw: { center: Math.PI / 2, halfRange: Math.PI / 4 },
	pitch: { min: -0.5, max: 0.5 },
}

function orientation(pitch: number, yaw: number) {
	return new Quaternion().setFromEuler(new Euler(pitch, yaw, 0, 'YXZ'))
}

function angles(q: Quaternion) {
	const { x, y } = new Euler().setFromQuaternion(q, 'YXZ')
	return { pitch: x, yaw: y }
}

describe('clampView', () => {
	it('should keep an orientation already within bounds', () => {
		const result = clampView(orientation(0.2, Math.PI / 2 + 0.3), view, new Quaternion())

		expect(angles(result).pitch).toBeCloseTo(0.2)
		expect(angles(result).yaw).toBeCloseTo(Math.PI / 2 + 0.3)
	})

	it('should clamp yaw and pitch to the bounds', () => {
		const result = clampView(orientation(1, Math.PI / 2 + 1), view, new Quaternion())

		expect(angles(result).pitch).toBeCloseTo(0.5)
		expect(angles(result).yaw).toBeCloseTo((3 * Math.PI) / 4)
	})

	it('should clamp across the -PI / PI boundary to the nearest bound', () => {
		const behind: HidingView = { ...view, yaw: { center: Math.PI - 0.1, halfRange: 0.2 } }
		const result = clampView(orientation(0, -Math.PI + 0.5), behind, new Quaternion())

		expect(angles(result).yaw).toBeCloseTo(Math.PI - 0.1 + 0.2 - Math.PI * 2)
	})
})
