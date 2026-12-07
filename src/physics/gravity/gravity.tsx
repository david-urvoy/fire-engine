import { useEffect } from 'react'

import { useEntity } from '../../game/entity/entity.context'
import { useGameLoopSystem } from '../../game/system/game-loop.context'

export function Gravity() {
	const { entity } = useEntity()
	const { gravity } = useGameLoopSystem()

	useEffect(() => {
		gravity.register(entity)
		return () => {
			gravity.unregister(entity)
		}
	}, [gravity, entity])

	return null
}
