import { useState, type PropsWithChildren } from 'react'

import { characterDimensions, useEntity } from '../../game'
import { PhysicBody, type PhysicBodyProps } from '../body'
import { useCharacterController } from '../character-controller'
import { useCharacterMovement } from './use-character-movement'

export function KinematicMotor({ children, ...props }: PropsWithChildren<PhysicBodyProps>) {
	const { entity } = useEntity()
	const characterController = useCharacterController()
	const move = useCharacterMovement(characterController)
	const [spawnPosition] = useState((): [number, number, number] => {
		const { x, y, z } = entity.position
		return [x, y + characterDimensions.offset, z]
	})

	return (
		<PhysicBody move={move} position={spawnPosition} {...props} type="kinematicPosition">
			{children}
		</PhysicBody>
	)
}
