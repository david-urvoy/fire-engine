import { useEffect, useRef, useState } from 'react'
import { useSnapshot } from 'valtio'

import { useEntity } from '../../../game/entity/entity.context'
import { useNavigation } from '../navigation.context'
import type { ZoneId } from '../navigation.register'
import { PointOfInterestNavigation } from './navigation'

const MIN_PROGRESS = 0.5

/**
 * Sends the enclosing entity to a free point of interest of one of `zones`
 * (`PointOfInterestRegistry.nextPointOfInterest`), then to another one `interval` ms after it got there,
 * or once blocked for that long (by the player standing on its way, for example).
 * The zones must lie on the active navmesh. A change of `zones` applies from the next draw, without
 * interrupting the current move.
 */
export function PointOfInterestRoam({
	zones,
	interval = 60_000,
}: {
	zones: readonly ZoneId[]
	interval?: number
}) {
	const { id, entity, controls } = useEntity()
	const { isMoving } = useSnapshot(controls)
	const navigation = useNavigation()
	const [target, setTarget] = useState<{ zone: ZoneId; pointOfInterest: string }>()
	const currentZones = useRef(zones)

	useEffect(() => {
		currentZones.current = zones
	}, [zones])

	useEffect(() => () => navigation.leavePointOfInterest(id), [id, navigation])

	useEffect(() => {
		const lastPosition = entity.position.clone()

		const intervalId = setInterval(() => {
			const isProgressing = isMoving && entity.distanceTo(lastPosition) > MIN_PROGRESS
			lastPosition.copy(entity.position)
			if (isProgressing) return

			const next = navigation.nextPointOfInterest(id, currentZones.current)
			if (next) setTarget({ zone: next.zone, pointOfInterest: next.id })
		}, interval)

		return () => clearInterval(intervalId)
	}, [isMoving, id, entity, interval, navigation])

	return target ? (
		<PointOfInterestNavigation zone={target.zone} pointOfInterest={target.pointOfInterest} />
	) : null
}
