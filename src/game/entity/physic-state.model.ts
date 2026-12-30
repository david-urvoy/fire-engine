import { LANDING_DISTANCE } from '../game.constants'

export class PhysicState {
	isGrounded = false
	isNearGround = false
	isFlying = false
	landingDistance = LANDING_DISTANCE
}
