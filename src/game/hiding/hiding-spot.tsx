import type { PropsWithChildren } from 'react'
import type { Vector3Like } from 'three'

import { Visual } from '../../3d/visual/visual'
import type { Vec3 } from '../../lib/types/3d.types'
import { useEntity } from '../entity/entity.context'
import { hidingStore, type HidingView } from './hiding.store'

const DEFAULT_PITCH: HidingView['pitch'] = { min: -Math.PI / 4, max: Math.PI / 4 }

export type HidingSpotProps = PropsWithChildren<{
	/** Camera position while hidden, local to the entity. */
	viewpoint: Vec3
	/** Floor position the player leaves to, local to the entity. */
	exit: Vec3
	/** World yaw the hidden view is centered on, and its max deviation on each side. */
	yaw: HidingView['yaw']
	pitch?: HidingView['pitch']
	interactionDistance?: number
}>

const toVec3 = ({ x, y, z }: Vector3Like): Vec3 => [x, y, z]

/**
 * Makes the parent entity a hiding spot: clicking its children hides the player inside.
 * Children are the interaction hitbox (typically an invisible mesh).
 */
export function HidingSpot({
	viewpoint,
	exit,
	yaw,
	pitch = DEFAULT_PITCH,
	interactionDistance,
	children,
}: HidingSpotProps) {
	const { id, entity } = useEntity()

	return (
		<Visual
			interactable
			interactionDistance={interactionDistance}
			onClick={() =>
				hidingStore.enter({
					id,
					viewpoint: toVec3(entity.localToWorld(viewpoint)),
					exit: toVec3(entity.localToWorld(exit)),
					view: { yaw, pitch },
				})
			}
		>
			{children}
		</Visual>
	)
}
