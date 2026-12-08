import { miniGameStore } from './mini-game.store'
import type {
	MiniGame,
	MiniGameConfig,
	MiniGameDefinition,
	MiniGameOptions,
	MiniGameOutcome,
	MiniGameResult,
} from './mini-game.types'

/** Binds a mini-game component to its config and result types. */
export function defineMiniGame<TConfig, TResult>({
	component: Component,
	...options
}: MiniGameDefinition<TConfig, TResult>): MiniGame<TConfig, TResult> {
	return {
		...options,
		render: (config, controls) => <Component config={config} {...controls} />,
	}
}

export type MiniGameRegistry = Record<string, MiniGame<unknown, unknown>>

type OpenArguments<TConfig> = [undefined] extends [TConfig]
	? [config?: TConfig, options?: MiniGameOptions]
	: [config: TConfig, options?: MiniGameOptions]

/**
 * Declares the game's mini-games and returns a typed `open` function.
 * The modal itself is rendered by `<Interface>`.
 */
export function defineMiniGames<const TRegistry extends MiniGameRegistry>(registry: TRegistry) {
	function open<K extends keyof TRegistry & string>(
		id: K,
		...args: OpenArguments<MiniGameConfig<TRegistry[K]>>
	): Promise<MiniGameOutcome<MiniGameResult<TRegistry[K]>>>
	function open(
		id: string,
		config?: unknown,
		options: MiniGameOptions = {},
	): Promise<MiniGameOutcome<unknown>> {
		const miniGame = registry[id]
		if (!miniGame) throw new Error(`Unknown mini-game "${id}"`)

		return miniGameStore.start({
			id,
			title: options.title ?? miniGame.title,
			pauseGame: options.pauseGame ?? miniGame.pauseGame ?? true,
			dismissible: options.dismissible ?? miniGame.dismissible ?? true,
			config,
			render: (controls) => miniGame.render(config, controls),
		})
	}

	return {
		registry,
		open,
		abort: miniGameStore.abort,
	}
}
