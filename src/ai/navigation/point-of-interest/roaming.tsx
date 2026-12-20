import { useEffect, useRef, useState } from 'react'

import { useEntity } from '../../../game/entity/entity.context'
import { useNavigation } from '../navigation.context'
import type { ZoneId } from '../navigation.register'
import { PointOfInterestNavigation } from './navigation'

/**
 * Every `interval` ms, sends the enclosing entity to a free point of interest of one of `zones`
 * (`PointOfInterestRegistry.nextPointOfInterest`). The zones must lie on the active navmesh. A change
 * of `zones` applies from the next draw, without interrupting the current move.
 */
export function PointOfInterestRoam({
	zones,
	interval = 60_000,
}: {
	zones: readonly ZoneId[]
	interval?: number
}) {
	const { id } = useEntity()
	const navigation = useNavigation()
	const [target, setTarget] = useState<{ zone: ZoneId; pointOfInterest: string }>()
	const currentZones = useRef(zones)

	useEffect(() => {
		currentZones.current = zones
	}, [zones])

	useEffect(() => {
		const intervalId = setInterval(() => {
			const next = navigation.nextPointOfInterest(id, currentZones.current)
			if (next) setTarget({ zone: next.zone, pointOfInterest: next.id })
		}, interval)

		return () => {
			clearInterval(intervalId)
			navigation.leavePointOfInterest(id)
		}
	}, [id, interval, navigation])

	return target ? (
		<PointOfInterestNavigation zone={target.zone} pointOfInterest={target.pointOfInterest} />
	) : null
}
