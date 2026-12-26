import type { PropsWithChildren } from 'react'

import { characterDimensions } from '../../game/game.constants'
import { PhysicBody, type PhysicBodyProps } from '../body'
import { useCharacterMotor } from './use-character-motor'

/** Spawn position, local to the parent `Entity` group (which already carries the entity position). */
const SPAWN_POSITION: [number, number, number] = [0, characterDimensions.offset, 0]

export function KinematicMotor({ children, ...props }: PropsWithChildren<PhysicBodyProps>) {
	const move = useCharacterMotor()

	return (
		<PhysicBody move={move} position={SPAWN_POSITION} {...props} type="kinematicPosition">
			{children}
		</PhysicBody>
	)
}
