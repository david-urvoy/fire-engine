import { useSnapshot } from 'valtio'

import { game } from '../../../game/game.store'
import { useZone } from './zone.context'

export function usePlayerInZone() {
	const { controlledCharacter } = useSnapshot(game)
	const characters = useSnapshot(useZone().characters)

	return characters.has(controlledCharacter)
}
