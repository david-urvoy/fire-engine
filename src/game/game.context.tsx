import { type Dexie } from 'dexie'
import { createContext, Suspense, useContext, useState, type PropsWithChildren } from 'react'
import { EntityManager as YukaEntityManager } from 'yuka'

import { NavigationProvider, NavMeshProvider } from '../ai'
import { DialogueProvider } from './conversation/dialogue/dialogue.context'
import { EntityControlsManager } from './entity/controls/entity-controls.manager'
import { EntityManager } from './entity/entity.manager'
import { QuestsProvider } from './quest'

export interface GameProviderProps {
	database: Dexie
}

interface GameContextValue extends GameProviderProps {
	entityManager: EntityManager
	controlsManager: EntityControlsManager
	yukaEntityManager: YukaEntityManager
}

const GameContext = createContext<GameContextValue | null>(null)

export function GameProvider({ database, children }: PropsWithChildren<GameProviderProps>) {
	const [entityManager] = useState(() => new EntityManager())
	const [controlsManager] = useState(() => new EntityControlsManager())
	const [yukaEntityManager] = useState(() => new YukaEntityManager())

	return (
		<Suspense fallback="Loading...">
			<GameContext.Provider
				value={{
					entityManager,
					controlsManager,
					yukaEntityManager,
					database,
				}}
			>
				<QuestsProvider>
					<NavMeshProvider>
						<NavigationProvider>
							<DialogueProvider>{children}</DialogueProvider>
						</NavigationProvider>
					</NavMeshProvider>
				</QuestsProvider>
			</GameContext.Provider>
		</Suspense>
	)
}

export function useGame() {
	const context = useContext(GameContext)

	if (!context) throw new Error('useGame must be used within a GameProvider')

	return context as GameContextValue
}
