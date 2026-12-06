import type { KinematicCharacterController } from '@dimforge/rapier3d-compat'
import { useRapier } from '@react-three/rapier'
import { useEffect, useRef, type RefObject } from 'react'

import { characterDimensions, GROUND_SNAP_DISTANCE } from '../game/game.constants'

export function useCharacterController(): RefObject<KinematicCharacterController | null> {
	const { world } = useRapier()
	const controller = useRef<ReturnType<typeof world.createCharacterController> | null>(null)

	useEffect(() => {
		if (!controller.current) {
			controller.current = world.createCharacterController(characterDimensions.offset)
			controller.current.setMaxSlopeClimbAngle((60 * Math.PI) / 180)
			controller.current.setMinSlopeSlideAngle((40 * Math.PI) / 180)
			controller.current.enableSnapToGround(GROUND_SNAP_DISTANCE)
			controller.current.setApplyImpulsesToDynamicBodies(true)
		}

		return () => {
			if (controller.current) {
				world.removeCharacterController(controller.current)
				controller.current = null
			}
		}
	}, [world])

	return controller
}
