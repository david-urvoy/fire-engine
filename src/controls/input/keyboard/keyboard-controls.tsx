import { type PropsWithChildren, useCallback, useEffect, useMemo } from 'react'
import { useSnapshot } from 'valtio'

import { dialogueStore } from '../../../game/conversation/dialogue/dialogue.store'
import { miniGameStore } from '../../../ui/mini-game/mini-game.store'
import { useKeyboardActions } from './keyboard-actions'
import { keyboardKeys, resetKeyboardKeys } from './keyboard.store'
import { Keymap, mapCodesToActions, type KeymapDefinition } from './keymap'

export function KeyboardControls({
	map = Keymap,
	children,
}: PropsWithChildren & { map?: KeymapDefinition }) {
	const { active: activeDialogue } = useSnapshot(dialogueStore)
	const isDialogueLocked = !!activeDialogue?.locked
	const { active: activeMiniGame } = useSnapshot(miniGameStore)
	const isMiniGameActive = !!activeMiniGame
	const keyboardActions = useKeyboardActions()
	const codeToAction = useMemo(() => mapCodesToActions(map), [map])

	const toggleKey = useCallback(
		(code: string, value: boolean) => {
			const found = codeToAction[code]
			if (!found) return

			const { category, action: command } = found

			if (miniGameStore.active) {
				if (value && command === 'pause') keyboardActions[command]?.()
				return
			}

			if (dialogueStore.active?.locked) {
				if (value && category === 'dialogue') keyboardActions[command]?.()
				return
			}

			keyboardKeys[command] = value
			if (value) keyboardActions[command]?.()
		},
		[keyboardActions, codeToAction],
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
