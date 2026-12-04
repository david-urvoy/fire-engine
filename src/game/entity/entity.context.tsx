import type { RigidBody } from '@dimforge/rapier3d-compat'
import { createContext, useContext, type PropsWithChildren } from 'react'
import type { Object3D } from 'three'

import type { Animations } from '../../animation'
import type { EntityControls } from './controls/entity-controls.model'
import type { Entity } from './entity.model'

interface EntityContextType {
	id: string
	entity: Entity
	controls: EntityControls
	setRuntime: ({
		object3D,
		rigidBody,
		animations,
	}: {
		object3D?: Object3D | null
		rigidBody?: RigidBody | null
		animations?: Animations | null
	}) => void
}

const EntityContext = createContext<EntityContextType | null>(null)

export function EntityProvider({
	entity,
	controls,
	setRuntime,
	children,
}: PropsWithChildren<Omit<EntityContextType, 'id'>>) {
	return (
		<EntityContext.Provider value={{ id: entity.id, entity, controls, setRuntime }}>
			{children}
		</EntityContext.Provider>
	)
}

export function useEntity() {
	const context = useContext(EntityContext)

	if (!context) throw new Error('useEntity must be used inside EntityProvider')

	return context
}
