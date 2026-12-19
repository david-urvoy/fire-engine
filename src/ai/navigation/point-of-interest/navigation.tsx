import { useEffect } from 'react'
import { Vector3 as YukaVector3 } from 'yuka'

import { useEntity } from '../../../game/entity/entity.context'
import { useNavigation } from '../navigation.context'
import type { ZoneId } from '../navigation.register'
import { useNavMesh } from '../navmesh.context'

export function PointOfInterestNavigation({
	zone,
	pointOfInterest,
	speed = 1.15,
}: {
	zone: ZoneId
	pointOfInterest: string
	speed?: number
}) {
	const { entity, controls } = useEntity()
	const { navMesh } = useNavMesh()
	const navigation = useNavigation()

	useEffect(() => {
		const destination = navigation.zones.get(zone)?.get(pointOfInterest)
		if (!destination || !navMesh) return

		const { x, y, z } = entity.position
		const path = navMesh.findPath(
			new YukaVector3(x, y, z),
			new YukaVector3(...destination.position),
		)
		controls.follow(path, speed, { avoidObstacles: true })
	}, [navigation, zone, pointOfInterest, navMesh, entity, controls, speed])

	return null
}
