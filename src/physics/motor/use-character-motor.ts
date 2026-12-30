import { useRapier } from '@react-three/rapier'
import { useCallback, useEffect, useRef } from 'react'

import { useEntity } from '../../game/entity/entity.context'
import { CharacterMotor } from './character-motor.model'

export function useCharacterMotor() {
	const { rapier, world } = useRapier()
	const { entity } = useEntity()
	const motorRef = useRef<CharacterMotor | null>(null)

	useEffect(() => {
		const motor = new CharacterMotor(entity, world, rapier)
		motorRef.current = motor

		return () => {
			motor.dispose()
			motorRef.current = null
		}
	}, [entity, rapier, world])

	return useCallback((delta: number) => motorRef.current?.move(delta), [])
}
