import { useEffect, type PropsWithChildren } from 'react'

import type { GroupProps } from '../../../lib'
import { useNavigation } from '../navigation.context'

export function Zone<Id extends string = string>({
	id,
	children,
	...props
}: PropsWithChildren<GroupProps & { id: Id }>) {
	const { addZone } = useNavigation()

	useEffect(() => addZone(id), [id, addZone])

	return <group {...props}>{children}</group>
}
