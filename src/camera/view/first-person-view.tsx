import { PointerLockControls } from '@react-three/drei'
import { useEffect } from 'react'
import { useSnapshot } from 'valtio'

import { dialogueStore, game, useGame } from '../../game'
import { DialogueEventBlocker } from '../../ui'
import { usePointerLock } from '../lock/usePointerLock'

const LOCK_ONLY = 0

function FirstPersonControls() {
	const {
		responsive: { isMobile },
		interface: { pauseMenu, miniGame },
	} = useSnapshot(game)
	const { active: dialogue } = useSnapshot(dialogueStore)
	const controlsRef = usePointerLock()
	const { entityManager } = useGame()

	if (isMobile) return null

	return (
		<PointerLockControls
			ref={controlsRef}
			onLock={() => (game.pointer.isLocked = true)}
			onUnlock={() => (game.pointer.isLocked = false)}
			onChange={() => {
				const entity = entityManager.get(game.controlledCharacter)
				if (!entity) return

				entity.runtime.rigidBody?.wakeUp()
			}}
			pointerSpeed={LOCK_ONLY}
			selector={
				pauseMenu.isActive
					? '#resume'
					: miniGame.active || dialogue?.awaitingChoice
						? '#none'
						: 'canvas'
			}
		/>
	)
}

export function FirstPersonView() {
	useEffect(() => () => document.exitPointerLock(), [])

	return (
		<>
			<FirstPersonControls />
			<DialogueEventBlocker />
		</>
	)
}
