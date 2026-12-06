import { useEffect } from 'react'
import { useSnapshot } from 'valtio'

import { useEntity } from '../../game/entity/entity.context'

export function useOnHasReached(onReach?: () => void) {
	const { controls } = useEntity()
	const { hasReached } = useSnapshot(controls)

	useEffect(() => {
		if (hasReached) onReach?.()
	}, [hasReached, onReach])
}
