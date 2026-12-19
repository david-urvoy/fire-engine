import { useEffect, useState } from 'react'

import { useEntity } from '../../../game/entity/entity.context'
import { useNavigation } from '../navigation.context'
import type { ZoneId } from '../navigation.register'
import { PointOfInterestNavigation } from './navigation'

export function PointOfInterestRoam({
	zone,
	interval = 60_000,
}: {
	zone: ZoneId
	interval?: number
}) {
	const { id } = useEntity()
	const navigation = useNavigation()
	const [pointOfInterest, setPointOfInterest] = useState<string>()

	useEffect(() => {
		const intervalId = setInterval(() => {
			const next = navigation.nextPointOfInterest(id, zone)
			if (next) setPointOfInterest(next.id)
		}, interval)

		return () => {
			clearInterval(intervalId)
			navigation.leavePointOfInterest(id)
		}
	}, [id, zone, interval, navigation])

	return pointOfInterest ? (
		<PointOfInterestNavigation zone={zone} pointOfInterest={pointOfInterest} />
	) : null
}
