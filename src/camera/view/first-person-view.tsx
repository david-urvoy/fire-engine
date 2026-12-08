import { PointerLockControls } from '@react-three/drei'
import { useEffect } from 'react'
import { useSnapshot } from 'valtio'

import { dialogueStore, game, POINTER_SPEED, useGame } from '../../game'
import { DialogueEventBlocker } from '../../ui'
import { TouchControls } from '../lock/touch-lock'
import { usePointerLock } from '../lock/usePointerLock'

function FirstPersonControls() {
	const {
		responsive: { isMobile },
		interface: { pauseMenu, miniGame },
	} = useSnapshot(game)
	const { active: dialogue } = useSnapshot(dialogueStore)
	const controlsRef = usePointerLock()
	const { entityManager } = useGame()

	if (isMobile) return <TouchControls />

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
			pointerSpeed={POINTER_SPEED}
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
