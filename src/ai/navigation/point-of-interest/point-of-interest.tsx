import { useContext, useEffect, useRef, type PropsWithChildren } from 'react'
import { Vector3, type Group as ThreeGroup } from 'three'

import { useNavigation } from '../navigation.context'
import type { ZoneId } from '../navigation.register'
import { ZoneContext } from '../zone/zone.context'
import type { PointOfInterest } from './point-of-interest.model'

/**
 * Registers a point of interest in the navigation registry, in the enclosing `Zone` unless `zone` is given.
 *
 * `position` is expressed in the parent's local space (e.g. the room containing it).
 * It is converted to world space, the space of the navmesh, once mounted.
 */
export function PointOfInterest({
	id,
	name,
	zone: zoneProp,
	position,
	radius,
	children,
}: PropsWithChildren<Omit<PointOfInterest, 'zone'> & { zone?: ZoneId }>) {
	const enclosing = useContext(ZoneContext)
	const zone = zoneProp ?? enclosing?.id
	if (zone === undefined)
		throw new Error(`PointOfInterest "${id}" must be inside a Zone or be given a zone`)
	const navigation = useNavigation()
	const ref = useRef<ThreeGroup>(null)
	const [x, y, z] = position

	useEffect(() => {
		const object = ref.current
		if (!object) return

		const world = object.getWorldPosition(new Vector3())

		const pointOfInterest = { id, name, zone, position: world.toArray(), radius }
		navigation.addPointOfInterest(pointOfInterest)
		return () => navigation.removePointOfInterest(pointOfInterest)
	}, [id, name, zone, x, y, z, radius, navigation])

	return (
		<group ref={ref} position={[x, y, z]}>
			{children}
		</group>
	)
}
