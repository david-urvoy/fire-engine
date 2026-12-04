import { useGame } from '../game.context'
import { game } from '../game.store'

export function usePlayer() {
	const { controlsManager } = useGame()

	return () => controlsManager.get(game.controlledCharacter)
}
