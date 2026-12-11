import { proxy } from 'valtio'

import type { Vec3 } from '../../lib/types/3d.types'

export interface HidingView {
	/** World yaw the view is centered on, and the max deviation allowed on each side (radians). */
	yaw: { center: number; halfRange: number }
	/** Allowed pitch interval (radians, negative looks down). */
	pitch: { min: number; max: number }
}

export interface HidingSpotState {
	id: string
	/** Camera position while hidden, in world coordinates. */
	viewpoint: Vec3
	/** Floor position the player is teleported to when leaving, in world coordinates. */
	exit: Vec3
	view: HidingView
}

export const hidingStore = proxy({
	spot: null as HidingSpotState | null,

	enter(spot: HidingSpotState) {
		if (hidingStore.spot) return
		hidingStore.spot = spot
	},
	leave() {
		hidingStore.spot = null
	},
})
