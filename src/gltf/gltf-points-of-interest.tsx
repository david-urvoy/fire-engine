import type { ReactElement } from 'react'
import type { Object3D } from 'three'

import { PointOfInterest } from '../ai/navigation'

const DEFAULT_RADIUS = 0.5

/**
 * One `PointOfInterest` per entry of `names` (id -> displayed name), on its `POI_<id>` marker, with the
 * marker's `radius` extra (0.5 m without it). Must be rendered inside a `Zone`, in the markers' space.
 */
export function GLTFPointsOfInterest<Id extends string>({
	nodes,
	names,
}: {
	nodes: Record<`POI_${NoInfer<Id>}`, Object3D>
	names: Record<Id, string>
}) {
	const points: ReactElement[] = []
	for (const id in names) {
		const marker: `POI_${Id}` = `POI_${id}`
		const { position, userData } = nodes[marker]
		points.push(
			<PointOfInterest
				key={id}
				id={id}
				name={names[id]}
				position={position.toArray()}
				radius={typeof userData.radius === 'number' ? userData.radius : DEFAULT_RADIUS}
			/>,
		)
	}
	return points
}
