import { useEffect, useState, type PropsWithChildren } from 'react'

import { useGame } from '../game.context'
import { useGameLoopSystem } from '../system/game-loop.context'
import { EntityControls } from './controls/entity-controls.model'
import { EntityProvider } from './entity.context'
import { Entity as EntityModel } from './entity.model'
import type { EntityRuntime } from './entity.types'

export type EntityProps = PropsWithChildren<{
	id: string
	position?: [number, number, number]
}>

export function Entity({ id, position, children }: EntityProps) {
	const { entityManager, controlsManager } = useGame()
	const { controls: controlSystem } = useGameLoopSystem()
	const [entity] = useState(
		() =>
			new EntityModel({
				id,
				initialPosition: position,
				runtime: { object3D: null, rigidBody: null, animations: null },
			}),
	)
	const [controls] = useState(() => new EntityControls(entity))
	const setRuntime = (runtime: EntityRuntime) => {
		entity.setRuntime(runtime)
	}

	useEffect(() => {
		entityManager.add(entity)
		controlsManager.add(controls)
		controlSystem.register(controls)

		return () => {
			entityManager.delete(entity)
			controlsManager.delete(controls)
			controlSystem.unregister(controls)
		}
	}, [id, entity, controls, entityManager, controlsManager, controlSystem])

	return (
		<EntityProvider entity={entity} controls={controls} setRuntime={setRuntime}>
			{children}
		</EntityProvider>
	)
}
