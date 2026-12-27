import type { KinematicCharacterController, World } from '@dimforge/rapier3d-compat'
import type { RapierRigidBody } from '@react-three/rapier'
import { MathUtils, Vector3 } from 'three'

import type { Entity } from '../../game/entity/entity.model'
import type { PhysicState } from '../../game/entity/physic-state.model'
import { characterDimensions, GROUND_SNAP_DISTANCE, UP } from '../../game/game.constants'

const EXCLUDE_SENSORS = 8
const SNAP_TRIGGER_DISTANCE = 1e-3
const MAX_SLOPE_CLIMB_ANGLE = MathUtils.degToRad(60)
const MIN_SLOPE_SLIDE_ANGLE = MathUtils.degToRad(40)

export class CharacterMotor {
	private readonly controller: KinematicCharacterController
	private readonly movement = new Vector3()
	private readonly bodyUp = new Vector3()

	constructor(
		private readonly entity: Entity,
		private readonly world: World,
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

		controller.setUp(up)
		movement.copy(velocity).multiplyScalar(delta)
		if (physic.isGrounded && !physic.isFlying) this.snapToGround()
		controller.computeColliderMovement(body.collider(0), movement, EXCLUDE_SENSORS)
		movement.copy(controller.computedMovement())
		if (physic.isFlying) this.loseBlockedSpeed()
		if (!physic.isGrounded) this.turnInPlace(body)
		body.setNextKinematicTranslation(movement.add(body.translation()))
		body.setNextKinematicRotation(rotation)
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

	private turnInPlace(body: RapierRigidBody) {
		const { size, up } = this.entity
		const center = size.height / 2
		const bodyUp = this.bodyUp.copy(UP).applyQuaternion(body.rotation())
		const reachBelowCenter = MathUtils.lerp(size.radius, center, Math.abs(bodyUp.dot(up)))

		this.movement.addScaledVector(bodyUp, center).addScaledVector(up, -reachBelowCenter)
	}
}
