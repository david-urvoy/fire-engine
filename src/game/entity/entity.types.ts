import type { RapierRigidBody } from '@react-three/rapier'
import type { Object3D } from 'three'

import type { Animations } from '../../animation/character-animation'

export interface EntitySize {
	height: number
	radius: number
}

export interface EntityRuntime {
	rigidBody?: RapierRigidBody | null
	/** The `Entity` root group, carrying the entity position. */
	object3D?: Object3D | null
	animations?: Animations | null
}
