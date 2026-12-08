import type { ComponentType, ExoticComponent, ReactNode } from 'react'

export type MiniGameResolution<TResult> = {
	status: 'success' | 'failure'
	result: TResult
}

export type MiniGameOutcome<TResult> = MiniGameResolution<TResult> | { status: 'aborted' }

export type MiniGameControls<TResult> = {
	complete: (resolution: MiniGameResolution<TResult>) => void
	abort: () => void
}

/** Props received by any mini-game component. */
export type MiniGameProps<TConfig, TResult> = MiniGameControls<TResult> & {
	config: TConfig
}

export type MiniGameComponent<TConfig, TResult> =
	| ComponentType<MiniGameProps<TConfig, TResult>>
	| ExoticComponent<MiniGameProps<TConfig, TResult>>

export type MiniGameOptions = {
	title?: string
	/** Pause the game (physics, game loop, time) while the mini-game is open. */
	pauseGame?: boolean
	/** Allow the player to leave the mini-game (Escape key, close button): resolves as `aborted`. */
	dismissible?: boolean
}

export type MiniGameDefinition<TConfig, TResult> = MiniGameOptions & {
	component: MiniGameComponent<TConfig, TResult>
}

/**
 * A registry entry, with its config and result types bound to its render function.
 * `render` uses method syntax on purpose: it keeps any `MiniGame<C, R>` assignable to
 * `MiniGame<unknown, unknown>`, so that a registry can hold heterogeneous mini-games.
 */
export type MiniGame<TConfig, TResult> = MiniGameOptions & {
	render(config: TConfig, controls: MiniGameControls<TResult>): ReactNode
}

export type MiniGameConfig<T> = T extends MiniGame<infer TConfig, unknown> ? TConfig : never

export type MiniGameResult<T> = T extends MiniGame<unknown, infer TResult> ? TResult : never

export type MiniGameRequest<TResult> = Required<Omit<MiniGameOptions, 'title'>> & {
	id: string
	title?: string
	config: unknown
	render: (controls: MiniGameControls<TResult>) => ReactNode
}

export type MiniGameEvents = {
	mini_game_ended: { id: string; outcome: MiniGameOutcome<unknown> }
}
