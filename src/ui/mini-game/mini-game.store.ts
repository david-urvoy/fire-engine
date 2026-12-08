import type { ReactNode } from 'react'
import { proxy } from 'valtio'

import { pointer } from '../../camera/lock/pointer-lock.store'
import { eventBus } from '../../game/game.events'
import type { MiniGameOutcome, MiniGameRequest } from './mini-game.types'

export type ActiveMiniGame = {
	sessionId: number
	id: string
	title?: string
	config: unknown
	pauseGame: boolean
	dismissible: boolean
}

type MiniGameSession = {
	element: ReactNode
	abort: () => void
}

/** Non-reactive: React elements and resolvers never enter the valtio proxy. */
const sessions = new Map<number, MiniGameSession>()
let nextSessionId = 1

export const miniGameStore = proxy({
	active: null as ActiveMiniGame | null,

	/** Opens a mini-game. Only one at a time: an already open one is aborted. */
	start<TResult>({
		render,
		...request
	}: MiniGameRequest<TResult>): Promise<MiniGameOutcome<TResult>> {
		miniGameStore.abort()

		const sessionId = nextSessionId++

		return new Promise((resolve) => {
			let isSettled = false

			const settle = (outcome: MiniGameOutcome<TResult>) => {
				if (isSettled) return
				isSettled = true

				sessions.delete(sessionId)
				if (miniGameStore.active?.sessionId === sessionId) {
					miniGameStore.active = null
					pointer.lock()
				}

				resolve(outcome)
				eventBus.emit('mini_game_ended', { id: request.id, outcome })
			}

			const abort = () => settle({ status: 'aborted' })

			sessions.set(sessionId, {
				element: render({ complete: settle, abort }),
				abort,
			})
			miniGameStore.active = { sessionId, ...request }
			pointer.unlock()
		})
	},

	abort() {
		const sessionId = miniGameStore.active?.sessionId
		if (sessionId === undefined) return

		sessions.get(sessionId)?.abort()
	},
})

export function getMiniGameElement(sessionId: number): ReactNode {
	return sessions.get(sessionId)?.element ?? null
}
