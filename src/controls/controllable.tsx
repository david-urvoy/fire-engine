import { useFrame } from '@react-three/fiber'
import { useEffect } from 'react'
import { Vector3, type Vector2 } from 'three'
import { useSnapshot } from 'valtio'

import { CameraTracking } from '../camera'
import { useEntity } from '../game'
import { usePlayer } from '../game/character/use-player'
import { HidingController } from '../game/hiding/hiding-controller'
import { game } from '../game/game.store'
import { gamepad } from './input/gamepad/gamepad.store'
import { useKeyboardMovement } from './input/keyboard/keyboard.store'

function usePlayerDirection(): [Vector2, number] {
	const { isMobile } = useSnapshot(game.responsive)
	const keyboardDirection = useKeyboardMovement()
	return isMobile ? [gamepad.direction, 0.57] : keyboardDirection
}

const movement = new Vector3()

function useCharacterMove() {
	const { uiMode } = useSnapshot(game)
	const getPlayer = usePlayer()
	const [direction, speed] = usePlayerDirection()
	const canMove = uiMode === 'gameplay' || uiMode === 'playerMenu'

	useFrame(() => {
		const player = getPlayer()
		if (!player) return

		movement
			.set(direction.x, 0, direction.y)
			.applyQuaternion(player.entity.rotation)
			.multiplyScalar(canMove ? 8 : 0)
		player.moveBy(movement, speed)
	})
}

function Controllable() {
	const { id } = useEntity()
	useCharacterMove()

	useEffect(() => {
		game.controlledCharacter = id
	}, [id])

	return (
		<>
			<CameraTracking />
			<HidingController />
		</>
	)
}

function ControllableWrapper() {
	const { camera } = useSnapshot(game)
	if (camera.type === 'orbit') return null

	return <Controllable />
}

export { ControllableWrapper as Controllable }
