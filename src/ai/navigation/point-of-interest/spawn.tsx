import { useFrame } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { Vector3 } from 'three'

import { useEntity } from '../../../game/entity/entity.context'
import { useNavigation } from '../navigation.context'
import type { ZoneId } from '../navigation.register'

/**
 * Places the enclosing entity on a point of interest at mount. The point's room may mount after the
 * entity: the entity stays disabled (not simulated, not rendered) until the point is registered.
 */
export function PointOfInterestSpawn({
	zone,
	pointOfInterest,
}: {
	zone: ZoneId
	pointOfInterest: string
}) {
	const { entity } = useEntity()
	const navigation = useNavigation()
	const spawned = useRef(false)

	useEffect(() => {
		if (!spawned.current) entity.disable()
	}, [entity])

	useFrame(() => {
		if (spawned.current) return

		const target = navigation.zones.get(zone)?.get(pointOfInterest)
		if (!target) return

		entity.enable().teleportTo(new Vector3(...target.position))
		spawned.current = true
	})

	return null
}
