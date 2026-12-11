import { Euler, MathUtils, type Quaternion } from 'three'

import type { HidingView } from '../../game/hiding/hiding.store'

const euler = new Euler(0, 0, 0, 'YXZ')

/** Writes into `target` the orientation of `source` clamped to the given yaw/pitch bounds. */
export function clampView(source: Quaternion, { yaw, pitch }: HidingView, target: Quaternion) {
	euler.setFromQuaternion(source, 'YXZ')

	const offset = MathUtils.euclideanModulo(euler.y - yaw.center + Math.PI, Math.PI * 2) - Math.PI
	euler.y = yaw.center + MathUtils.clamp(offset, -yaw.halfRange, yaw.halfRange)
	euler.x = MathUtils.clamp(euler.x, pitch.min, pitch.max)
	euler.z = 0

	return target.setFromEuler(euler)
}
