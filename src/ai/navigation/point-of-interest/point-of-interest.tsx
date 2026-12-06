import { useEffect, type PropsWithChildren } from 'react'

import { useNavigation } from '../navigation.context'
import type { PointOfInterest } from './point-of-interest.model'

export function PointOfInterest<Group extends string = string>({
	id,
	name,
	group,
	position,
	radius,
	children,
}: PropsWithChildren<PointOfInterest<Group>>) {
	const navigation = useNavigation()

	useEffect(() => {
		const pointOfInterest = { id, name, group, position, radius }
		navigation.addPointOfInterest(pointOfInterest)
		return () => navigation.removePointOfInterest(pointOfInterest)
	}, [id, name, group, position, radius, navigation])

	return <group position={position}>{children}</group>
}
