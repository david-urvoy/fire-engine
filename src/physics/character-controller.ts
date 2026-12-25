import type { KinematicCharacterController, World } from '@dimforge/rapier3d-compat'
import { useRapier } from '@react-three/rapier'
import { useEffect, useRef, type RefObject } from 'react'

import { characterDimensions, GROUND_SNAP_DISTANCE } from '../game/game.constants'

export function createCharacterController(world: World) {
	const controller = world.createCharacterController(characterDimensions.offset)
	controller.setMaxSlopeClimbAngle((60 * Math.PI) / 180)
	controller.setMinSlopeSlideAngle((40 * Math.PI) / 180)
	controller.enableSnapToGround(GROUND_SNAP_DISTANCE)
	controller.setApplyImpulsesToDynamicBodies(true)
	return controller
}

export function useCharacterController(): RefObject<KinematicCharacterController | null> {
	const { world } = useRapier()
	const controller = useRef<KinematicCharacterController | null>(null)

	useEffect(() => {
		controller.current ??= createCharacterController(world)

		return () => {
			if (controller.current) {
				world.removeCharacterController(controller.current)
				controller.current = null
			}
		}
	}, [world])

	return controller
}
