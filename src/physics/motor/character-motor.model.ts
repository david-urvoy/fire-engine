import type RAPIER from '@dimforge/rapier3d-compat'
import type { KinematicCharacterController, World } from '@dimforge/rapier3d-compat'
import type { RapierRigidBody } from '@react-three/rapier'
import { MathUtils, Quaternion, Vector3 } from 'three'

import type { Entity } from '../../game/entity/entity.model'
import type { PhysicState } from '../../game/entity/physic-state.model'
import { characterDimensions, GROUND_SNAP_DISTANCE, REST_SPEED } from '../../game/game.constants'

const EXCLUDE_SENSORS = 8
const SNAP_TRIGGER_DISTANCE = 1e-3
const MAX_SLOPE_CLIMB_ANGLE = MathUtils.degToRad(60)
const MIN_SLOPE_SLIDE_ANGLE = MathUtils.degToRad(40)

export class CharacterMotor {
	private readonly controller: KinematicCharacterController
	private readonly movement = new Vector3()
	private readonly groundTurn = new Quaternion()

	constructor(
		private readonly entity: Entity,
		private readonly world: World,
		private readonly rapier: typeof RAPIER,
	) {
		this.controller = world.createCharacterController(characterDimensions.offset)
		this.controller.setMinSlopeSlideAngle(MIN_SLOPE_SLIDE_ANGLE)
		this.controller.setApplyImpulsesToDynamicBodies(true)
		this.controller.setMaxSlopeClimbAngle(MAX_SLOPE_CLIMB_ANGLE)
		this.controller.enableSnapToGround(GROUND_SNAP_DISTANCE)
	}

	move(delta: number) {
		const { controller, movement } = this
		const { physic, pendingTeleport, rotation, runtime, up, velocity } = this.entity
		const body = runtime.rigidBody
		if (!body || !physic) return

		if (pendingTeleport) {
			this.teleport(body, physic, pendingTeleport)
			return
		}

		if (physic.isGrounded) this.followGround(body, delta)
		body.setNextKinematicRotation(rotation)
		if (this.entity.getSpeed() < REST_SPEED) return

		controller.setUp(up)
		movement.copy(velocity).multiplyScalar(delta)
		if (physic.isGrounded && !physic.isFlying) this.snapToGround()
		controller.computeColliderMovement(body.collider(0), movement, EXCLUDE_SENSORS)
		movement.copy(controller.computedMovement())
		if (physic.isFlying) this.loseBlockedSpeed()

		const groundDistance = physic.isGrounded ? 0 : this.groundDistance(body, physic.landingDistance)
		if (!physic.isGrounded && this.entity.isStanding) this.turnInPlace(body, groundDistance)
		physic.isNearGround = groundDistance < physic.landingDistance

		body.setNextKinematicTranslation(movement.add(body.translation()))
		this.updateGrounded(physic)
	}

	dispose() {
		this.world.removeCharacterController(this.controller)
	}

	private teleport(body: RapierRigidBody, physic: PhysicState, target: Vector3) {
		const { up, velocity } = this.entity
		body.setTranslation(target.clone().addScaledVector(up, characterDimensions.offset), false)
		velocity.set(0, 0, 0)
		physic.isGrounded = false
		this.entity.teleportTo(undefined)
	}

	private followGround(body: RapierRigidBody, delta: number) {
		const { position, rotation } = this.entity
		const ground = this.colliderClosestTo(position, body)?.parent()
		if (!ground?.isMoving()) return

		const { x, y, z } = ground.angvel()
		rotation.premultiply(this.groundTurn.set(x * delta, y * delta, z * delta, 2).normalize())
		body.setRotation(rotation, false)
		this.movement.copy(ground.velocityAtPoint(position)).multiplyScalar(delta)
		body.setTranslation(this.movement.add(position), false)
	}

	private colliderClosestTo(point: Vector3, ignored: RapierRigidBody) {
		const { world } = this
		return world.projectPoint(point, true, EXCLUDE_SENSORS, undefined, undefined, ignored)?.collider
	}

	private groundDistance(body: RapierRigidBody, maxDistance: number) {
		const { entity, movement, rapier, world } = this
		const center = movement.clone().add(body.collider(0).translation())
		const down = entity.up.clone().negate()
		const ray = new rapier.Ray(center, down)
		const ground = world.castRay(
			ray,
			maxDistance,
			true,
			EXCLUDE_SENSORS,
			undefined,
			undefined,
			body,
		)
		return ground?.timeOfImpact ?? Infinity
	}

	private loseBlockedSpeed() {
		const { velocity } = this.entity
		for (let i = 0; i < this.controller.numComputedCollisions(); i++) {
			const normal = this.controller.computedCollision(i)?.normal1
			if (normal) velocity.addScaledVector(normal, Math.max(-velocity.dot(normal), 0))
		}
	}

	private snapToGround() {
		this.movement.addScaledVector(this.entity.up, -SNAP_TRIGGER_DISTANCE)
	}

	private updateGrounded(physic: PhysicState) {
		const hasContact = physic.isGrounded || this.controller.numComputedCollisions() > 0
		physic.isGrounded = this.controller.computedGrounded() && hasContact
	}

	private turnInPlace(body: RapierRigidBody, groundDistance: number) {
		const { size, up } = this.entity
		const reachBelowCenter = Math.min(size.height / 2, groundDistance - characterDimensions.offset)

		this.movement
			.add(body.collider(0).translation())
			.addScaledVector(up, -reachBelowCenter)
			.sub(body.translation())
	}
}
