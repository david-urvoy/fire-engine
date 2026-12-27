import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'

import { useEntity } from '../../game/entity/entity.context'
import { game } from '../../game/game.store'
import { keyboardKeys } from '../input/keyboard/keyboard.store'
import { usePlayerDirection } from '../input/use-player-direction'
import { JetpackModel } from './jetpack.model'
import { RollControls } from './roll-controls'

export function Jetpack() {
	const { entity } = useEntity()
	const [direction] = usePlayerDirection()
	const jetpack = useMemo(() => new JetpackModel(entity), [entity])

	useEffect(() => () => jetpack.remove(), [jetpack])

	useFrame(({ camera }, delta) => {
		if (game.isPaused) return

		const { thrustUp, thrustDown, brake } = keyboardKeys
		const orientation = entity.isWeightless ? camera.quaternion : entity.rotation
		jetpack.steer({ x: direction.x, y: +thrustUp - +thrustDown, z: direction.y }, orientation)
		jetpack.step(delta, brake)
	})

	return <RollControls />
}
