import { useEffect } from 'react'
import { Vector3 as YukaVector3 } from 'yuka'

import { useEntity } from '../../../game/entity/entity.context'
import { REPATH_INTERVAL } from '../../../game/game.constants'
import { useNavigation } from '../navigation.context'
import type { ZoneId } from '../navigation.register'
import { useNavMesh } from '../navmesh.context'

/**
 * Its path is found again every `REPATH_INTERVAL`: avoiding or bumping into another character leads off
 * the first one. It is kept while slightly off the navmesh, where Yuka may start from the wrong polygon
 * and send the character back.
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
		const isOnNavMesh = () =>
			navMesh.getRegionForPoint(position(), navMesh.epsilonContainsTest) !== null
		const walk = () =>
			controls.follow(navMesh.findPath(position(), destination), speed, { avoidObstacles: true })

		walk()
		const intervalId = setInterval(() => {
			if (controls.isMoving && isOnNavMesh()) walk()
		}, REPATH_INTERVAL)
		return () => clearInterval(intervalId)
	}, [navigation, zone, pointOfInterest, navMesh, entity, controls, speed])

	return null
}
