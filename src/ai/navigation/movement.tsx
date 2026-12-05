import { useCallback, useEffect } from 'react'
import { useSnapshot } from 'valtio'

import { useEntity } from '../../game/entity/entity.context'

export function MoveToTarget({ speed }: { speed?: number }) {
	const { controls } = useEntity()
	const { target } = useSnapshot(controls)

	useEffect(() => {
		if (!target || !speed) return
		controls.moveTo(target, speed)
	}, [controls, target, speed])

	return null
}

export function useOnHasReached(onReach?: () => void) {
	const { id, controls } = useEntity()
	const { hasReached } = useSnapshot(controls)

	const callback = useCallback(
		({ id: entityId }: { id: string }) => {
			if (id !== entityId) return
			onReach?.()
		},
		[onReach, id],
	)

	useEffect(() => {
		if (hasReached) callback({ id })
	}, [hasReached, id, callback])
}
