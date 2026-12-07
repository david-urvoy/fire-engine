import { type Dexie } from 'dexie'
import { createContext, useContext } from 'react'

import type { EntityControlsManager } from './entity/controls/entity-controls.manager'
import type { EntityManager } from './entity/entity.manager'

export interface GameProviderProps {
	database: Dexie
}

export interface GameContextValue extends GameProviderProps {
	entityManager: EntityManager
	controlsManager: EntityControlsManager
}

export const GameContext = createContext<GameContextValue | null>(null)

export function useGame() {
	const context = useContext(GameContext)

	if (!context) throw new Error('useGame must be used within a GameProvider')

	return context
}
