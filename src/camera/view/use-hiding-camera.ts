import { useCallback, useRef } from 'react'
import { Vector3, type Camera } from 'three'

import { game } from '../../game/game.store'
import type { HidingSpotState } from '../../game/hiding/hiding.store'
import { dampingFactor } from '../../lib/math/damping'

/** Exponential smoothing rate used while the camera moves to or from a hiding spot. */
const TRANSITION_LAMBDA = 8
const SNAP_DISTANCE_SQ = 1e-4

const viewpoint = new Vector3()

/**
 * Returns a frame callback placing the camera at `eye`, or at the hiding spot viewpoint while
 * the player is hidden. The switch between both is smoothed; otherwise the camera snaps.
 */
export function useHidingCameraPosition() {
	const lastSpot = useRef<HidingSpotState | null>(null)
	const isTransitioning = useRef(false)

	return useCallback((camera: Camera, eye: Vector3, delta: number) => {
		const { spot } = game.hiding

		if (spot !== lastSpot.current) {
			lastSpot.current = spot
			isTransitioning.current = true
		}

		const target = spot ? viewpoint.set(...spot.viewpoint) : eye

		if (!isTransitioning.current) {
			camera.position.copy(target)
			return
		}

		camera.position.lerp(target, dampingFactor(TRANSITION_LAMBDA, delta))
		if (camera.position.distanceToSquared(target) < SNAP_DISTANCE_SQ) {
			camera.position.copy(target)
			isTransitioning.current = false
		}
	}, [])
}
