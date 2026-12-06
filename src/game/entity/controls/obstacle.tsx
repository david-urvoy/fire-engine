import { useEffect } from 'react'

import { useGameLoopSystem } from '../../system/game-loop.context'
import { useEntity } from '../entity.context'

export function Obstacle() {
	const { entity } = useEntity()
	const { controls } = useGameLoopSystem()

	useEffect(() => {
		controls.addObstacle(entity)
		return () => controls.removeObstacle(entity)
	}, [controls, entity])

	return null
}
