import { type PropsWithChildren, useCallback, useEffect, useMemo } from 'react'
import { useSnapshot } from 'valtio'

import { dialogueStore } from '../../../game/conversation/dialogue/dialogue.store'
import { miniGameStore } from '../../../ui/mini-game/mini-game.store'
import { useKeyboardActions } from './keyboard-actions'
import { keyboardKeys, resetKeyboardKeys } from './keyboard.store'
import { Keymap, mapCodesToActions, type KeyBinding, type KeymapDefinition } from './keymap'

function isEnabled({ action, category }: KeyBinding) {
	if (miniGameStore.active) return action === 'pause'
	if (dialogueStore.active?.locked) return category === 'dialogue'
	return true
}

export function KeyboardControls({
	map = Keymap,
	children,
}: PropsWithChildren & { map?: KeymapDefinition }) {
	const { active: activeDialogue } = useSnapshot(dialogueStore)
	const isDialogueLocked = !!activeDialogue?.locked
	const { active: activeMiniGame } = useSnapshot(miniGameStore)
	const isMiniGameActive = !!activeMiniGame
	const keyboardActions = useKeyboardActions()
	const codeToActions = useMemo(() => mapCodesToActions(map), [map])

	const toggleKey = useCallback(
		(code: string, isPressed: boolean) => {
			const enabledBindings = codeToActions[code]?.filter(isEnabled) ?? []

			for (const { action } of enabledBindings) {
				keyboardKeys[action] = isPressed
				if (isPressed) keyboardActions[action]?.()
			}
		},
		[keyboardActions, codeToActions],
	)

	const downHandler = useCallback(
		({ code, repeat }: KeyboardEvent) => {
			if (repeat) return
			toggleKey(code, true)
		},
		[toggleKey],
	)

	const upHandler = useCallback(
		({ code }: KeyboardEvent) => {
			toggleKey(code, false)
		},
		[toggleKey],
	)

	useEffect(() => {
		const keysSubscriptionController = new AbortController()

		const blurHandler = () => {
			resetKeyboardKeys()
		}

		window.addEventListener('keydown', downHandler as EventListenerOrEventListenerObject, {
			passive: true,
			signal: keysSubscriptionController.signal,
		})
		window.addEventListener('keyup', upHandler as EventListenerOrEventListenerObject, {
			passive: true,
			signal: keysSubscriptionController.signal,
		})
		window.addEventListener('blur', blurHandler as EventListenerOrEventListenerObject, {
			passive: true,
			signal: keysSubscriptionController.signal,
		})

		return () => keysSubscriptionController.abort()
	}, [downHandler, upHandler])

	useEffect(() => {
		if (!isDialogueLocked && !isMiniGameActive) return
		resetKeyboardKeys()
	}, [isDialogueLocked, isMiniGameActive])

	return children
}
