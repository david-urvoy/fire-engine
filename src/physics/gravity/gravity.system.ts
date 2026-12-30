import { Vector3 } from 'three'

import type { Entity } from '../../game/entity/entity.model'
import {
	EARTH_GRAVITY,
	LANDING_DISTANCE,
	MAX_FALLING_SPEED,
	REST_SPEED,
} from '../../game/game.constants'

export interface GravityField {
	readonly landingDistance?: number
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

			const field = this.strongestFieldAt(entity.position, entity.gravity)
			if (!field) entity.gravity.copy(this.ambient)
			if (entity.isWeightless) return

			entity.physic.landingDistance = field?.landingDistance ?? LANDING_DISTANCE
			entity.followGravity()
			if (entity.physic.isGrounded && entity.verticalSpeed < REST_SPEED) {
				entity.verticalSpeed = 0
				return
			}

			const speed = entity.verticalSpeed - entity.gravity.length() * delta
			entity.verticalSpeed = Math.max(speed, -MAX_FALLING_SPEED)
		})
	}

	accelerationAt(position: Vector3, target: Vector3) {
		return this.strongestFieldAt(position, target) ? target : target.copy(this.ambient)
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

	private strongestFieldAt(position: Vector3, acceleration: Vector3) {
		let strongest: GravityField | undefined
		acceleration.set(0, 0, 0)
		for (const field of this.fields) {
			field.accelerationAt(position, candidate)
			if (candidate.lengthSq() <= acceleration.lengthSq()) continue
			acceleration.copy(candidate)
			strongest = field
		}
		return strongest
	}
}
