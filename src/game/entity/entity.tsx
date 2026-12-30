import { useEffect, useState, type PropsWithChildren } from 'react'

import { useGame } from '../game.context'
import { useGameLoopSystem } from '../system/game-loop.context'
import { EntityControls } from './controls/entity-controls.model'
import { EntityProvider } from './entity.context'
import { Entity as EntityModel } from './entity.model'
import type { EntityRuntime, EntitySize } from './entity.types'

export type EntityProps = PropsWithChildren<{
	id: string
	name?: string
	/**
	 * Initial position, local to the parent. Children (visual, colliders, bodies) are placed
	 * relative to it. Read once at mount: use `teleportTo` to move the entity afterwards.
	 */
	position?: [number, number, number]
	size?: EntitySize
}>

export function Entity({ id, name, position, size, children }: EntityProps) {
	const { entityManager, controlsManager } = useGame()
	const { controls: controlSystem } = useGameLoopSystem()
	const [initialPosition] = useState(position)
	const [entity] = useState(
		() =>
			new EntityModel({
				id,
				name,
				size,
				initialPosition,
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
			<group ref={(object3D) => setRuntime({ object3D })} position={initialPosition}>
				{children}
			</group>
		</EntityProvider>
	)
}
