import { Vector3, type Quaternion, type Vector3Like } from 'three'

import type { Entity } from '../../game/entity/entity.model'

const ACCELERATION = 8
const MAX_SPEED = 30

export class JetpackModel {
	private readonly thrust = new Vector3()

	constructor(private readonly entity: Entity) {}

	steer(direction: Vector3Like, view: Quaternion) {
		const { isStanding, rotation } = this.entity
		const orientation = isStanding ? rotation : view
		this.thrust.copy(direction).applyQuaternion(orientation).clampLength(0, 1)
	}

	step(delta: number, isBraking: boolean) {
		const { physic, isWeightless } = this.entity
		if (!physic) return

		physic.isFlying = isWeightless || !physic.isGrounded || this.canLift()
		if (physic.isFlying) this.propel(delta, isBraking)
	}

	remove() {
		if (this.entity.physic) this.entity.physic.isFlying = false
	}

	private canLift() {
		const { up, gravity } = this.entity
		return this.thrust.dot(up) * ACCELERATION > gravity.length()
	}

	private propel(delta: number, isBraking: boolean) {
		const { velocity } = this.entity
		const speedChange = ACCELERATION * delta

		if (isBraking) velocity.setLength(Math.max(velocity.length() - speedChange, 0))
		velocity.addScaledVector(this.thrust, speedChange).clampLength(0, MAX_SPEED)
	}
}
