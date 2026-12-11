import { useCallback, useRef } from 'react'
import { Quaternion, Vector3, type Camera } from 'three'

import { game } from '../../game/game.store'
import type { HidingSpotState } from '../../game/hiding/hiding.store'
import { dampingFactor } from '../../lib/math/damping'
import { clampView } from './clamp-view'

/** Exponential smoothing rate used while the camera moves to or from a hiding spot. */
const TRANSITION_LAMBDA = 8
const SNAP_DISTANCE_SQ = 1e-4

const viewpoint = new Vector3()
const clamped = new Quaternion()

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

/**
 * While the player is hidden, eases the camera orientation back within the hiding spot view
 * bounds. Returns whether the camera is constrained by a hiding spot.
 */
export function constrainHidingOrientation(camera: Camera, delta: number): boolean {
	const { spot } = game.hiding
	if (!spot) return false

	// Pointer lock controls re-read the camera orientation on each move: no drift.
	clampView(camera.quaternion, spot.view, clamped)
	camera.quaternion.slerp(clamped, dampingFactor(TRANSITION_LAMBDA, delta))
	return true
}
