import { LANDING_DISTANCE } from '../../game/game.constants'

const LANDING_DISTANCE_PER_GRAVITY = 0.6

export function landingDistanceOn(surfaceGravity: number) {
	return Math.max(LANDING_DISTANCE, surfaceGravity * LANDING_DISTANCE_PER_GRAVITY)
}
