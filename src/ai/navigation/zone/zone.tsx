import { useEffect, useMemo, type PropsWithChildren } from 'react'
import { proxySet } from 'valtio/utils'

import type { GroupProps } from '../../../lib'
import { useNavigation } from '../navigation.context'
import type { ZoneId } from '../navigation.register'
import { ZoneContext } from './zone.context'

export function Zone({ id, children, ...props }: PropsWithChildren<GroupProps & { id: ZoneId }>) {
	const navigation = useNavigation()
	const zone = useMemo(() => ({ id, characters: proxySet<string>() }), [id])

	useEffect(() => navigation.addZone(id), [id, navigation])

	return (
		<ZoneContext.Provider value={zone}>
			<group {...props}>{children}</group>
		</ZoneContext.Provider>
	)
}
