import { useEffect, type PropsWithChildren } from 'react'

import type { GroupProps } from '../../../lib'
import { useNavigation } from '../navigation.context'

export function Zone<Id extends string = string>({
	id,
	children,
	...props
}: PropsWithChildren<GroupProps & { id: Id }>) {
	const navigation = useNavigation()

	useEffect(() => navigation.addZone(id), [id, navigation])

	return <group {...props}>{children}</group>
}
