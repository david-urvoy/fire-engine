import { Vector3 } from 'three'
import { describe, expect, it, vi } from 'vitest'

import { GravitySystem } from '../../../physics/gravity/gravity.system'
import { PhysicSystem } from '../../../physics/physic.system'
import { GRAVITY_CONST, MAX_FRAME_DELTA } from '../../game.constants'
import { GameLoopSystem } from '../../system/game-loop.system'
import { ControlSystem } from '../controls/control.system'
import { EntityControls } from '../controls/entity-controls.model'
import { Entity } from '../entity.model'

const DELTA = 1 / 60

function createEntity() {
	return new Entity({
		id: 'test-entity',
		runtime: { rigidBody: null, object3D: null, animations: null },
	})
}

describe('ControlSystem', () => {
	it('should not steer entities without physic', () => {
		const controls = new EntityControls(createEntity()).moveTo(new Vector3(10, 0, 0), 1)
		const system = new ControlSystem()
		system.register(controls)

		system.step(DELTA)

		expect(controls.entity.getSpeed()).toBe(0)
	})

	it('should steer registered entities with physic', () => {
		const entity = createEntity()
		const controls = new EntityControls(entity).moveTo(new Vector3(10, 0, 0), 1)
		new PhysicSystem().register({ entity })
		const system = new ControlSystem()
		system.register(controls)

		system.step(DELTA)

		expect(entity.velocity.x).toBeGreaterThan(0)
	})

	it('should stop steering once unregistered', () => {
		const entity = createEntity()
		const controls = new EntityControls(entity).moveTo(new Vector3(10, 0, 0), 1)
		new PhysicSystem().register({ entity })
		const system = new ControlSystem()
		system.register(controls)
		system.unregister(controls)

		system.step(DELTA)

		expect(entity.getSpeed()).toBe(0)
	})
})

describe('ControlSystem obstacles', () => {
	it('should make navigating entities steer around registered obstacles', () => {
		const entity = createEntity()
		const obstacle = new Entity({
			id: 'obstacle',
			initialPosition: [0, 0, -1],
			runtime: { rigidBody: null, object3D: null, animations: null },
		})
		const controls = new EntityControls(entity).follow([new Vector3(0, 0, -5)], 1, {
			avoidObstacles: true,
		})
		new PhysicSystem().register({ entity })
		const system = new ControlSystem()
		system.register(controls)
		system.addObstacle(entity)
		system.addObstacle(obstacle)

		system.step(DELTA)
		const avoiding = entity.velocity.x

		system.removeObstacle(obstacle)
		entity.velocity.set(0, 0, 0)
		system.step(DELTA)

		expect(avoiding).not.toBe(0)
		expect(entity.velocity.x).toBe(0)
	})

	it('should ignore disabled obstacles and not steer disabled entities', () => {
		const entity = createEntity()
		const obstacle = new Entity({
			id: 'obstacle',
			initialPosition: [0, 0, -1],
			runtime: { rigidBody: null, object3D: null, animations: null },
		}).disable()
		const controls = new EntityControls(entity).follow([new Vector3(0, 0, -5)], 1, {
			avoidObstacles: true,
		})
		new PhysicSystem().register({ entity })
		const system = new ControlSystem()
		system.register(controls)
		system.addObstacle(obstacle)

		system.step(DELTA)
		expect(entity.velocity.x).toBe(0)

		entity.disable()
		system.step(DELTA)
		expect(entity.getSpeed()).toBe(0)
	})
})

describe('PhysicSystem', () => {
	it('should not assume a newly registered entity is grounded', () => {
		const entity = createEntity()
		const physic = new PhysicSystem()
		const gravity = new GravitySystem()
		physic.register({ entity })
		gravity.register(entity)

		gravity.step(DELTA)

		expect(entity.physic?.isGrounded).toBe(false)
		expect(entity.velocity.y).toBeLessThan(0)
	})

	it('should not move a still entity', () => {
		const entity = createEntity()
		const move = vi.fn()
		const system = new PhysicSystem()
		system.register({ entity, move })

		system.step(DELTA)

		expect(move).not.toHaveBeenCalled()
	})

	it('should move a still entity with a pending teleport', () => {
		const entity = createEntity().teleportTo(new Vector3(1, 2, 3))
		const move = vi.fn()
		const system = new PhysicSystem()
		system.register({ entity, move })

		system.step(DELTA)

		expect(move).toHaveBeenCalledOnce()
	})

	it('should not move a disabled entity', () => {
		const entity = createEntity()
		const move = vi.fn()
		const system = new PhysicSystem()
		system.register({ entity, move })
		entity.disable()
		entity.velocity.set(1, 0, 0)

		system.step(DELTA)

		expect(move).not.toHaveBeenCalled()
	})

	it('should pass delta to move without altering velocity', () => {
		const entity = createEntity()
		entity.velocity.set(60, 0, 0)
		const move = vi.fn()
		const system = new PhysicSystem()
		system.register({ entity, move })

		system.step(DELTA)

		expect(move).toHaveBeenCalledWith(DELTA)
		expect(entity.velocity.x).toBe(60)
	})
})

describe('GravitySystem', () => {
	function fallingEntity() {
		const entity = createEntity()
		new PhysicSystem().register({ entity })
		const gravity = new GravitySystem()
		gravity.register(entity)
		return { entity, gravity }
	}

	it.each([30, 60, 144])('should reach g after one second at %i fps', (fps) => {
		const { entity, gravity } = fallingEntity()

		for (let i = 0; i < fps; i++) gravity.step(1 / fps)

		expect(entity.velocity.y).toBeCloseTo(-9.81, 5)
	})

	it('should not pull a disabled entity', () => {
		const { entity, gravity } = fallingEntity()
		entity.disable()

		gravity.step(DELTA)

		expect(entity.velocity.y).toBe(0)
	})

	it('should stop falling once grounded', () => {
		const { entity, gravity } = fallingEntity()
		gravity.step(DELTA)
		if (entity.physic) entity.physic.isGrounded = true

		gravity.step(DELTA)

		expect(entity.velocity.y).toBe(0)
	})
})

describe('GameLoopSystem', () => {
	it('should cap a long frame so a loading hitch cannot push entities through the floor', () => {
		const entity = createEntity()
		const move = vi.fn()
		const loop = new GameLoopSystem()
		loop.physic.register({ entity, move })
		loop.gravity.register(entity)

		loop.step(3)

		expect(entity.velocity.y).toBeCloseTo(-GRAVITY_CONST * MAX_FRAME_DELTA, 5)
		expect(move).toHaveBeenCalledWith(MAX_FRAME_DELTA)
	})

	it('should keep short frames untouched', () => {
		const entity = createEntity()
		const move = vi.fn()
		const loop = new GameLoopSystem()
		loop.physic.register({ entity, move })
		loop.gravity.register(entity)

		loop.step(DELTA)

		expect(move).toHaveBeenCalledWith(DELTA)
	})
})
