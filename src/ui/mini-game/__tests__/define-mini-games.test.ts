import { afterEach, describe, expect, expectTypeOf, it, vi } from 'vitest'

import { eventBus } from '../../../game/game.events'
import { game } from '../../../game/game.store'
import { defineMiniGame, defineMiniGames } from '../define-mini-games'
import type { MiniGameControls, MiniGameOutcome, MiniGameProps } from '../mini-game.types'

type SudokuConfig = { difficulty: 'easy' | 'hard' }
type SudokuResult = { time: number }

function Sudoku({ config }: MiniGameProps<SudokuConfig, SudokuResult>) {
	return config.difficulty
}
function Reflex({ config }: MiniGameProps<undefined, number>) {
	return config
}

let controls: MiniGameControls<string> | null = null

const miniGames = defineMiniGames({
	sudoku: defineMiniGame({ component: Sudoku, title: 'Sudoku' }),
	reflex: defineMiniGame({ component: Reflex, pauseGame: false, dismissible: false }),
	spy: {
		render(_config: undefined, received: MiniGameControls<string>) {
			controls = received
			return null
		},
	},
})

afterEach(() => {
	miniGames.abort()
	game.resume()
	controls = null
})

describe('defineMiniGames', () => {
	it('should type open() from the registry', () => {
		expectTypeOf(miniGames.open<'sudoku'>)
			.parameter(1)
			.toEqualTypeOf<SudokuConfig>()
		expectTypeOf(miniGames.open<'sudoku'>).returns.toEqualTypeOf<
			Promise<MiniGameOutcome<SudokuResult>>
		>()
		expectTypeOf(miniGames.open<'reflex'>).returns.toEqualTypeOf<Promise<MiniGameOutcome<number>>>()

		// @ts-expect-error unknown mini-game
		expect(() => miniGames.open('nope')).toThrow()
		// @ts-expect-error missing config
		void miniGames.open('sudoku')
		// @ts-expect-error invalid config
		void miniGames.open('sudoku', { difficulty: 'medium' })
	})

	it('should expose the active mini-game and apply registry defaults then overrides', () => {
		void miniGames.open('sudoku', { difficulty: 'easy' })
		expect(game.interface.miniGame.active).toMatchObject({
			id: 'sudoku',
			title: 'Sudoku',
			config: { difficulty: 'easy' },
			pauseGame: true,
			dismissible: true,
		})

		void miniGames.open('reflex', undefined, { title: 'Quick!' })
		expect(game.interface.miniGame.active).toMatchObject({
			id: 'reflex',
			title: 'Quick!',
			pauseGame: false,
			dismissible: false,
		})
	})

	it('should pause the game without opening the pause menu, unless pauseGame is false', () => {
		void miniGames.open('sudoku', { difficulty: 'easy' })
		expect(game.isPaused).toBe(true)
		expect(game.interface.pauseMenu.isActive).toBe(false)
		expect(game.uiMode).toBe('miniGame')

		void miniGames.open('reflex')
		expect(game.isPaused).toBe(false)
		expect(game.uiMode).toBe('miniGame')

		game.pause()
		expect(game.uiMode).toBe('pause')
	})

	it('should resolve the promise and emit mini_game_ended on completion', async () => {
		const listener = vi.fn()
		const unsubscribe = eventBus.on('mini_game_ended', listener)

		const outcome = miniGames.open('spy')
		controls?.complete({ status: 'success', result: 'done' })
		controls?.complete({ status: 'failure', result: 'ignored' })

		await expect(outcome).resolves.toEqual({ status: 'success', result: 'done' })
		expect(listener).toHaveBeenCalledOnce()
		expect(listener).toHaveBeenCalledWith({
			id: 'spy',
			outcome: { status: 'success', result: 'done' },
		})
		expect(game.interface.miniGame.active).toBeNull()
		expect(game.uiMode).toBe('gameplay')

		unsubscribe()
	})

	it('should abort the open mini-game when another one is opened', async () => {
		const first = miniGames.open('sudoku', { difficulty: 'hard' })
		void miniGames.open('reflex')

		await expect(first).resolves.toEqual({ status: 'aborted' })
		expect(game.interface.miniGame.active?.id).toBe('reflex')
	})
})
