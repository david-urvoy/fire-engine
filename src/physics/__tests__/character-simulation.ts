import RAPIER from '@dimforge/rapier3d-compat'
import type { RapierRigidBody } from '@react-three/rapier'
import { Vector3 } from 'three'

import { EntityControls } from '../../game/entity/controls/entity-controls.model'
import { Entity } from '../../game/entity/entity.model'
import { characterDimensions } from '../../game/game.constants'
import { GameLoopSystem } from '../../game/system/game-loop.system'
import type { GravityField } from '../gravity/gravity.system'
import { CharacterMotor } from '../motor/character-motor.model'

export const DELTA = 1 / 60
const { height, radius } = characterDimensions
export const PLANET_RADIUS = 20
const PLANET_GRAVITY = 5
export const PLANET_LANDING_DISTANCE = 3

export const planetField: GravityField = {
	landingDistance: PLANET_LANDING_DISTANCE,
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
	world.step()

	const entity = new Entity({
		id: 'character',
		size: characterDimensions,
		runtime: { rigidBody: body as unknown as RapierRigidBody },
	})
	const motor = new CharacterMotor(entity, world, RAPIER)
	const controls = new EntityControls(entity)
	const loop = new GameLoopSystem()
	loop.gravity.ambient.set(0, 0, 0)
	loop.gravity.register(entity)
	loop.controls.register(controls)
	loop.physic.register({ entity, move: (delta) => motor.move(delta) })

	const step = () => {
		loop.step(DELTA)
		world.step()
	}

	return { entity, controls, loop, world, step }
}
