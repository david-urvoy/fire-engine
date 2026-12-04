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
	const { addPointOfInterest, removePointOfInterest } = useNavigation()

	useEffect(() => {
		const pointOfInterest = { id, name, group, position, radius }
		addPointOfInterest(pointOfInterest)
		return () => removePointOfInterest(pointOfInterest)
	}, [id, name, group, position, radius, addPointOfInterest, removePointOfInterest])

	return <group position={position}>{children}</group>
}
