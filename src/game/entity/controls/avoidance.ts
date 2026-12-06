import type { MovingBody, PlanarVector } from '../../../lib/types/3d.types'
import { AVOIDANCE_CLEARANCE, AVOIDANCE_HORIZON, AVOIDANCE_STRENGTH } from '../../game.constants'

const NONE = { x: 0, z: 0 }

function steerAway(position: PlanarVector, desired: PlanarVector, body: MovingBody) {
	const offsetX = body.position.x - position.x
	const offsetZ = body.position.z - position.z
	const relativeX = body.velocity.x - desired.x
	const relativeZ = body.velocity.z - desired.z
	const relativeSpeedSq = relativeX * relativeX + relativeZ * relativeZ
	if (relativeSpeedSq < 1e-6) return NONE

	const time = -(offsetX * relativeX + offsetZ * relativeZ) / relativeSpeedSq
	if (time <= 0 || time > AVOIDANCE_HORIZON) return NONE

	const closestX = offsetX + relativeX * time
	const closestZ = offsetZ + relativeZ * time
	const distance = Math.hypot(closestX, closestZ)
	if (distance >= AVOIDANCE_CLEARANCE) return NONE

	const urgency =
		AVOIDANCE_STRENGTH * (1 - time / AVOIDANCE_HORIZON) * (1 - distance / AVOIDANCE_CLEARANCE)
	if (distance > 1e-3)
		return { x: (-closestX / distance) * urgency, z: (-closestZ / distance) * urgency }

	const speed = Math.hypot(desired.x, desired.z)
	return { x: (-desired.z / speed) * urgency, z: (desired.x / speed) * urgency }
}

export function avoid(
	position: PlanarVector,
	desired: PlanarVector,
	bodies: readonly MovingBody[],
) {
	const speed = Math.hypot(desired.x, desired.z)
	if (speed === 0) return desired

	const steering = bodies
		.map((body) => steerAway(position, desired, body))
		.reduce((sum, { x, z }) => ({ x: sum.x + x, z: sum.z + z }), NONE)

	const x = desired.x / speed + steering.x
	const z = desired.z / speed + steering.z
	const length = Math.hypot(x, z)
	if (length < 1e-6) return desired

	return { x: (x / length) * speed, z: (z / length) * speed }
}
