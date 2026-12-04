import { useEffect, useState } from 'react'

import { useEntity } from '../../../game'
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
	const { nextPointOfInterest, leavePointOfInterest } = useNavigation()
	const [pointOfInterest, setPointOfInterest] = useState<string>()

	useEffect(() => {
		const intervalId = setInterval(() => {
			const next = nextPointOfInterest(id, group)
			if (next) setPointOfInterest(next.id)
		}, interval)

		return () => {
			clearInterval(intervalId)
			leavePointOfInterest(id)
		}
	}, [id, group, interval, nextPointOfInterest, leavePointOfInterest])

	return pointOfInterest ? (
		<PointOfInterestNavigation group={group} pointOfInterest={pointOfInterest} />
	) : null
}
