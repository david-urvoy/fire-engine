import type { KinematicCharacterController } from '@dimforge/rapier3d-compat'
import type { RapierRigidBody } from '@react-three/rapier'
import { useCallback, type RefObject } from 'react'
import { Vector3 } from 'three'

import { useEntity } from '../../game/entity/entity.context'
import type { Entity } from '../../game/entity/entity.model'
import { characterDimensions, GROUND_SNAP_DISTANCE } from '../../game/game.constants'

const displacement = new Vector3()
const nextPosition = new Vector3()
const teleportPosition = new Vector3()

function applyPendingTeleport(entity: Entity, body: RapierRigidBody): boolean {
	if (!entity.pendingTeleport || !entity.physic) return false

	teleportPosition
		.copy(entity.pendingTeleport)
		.setY(entity.pendingTeleport.y + characterDimensions.offset)
	body.setTranslation(teleportPosition, false)
	entity.velocity.set(0, 0, 0)
	entity.physic.isGrounded = false
	entity.teleportTo(undefined)
	return true
}

function moveCharacter(entity: Entity, controller: KinematicCharacterController, delta: number) {
	const body = entity.runtime.rigidBody
	if (!body || !entity.physic) return

	if (applyPendingTeleport(entity, body)) return

	const collider = body.collider(0)
	displacement.copy(entity.velocity).multiplyScalar(delta)
	controller.computeColliderMovement(collider, displacement, 8)

	if (displacement.y < 0 && controller.computedGrounded()) {
		displacement.y -= GROUND_SNAP_DISTANCE
		controller.computeColliderMovement(collider, displacement, 8)
	}

	const { x, y, z } = controller.computedMovement()

	if (x * x + y * y + z * z > 1e-6) {
		const translation = body.translation()
		body.setNextKinematicTranslation(
			nextPosition.set(translation.x + x, translation.y + y, translation.z + z),
		)
	}
	body.setNextKinematicRotation(entity.rotation)
	entity.physic.isGrounded = controller.computedGrounded()
}

export function useCharacterMovement(
	controllerRef: RefObject<KinematicCharacterController | null>,
) {
	const { entity } = useEntity()

	return useCallback(
		(delta: number) => {
			if (controllerRef.current) moveCharacter(entity, controllerRef.current, delta)
		},
		[entity, controllerRef],
	)
}
