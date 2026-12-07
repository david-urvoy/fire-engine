import { useEffect } from 'react'
import { Vector3 as YukaVector3 } from 'yuka'

import { useEntity } from '../../../game/entity/entity.context'
import { useNavigation } from '../navigation.context'
import { useNavMesh } from '../navmesh.context'

export function PointOfInterestNavigation({
	group,
	pointOfInterest,
	speed = 1.15,
}: {
	group: string
	pointOfInterest: string
	speed?: number
}) {
	const { entity, controls } = useEntity()
	const { navMesh } = useNavMesh()
	const navigation = useNavigation()

	useEffect(() => {
		const destination = navigation.zones.get(group)?.get(pointOfInterest)
		if (!destination || !navMesh) return

		const { x, y, z } = entity.position
		const path = navMesh.findPath(
			new YukaVector3(x, y, z),
			new YukaVector3(...destination.position),
		)
		controls.follow(path, speed, { avoidObstacles: true })
	}, [navigation, group, pointOfInterest, navMesh, entity, controls, speed])

	return null
}
