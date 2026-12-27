import type { Vector2 } from 'three'
import { useSnapshot } from 'valtio'

import { game } from '../../game/game.store'
import { gamepad } from './gamepad/gamepad.store'
import { useKeyboardMovement } from './keyboard/keyboard.store'

export function usePlayerDirection(): [Vector2, number] {
	const { isMobile } = useSnapshot(game.responsive)
	const keyboardDirection = useKeyboardMovement()
	return isMobile ? [gamepad.direction, 0.57] : keyboardDirection
}
