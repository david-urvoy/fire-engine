import { useEffect } from 'react'
import { Vector3 as YukaVector3 } from 'yuka'

import { useEntity } from '../../../game/entity/entity.context'
import { REPATH_INTERVAL } from '../../../game/game.constants'
import { useNavigation } from '../navigation.context'
import type { ZoneId } from '../navigation.register'
import { useNavMesh } from '../navmesh.context'

/**
 * Its path is found again every `REPATH_INTERVAL`: avoiding or bumping into another character leads off
 * the first one.
 */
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
		const target = navigation.zones.get(zone)?.get(pointOfInterest)
		if (!target || !navMesh) return

		const destination = new YukaVector3(...target.position)
		const position = () => new YukaVector3(...entity.position.toArray())
		const walk = () =>
			controls.follow(navMesh.findPath(position(), destination), speed, { avoidObstacles: true })

		walk()
		const intervalId = setInterval(() => {
			if (controls.isMoving) walk()
		}, REPATH_INTERVAL)
		return () => clearInterval(intervalId)
	}, [navigation, zone, pointOfInterest, navMesh, entity, controls, speed])

	return null
}
