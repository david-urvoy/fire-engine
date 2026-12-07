import { Suspense, useState, type PropsWithChildren } from 'react'

import { NavigationProvider, NavMeshProvider } from '../ai'
import { DialogueProvider } from './conversation/dialogue/dialogue.context'
import { EntityControlsManager } from './entity/controls/entity-controls.manager'
import { EntityManager } from './entity/entity.manager'
import { GameContext, type GameProviderProps } from './game.context'
import { QuestsProvider } from './quest/quest.context'

export function GameProvider({ database, children }: PropsWithChildren<GameProviderProps>) {
	const [entityManager] = useState(() => new EntityManager())
	const [controlsManager] = useState(() => new EntityControlsManager())

	return (
		<Suspense fallback="Loading...">
			<GameContext.Provider
				value={{
					entityManager,
					controlsManager,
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
