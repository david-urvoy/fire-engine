import { useEffect, useRef, type PropsWithChildren } from 'react'
import { Vector3, type Group as ThreeGroup } from 'three'

import { useNavigation } from '../navigation.context'
import type { PointOfInterest } from './point-of-interest.model'

/**
 * Registers a point of interest in the navigation registry.
 *
 * `position` is expressed in the parent's local space (e.g. the room containing it).
 * It is converted to world space, the space of the navmesh, once mounted.
 */
export function PointOfInterest<Group extends string = string>({
	id,
	name,
	group,
	position,
	radius,
	children,
}: PropsWithChildren<PointOfInterest<Group>>) {
	const navigation = useNavigation()
	const ref = useRef<ThreeGroup>(null)
	const [x, y, z] = position

	useEffect(() => {
		const object = ref.current
		if (!object) return

		const world = object.getWorldPosition(new Vector3())

		const pointOfInterest = { id, name, group, position: world.toArray(), radius }
		navigation.addPointOfInterest(pointOfInterest)
		return () => navigation.removePointOfInterest(pointOfInterest)
	}, [id, name, group, x, y, z, radius, navigation])

	return (
		<group ref={ref} position={[x, y, z]}>
			{children}
		</group>
	)
}
