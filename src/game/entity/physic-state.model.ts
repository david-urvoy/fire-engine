import type { KinematicCharacterController } from '@dimforge/rapier3d-compat'
import type { Vector3 } from 'three'

const SNAP_TRIGGER_DISTANCE = 1e-3

export class PhysicState {
	isGrounded = false

	snapToGround(displacement: Vector3, up: Vector3) {
		if (this.isGrounded) displacement.addScaledVector(up, -SNAP_TRIGGER_DISTANCE)
	}

	updateGrounded(controller: KinematicCharacterController) {
		const hasContact = this.isGrounded || controller.numComputedCollisions() > 0
		this.isGrounded = controller.computedGrounded() && hasContact
	}
}
