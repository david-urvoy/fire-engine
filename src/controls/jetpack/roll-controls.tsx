import { useFrame } from '@react-three/fiber'

import { useEntity } from '../../game/entity/entity.context'
import { game } from '../../game/game.store'
import { keyboardKeys } from '../input/keyboard/keyboard.store'

const RADIANS_PER_SECOND = 1.5

export function RollControls() {
	const { entity } = useEntity()

	useFrame(({ camera }, delta) => {
		if (game.isPaused || !entity.physic?.isFlying) return

		const { rollLeft, rollRight } = keyboardKeys
		camera.rotateZ((+rollLeft - +rollRight) * RADIANS_PER_SECOND * delta)
	})

	return null
}
