import { Vector3 } from 'three'
import { describe, expect, it, vi } from 'vitest'

import { GravitySystem } from '../../../physics/gravity/gravity.system'
import { PhysicSystem } from '../../../physics/physic.system'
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

	it('should scale velocity by delta before moving', () => {
		const entity = createEntity()
		entity.velocity.set(60, 0, 0)
		const system = new PhysicSystem()
		system.register({ entity, move: () => expect(entity.velocity.x).toBeCloseTo(1) })

		system.step(DELTA)

		expect(entity.velocity.x).toBeCloseTo(1)
	})
})
