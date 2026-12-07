import { useEffect, useState } from 'react'

import { useEntity } from '../../../game/entity/entity.context'
import { useNavigation } from '../navigation.context'
import { PointOfInterestNavigation } from './navigation'

export function PointOfInterestRoam({
	group,
	interval = 60_000,
}: {
	group: string
	interval?: number
}) {
	const { id } = useEntity()
	const navigation = useNavigation()
	const [pointOfInterest, setPointOfInterest] = useState<string>()

	useEffect(() => {
		const intervalId = setInterval(() => {
			const next = navigation.nextPointOfInterest(id, group)
			if (next) setPointOfInterest(next.id)
		}, interval)

		return () => {
			clearInterval(intervalId)
			navigation.leavePointOfInterest(id)
		}
	}, [id, group, interval, navigation])

	return pointOfInterest ? (
		<PointOfInterestNavigation group={group} pointOfInterest={pointOfInterest} />
	) : null
}
