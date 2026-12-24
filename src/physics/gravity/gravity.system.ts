import { Vector3 } from 'three'

import type { Entity } from '../../game/entity/entity.model'
import { EARTH_GRAVITY, MAX_FALLING_SPEED } from '../../game/game.constants'

export interface GravityField {
	accelerationAt(position: Vector3, target: Vector3): Vector3
}

const candidate = new Vector3()

export class GravitySystem {
	readonly ambient = EARTH_GRAVITY.clone()

	private entities = new Set<Entity>()
	private fields = new Set<GravityField>()

	step(delta: number) {
		this.entities.forEach((entity) => {
			if (!entity.physic || !entity.isEnabled) return

			this.updateGravity(entity)
			if (entity.isWeightless) return

			if (entity.physic.isGrounded && entity.verticalSpeed <= 0) {
				entity.verticalSpeed = 0
				return
			}

			const speed = entity.verticalSpeed - entity.gravity.length() * delta
			entity.verticalSpeed = Math.max(speed, -MAX_FALLING_SPEED)
		})
	}

	accelerationAt(position: Vector3, target: Vector3) {
		this.strongestFieldAccelerationAt(position, target)
		return target.lengthSq() > 0 ? target : target.copy(this.ambient)
	}

	register(entity: Entity) {
		this.entities.add(entity)
	}

	unregister(entity: Entity) {
		this.entities.delete(entity)
	}

	addField(field: GravityField) {
		this.fields.add(field)
		return () => {
			this.fields.delete(field)
		}
	}

	private strongestFieldAccelerationAt(position: Vector3, target: Vector3) {
		target.set(0, 0, 0)
		this.fields.forEach((field) => {
			field.accelerationAt(position, candidate)
			if (candidate.lengthSq() > target.lengthSq()) target.copy(candidate)
		})
	}

	private updateGravity(entity: Entity) {
		this.accelerationAt(entity.position, entity.gravity)
		if (!entity.isWeightless) entity.up.copy(entity.gravity).normalize().negate()
	}
}
