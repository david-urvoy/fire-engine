import { MathUtils, type Camera } from 'three'

import type { HidingSpotState } from '../../game/hiding/hiding.store'
import { clampView } from './clamp-view'

const TURN_SMOOTHING = 8
const CENTERED_ANGLE = 1e-2

/** Orientation of the camera while the player is hidden: turns to straight ahead, then stops at the bounds. */
export class HiddenView {
	private spot?: HidingSpotState
	private remainingTurn = 0

	constructor(private readonly camera: Camera) {}

	update(spot: HidingSpotState, delta: number) {
		if (spot !== this.spot) {
			this.spot = spot
			this.remainingTurn = Math.PI
		}

		const turn = MathUtils.damp(this.remainingTurn, 0, TURN_SMOOTHING, delta)
		this.remainingTurn = turn

		const { quaternion } = this.camera
		const { view } = spot
		const bounds =
			turn > CENTERED_ANGLE
				? { yaw: { ...view.yaw, halfRange: turn }, pitch: { min: -turn, max: turn } }
				: view
		clampView(quaternion, bounds, quaternion)
	}
}
