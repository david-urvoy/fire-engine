import RAPIER from '@dimforge/rapier3d-compat'
import { Quaternion, Vector3 } from 'three'
import { beforeAll, describe, expect, it } from 'vitest'

import { createCharacter, DELTA, initRapier, PLANET_RADIUS } from './character-simulation'

type Simulation = ReturnType<typeof createCharacter>

const ball = () => RAPIER.ColliderDesc.ball(PLANET_RADIUS)
const cube = () => RAPIER.ColliderDesc.cuboid(PLANET_RADIUS, PLANET_RADIUS, PLANET_RADIUS)

function createAsteroid({ loop, world }: Simulation, shape = ball()) {
	const asteroid = world.createRigidBody(
		RAPIER.RigidBodyDesc.dynamic()
			.setLinvel(0.6, 0.2, -0.3)
			.setAngvel({ x: 0.02, y: 0.04, z: 0.03 })
			.setCanSleep(false),
	)
	world.createCollider(shape.setSolverGroups(0), asteroid)
	loop.gravity.addField({
		accelerationAt: (position, target) =>
			target.copy(position).sub(asteroid.translation()).setLength(-5),
	})
	return asteroid
}

function createLocalFrame(body: RAPIER.RigidBody) {
	const toLocal = () => new Quaternion().copy(body.rotation()).invert()
	return {
		position: (point: Vector3) => point.clone().sub(body.translation()).applyQuaternion(toLocal()),
		rotation: (rotation: Quaternion) => toLocal().multiply(rotation),
	}
}

beforeAll(initRapier)

describe('moving ground', () => {
	it('should carry a still character, which keeps its place and its heading on a slope', () => {
		const simulation = createCharacter(new Vector3(5, PLANET_RADIUS, 0))
		const { entity, step } = simulation
		const local = createLocalFrame(createAsteroid(simulation, cube()))
		for (let i = 0; i < 60; i++) step()
		const landing = local.position(entity.position)
		const heading = local.rotation(entity.rotation)

		for (let i = 0; i < 1200; i++) {
			step()
			expect(entity.physic?.isGrounded).toBe(true)
		}

		expect(local.position(entity.position).distanceTo(landing)).toBeLessThan(0.01)
		expect(local.rotation(entity.rotation).angleTo(heading)).toBeLessThan(0.02)
		expect(entity.getSpeed()).toBeCloseTo(0)
	})

	it('should let a character walk at its usual speed', () => {
		const simulation = createCharacter(new Vector3(5, PLANET_RADIUS, 0))
		const { controls, entity, step } = simulation
		const local = createLocalFrame(createAsteroid(simulation))
		for (let i = 0; i < 60; i++) step()

		let distance = 0
		for (let i = 0; i < 300; i++) {
			const before = local.position(entity.position)
			controls.moveBy(new Vector3(0, 0, 8).applyQuaternion(entity.rotation), 4)
			step()
			distance += local.position(entity.position).distanceTo(before)
			expect(entity.physic?.isGrounded).toBe(true)
		}

		expect(distance / (300 * DELTA)).toBeCloseTo(4, 0)
	})

	it('should let go of a still character teleported elsewhere', () => {
		const simulation = createCharacter(new Vector3(5, PLANET_RADIUS, 0))
		const { entity, step } = simulation
		createAsteroid(simulation)
		for (let i = 0; i < 60; i++) step()
		simulation.loop.gravity.unregister(entity)

		entity.teleportTo(new Vector3(0, 100, 0))
		for (let i = 0; i < 60; i++) step()

		expect(entity.position.distanceTo(new Vector3(0, 100, 0))).toBeLessThan(0.02)
	})
})
