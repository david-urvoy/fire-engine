import type { RigidBody } from '@dimforge/rapier3d-compat'
import { useEffect, useMemo, useState, type PropsWithChildren } from 'react'
import type { Object3D } from 'three'

import type { Animations } from '../../animation/character-animation'
import { useGame } from '../game.context'
import { useGameLoopSystem } from '../system/game-loop.context'
import { EntityControls } from './controls/entity-controls.model'
import { EntityProvider } from './entity.context'
import { Entity as EntityModel } from './entity.model'

export type EntityProps = PropsWithChildren<{
	id: string
	position?: [number, number, number]
}>

export function Entity({ id, position, children }: EntityProps) {
	const { entityManager, controlsManager } = useGame()
	const { controls: controlSystem } = useGameLoopSystem()
	const [entity, setEntity] = useState(
		new EntityModel({
			id,
			initialPosition: position,
			runtime: { object3D: null, rigidBody: null, animations: null },
		}),
	)
	const controls = useMemo(() => new EntityControls(entity), [entity])
	const setRuntime = ({
		object3D,
		rigidBody,
		animations,
	}: {
		object3D?: Object3D | null
		rigidBody?: RigidBody | null
		animations?: Animations | null
	}) => {
		setEntity((entity) => {
			if (object3D !== undefined) entity.runtime.object3D = object3D
			if (rigidBody !== undefined) entity.runtime.rigidBody = rigidBody
			if (animations !== undefined) entity.runtime.animations = animations
			return entity
		})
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
