import RAPIER from '@dimforge/rapier3d-compat'
import type { RapierRigidBody } from '@react-three/rapier'
import { Vector3 } from 'three'

import { EntityControls } from '../../game/entity/controls/entity-controls.model'
import { Entity } from '../../game/entity/entity.model'
import { characterDimensions } from '../../game/game.constants'
import { GameLoopSystem } from '../../game/system/game-loop.system'
import { createCharacterController } from '../character-controller'
import type { GravityField } from '../gravity/gravity.system'
import { moveCharacter } from '../motor/use-character-movement'

export const DELTA = 1 / 60
const { height, radius } = characterDimensions
export const PLANET_RADIUS = 20
const PLANET_GRAVITY = 5

export const planetField: GravityField = {
	accelerationAt: (position, target) =>
		position.length() < PLANET_RADIUS * 3
			? target.copy(position).setLength(-PLANET_GRAVITY)
			: target.set(0, 0, 0),
}

export const initRapier = () => RAPIER.init()

export function createCharacter(position: Vector3, ...obstacles: RAPIER.ColliderDesc[]) {
	const world = new RAPIER.World({ x: 0, y: 0, z: 0 })
	world.timestep = DELTA
	obstacles.forEach((obstacle) => world.createCollider(obstacle))

	const body = world.createRigidBody(
		RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(
			position.x,
			position.y,
			position.z,
		),
	)
	world.createCollider(
		RAPIER.ColliderDesc.capsule(height / 2 - radius, radius).setTranslation(0, height / 2, 0),
		body,
	)
	const controller = createCharacterController(world)
	world.step()

	const entity = new Entity({
		id: 'character',
		runtime: { rigidBody: body as unknown as RapierRigidBody },
	})
	const controls = new EntityControls(entity)
	const loop = new GameLoopSystem()
	loop.gravity.ambient.set(0, 0, 0)
	loop.gravity.register(entity)
	loop.controls.register(controls)
	loop.physic.register({ entity, move: (delta) => moveCharacter(entity, controller, delta) })

	const step = () => {
		loop.step(DELTA)
		world.step()
	}

	return { entity, controls, loop, step }
}
