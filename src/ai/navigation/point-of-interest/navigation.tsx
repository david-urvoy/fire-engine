import { useEffect, useMemo } from 'react'
import { Vector3 as YukaVector3 } from 'yuka'

import { useEntity } from '../../../game'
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
	const { zones } = useNavigation()

	const targetPointOfInterest = useMemo(
		() => zones.get(group)?.get(pointOfInterest),
		[zones, group, pointOfInterest],
	)

	const path = useMemo(() => {
		if (!targetPointOfInterest || !navMesh) return undefined
		return navMesh.findPath(
			new YukaVector3(entity.position.x, entity.position.y, entity.position.z),
			new YukaVector3(...targetPointOfInterest.position),
		)
	}, [entity.position, navMesh, targetPointOfInterest])

	useEffect(() => {
		if (path) controls.follow(path, speed)
	}, [path, speed, controls])

	return <></>
}
