import { Euler, PerspectiveCamera, Vector3 } from 'three'
import { beforeEach, describe, expect, it } from 'vitest'

import type { HidingSpotState } from '../../../game/hiding/hiding.store'
import { HiddenView } from '../hidden-view.model'

const FRAME = 1 / 60
const CENTER = Math.PI / 2
const HALF_RANGE = Math.PI / 4
const TURN_DURATION = 0.8

function spot(): HidingSpotState {
	return {
		id: 'wardrobe',
		viewpoint: [0, 1.5, 0],
		exit: [1, 0, 0],
		view: { yaw: { center: CENTER, halfRange: HALF_RANGE }, pitch: { min: -0.5, max: 0.5 } },
	}
}

describe('HiddenView', () => {
	let camera: PerspectiveCamera
	let view: HiddenView

	const angles = () => new Euler().setFromQuaternion(camera.quaternion, 'YXZ')
	const look = (pitch: number, yaw: number) =>
		camera.quaternion.setFromEuler(new Euler(pitch, yaw, 0, 'YXZ'))
	const wait = (hidingSpot: HidingSpotState, seconds: number, onFrame = () => {}) => {
		for (let time = 0; time < seconds; time += FRAME) {
			view.update(hidingSpot, FRAME)
			onFrame()
		}
	}

	const expectCentered = () => {
		expect(Math.abs(angles().y - CENTER)).toBeLessThan(0.02)
		expect(Math.abs(angles().x)).toBeLessThan(0.02)
	}

	beforeEach(() => {
		camera = new PerspectiveCamera()
		view = new HiddenView(camera)
		look(-0.4, CENTER + Math.PI - 0.3)
	})

	it('should turn from the back of the spot to straight ahead', () => {
		wait(spot(), TURN_DURATION)

		expectCentered()
	})

	it('should keep the horizon level while turning', () => {
		const right = new Vector3()

		wait(spot(), 1, () => {
			right.set(1, 0, 0).applyQuaternion(camera.quaternion)
			expect(right.y).toBeCloseTo(0)
		})
	})

	it('should reach the center even if the player looks around meanwhile', () => {
		const wardrobe = spot()
		wait(wardrobe, TURN_DURATION / 2, () => camera.rotateY(0.02))
		wait(wardrobe, TURN_DURATION / 2)

		expectCentered()
	})

	it('should then let the player look around, up to the same angle on each side', () => {
		const wardrobe = spot()
		wait(wardrobe, TURN_DURATION)

		look(0.2, CENTER + 0.5)
		view.update(wardrobe, FRAME)
		expect(angles().y).toBeCloseTo(CENTER + 0.5)
		expect(angles().x).toBeCloseTo(0.2)

		look(0, CENTER + 1.2)
		view.update(wardrobe, FRAME)
		expect(angles().y).toBeCloseTo(CENTER + HALF_RANGE)

		look(0, CENTER - 1.2)
		view.update(wardrobe, FRAME)
		expect(angles().y).toBeCloseTo(CENTER - HALF_RANGE)
	})

	it('should center the view again each time the player hides', () => {
		wait(spot(), TURN_DURATION)
		look(0.2, CENTER + 0.5)

		wait(spot(), TURN_DURATION)
		expectCentered()
	})
})
