import { RigidBody, type RigidBodyProps } from '@react-three/rapier'
import { useEffect } from 'react'

import { useEntity } from '../game/entity/entity.context'
import { useGameLoopSystem } from '../game/system/game-loop.context'

export type PhysicBodyProps = RigidBodyProps & {
	position?: [number, number, number]
	move?: (delta: number) => void
}

export function PhysicBody({ move, position, ...props }: PhysicBodyProps) {
	const { id, entity, setRuntime } = useEntity()
	const { physic } = useGameLoopSystem()

	useEffect(() => {
		physic.register({ entity, move })

		return () => physic.unregister(id)
	}, [physic, id, entity, move])

	return (
		<RigidBody
			{...props}
			ref={(current) => setRuntime({ rigidBody: current })}
			position={position}
		/>
	)
}
