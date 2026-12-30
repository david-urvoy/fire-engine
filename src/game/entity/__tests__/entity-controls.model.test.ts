import type { RapierRigidBody } from '@react-three/rapier'
import { Object3D, Vector3 } from 'three'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { TURN_SMOOTHING, TURN_SPEED } from '../../game.constants'
import { EntityControls } from '../controls/entity-controls.model'
import { Entity } from '../entity.model'

const DELTA = 1 / 60

function createEntity(initialPosition?: [number, number, number]) {
	return new Entity({
		id: 'test-entity',
		name: 'Test Entity',
		initialPosition,
		runtime: { rigidBody: null, object3D: null, animations: null },
	})
}

function fakeRigidBody(translation: { x: number; y: number; z: number }, isValid = true) {
	const body = { translation: () => translation, isValid: () => isValid }
	return body as unknown as RapierRigidBody
}

describe('Entity', () => {
	it('should not carry any gameplay intention', () => {
		const entity = createEntity()

		expect(entity).not.toHaveProperty('controls')
		expect(entity).not.toHaveProperty('navigation')
	})

	it('should be a point unless it is given a size', () => {
		const size = { height: 1.5, radius: 0.2 }

		expect(createEntity().size).toEqual({ height: 0, radius: 0 })
		expect(new Entity({ id: 'child', size, runtime: {} }).size).toEqual(size)
	})

	it('should store then clear a pending teleport', () => {
		const entity = createEntity()
		const target = new Vector3(1, 2, 3)

		entity.teleportTo(target)
		expect(entity.pendingTeleport).toEqual(target)
		expect(entity.pendingTeleport).not.toBe(target)

		entity.teleportTo(undefined)
		expect(entity.pendingTeleport).toBeUndefined()
	})

	it('should read its position from the rigid body, then the object, then its initial position', () => {
		const entity = createEntity([1, 0, 0])
		expect(entity.position).toEqual(new Vector3(1, 0, 0))

		const parent = new Object3D()
		parent.position.set(0, 0, 10)
		const object3D = new Object3D()
		object3D.position.set(2, 0, 0)
		parent.add(object3D)
		entity.runtime.object3D = object3D
		expect(entity.position).toEqual(new Vector3(2, 0, 10))

		entity.runtime.rigidBody = fakeRigidBody({ x: 3, y: 4, z: 5 })
		expect(entity.position).toEqual(new Vector3(3, 4, 5))
	})

	it('should convert local positions to world coordinates', () => {
		const entity = createEntity([1, 0, 0])
		expect(entity.localToWorld([0, 1, 0])).toEqual(new Vector3(1, 1, 0))

		const parent = new Object3D()
		parent.position.set(0, 0, 10)
		const object3D = new Object3D()
		object3D.position.set(2, 0, 0)
		parent.add(object3D)
		entity.runtime.object3D = object3D
		expect(entity.localToWorld([0, 1, 0])).toEqual(new Vector3(2, 1, 10))
	})

	it('should ignore a removed rigid body', () => {
		const entity = createEntity([1, 0, 0])
		entity.runtime.rigidBody = fakeRigidBody({ x: 3, y: 4, z: 5 }, false)

		expect(entity.position).toEqual(new Vector3(1, 0, 0))
	})

	it('should leave and rejoin the world when disabled then enabled', () => {
		const entity = createEntity()
		const setEnabled = vi.fn()
		entity.runtime.rigidBody = { setEnabled } as unknown as RapierRigidBody
		entity.runtime.object3D = new Object3D()
		entity.velocity.set(1, 2, 3)

		entity.disable()
		expect(entity.isEnabled).toBe(false)
		expect(entity.velocity.length()).toBe(0)
		expect(setEnabled).toHaveBeenLastCalledWith(false)
		expect(entity.runtime.object3D.visible).toBe(false)

		entity.enable()
		expect(entity.isEnabled).toBe(true)
		expect(setEnabled).toHaveBeenLastCalledWith(true)
		expect(entity.runtime.object3D.visible).toBe(true)
	})

	it.each([30, 60, 144])('should turn at the same pace at %i fps', (fps) => {
		const entity = createEntity()
		const right = new Vector3(1, 0, 0)

		for (let i = 0; i < fps / 2; i++) entity.turnTowards(right, 1 / fps)

		const facing = new Vector3(0, 0, 1).applyQuaternion(entity.rotation)
		const quarterTurn = Math.PI / 2
		expect(facing.angleTo(right)).toBeCloseTo(quarterTurn * Math.exp(-TURN_SMOOTHING / 2), 5)
	})
})

describe('EntityControls', () => {
	let entity: Entity
	let controls: EntityControls

	beforeEach(() => {
		entity = createEntity()
		controls = new EntityControls(entity)
	})

	it('should wrap its entity', () => {
		expect(controls.entity).toBe(entity)
		expect(controls.id).toBe(entity.id)
	})

	describe('moveTo', () => {
		it('should set target position and speed', () => {
			const target = new Vector3(10, 0, 0)

			controls.moveTo(target, 0.5)

			expect(controls.target).toEqual(target)
			expect(controls.speed).toBe(0.5)
		})

		it('should set isMoving to true', () => {
			controls.moveTo(new Vector3(10, 0, 10), 0.5)

			expect(controls.isMoving).toBe(true)
		})

		it('should handle negative target coordinates', () => {
			const target = new Vector3(-10, 0, -10)

			controls.moveTo(target, 0.8)

			expect(controls.target).toEqual(target)
			expect(controls.speed).toBe(0.8)
			expect(controls.isMoving).toBe(true)
		})
	})

	describe('moveBy', () => {
		it('should move entity by delta relative to current position', () => {
			const delta = new Vector3(5, 0, 5)

			controls.moveBy(delta, 1)

			expect(controls.target.x).toBe(delta.x)
			expect(controls.target.y).toBe(delta.y)
			expect(controls.target.z).toBe(delta.z)
			expect(controls.speed).toBe(1)
		})

		it('should be chainable', () => {
			expect(controls.moveBy(new Vector3(1, 0, 1))).toBe(controls)
		})
	})

	describe('step', () => {
		it('should stop horizontal velocity when not moving', () => {
			entity.velocity.set(1, 2, 3)

			controls.step(DELTA)

			expect(entity.velocity.x).toBe(0)
			expect(entity.velocity.y).toBe(2)
			expect(entity.velocity.z).toBe(0)
		})

		it('should steer velocity toward the target', () => {
			controls.moveTo(new Vector3(10, 0, 0), 1)

			controls.step(DELTA)

			expect(entity.velocity.x).toBeGreaterThan(0)
			expect(entity.velocity.y).toBe(0)
			expect(entity.velocity.z).toBe(0)
			expect(controls.hasReached).toBe(false)
		})

		it('should keep vertical velocity while steering', () => {
			entity.velocity.y = -3
			controls.moveTo(new Vector3(10, 0, 0), 1)

			controls.step(DELTA)

			expect(entity.velocity.y).toBe(-3)
		})

		it.each([30, 60, 144])('should converge to the requested speed at %i fps', (fps) => {
			controls.moveTo(new Vector3(100, 0, 0), 2)

			for (let i = 0; i < fps; i++) controls.step(1 / fps)

			expect(entity.velocity.x).toBeCloseTo(2, 5)
		})

		it('should not overshoot the target', () => {
			controls.moveTo(new Vector3(0.1, 0, 0), 100)

			controls.step(DELTA)

			expect(entity.velocity.x * DELTA).toBeLessThanOrEqual(0.1)
		})

		it('should stop once the last target is reached', () => {
			entity.velocity.set(1, 0, 1)
			controls.moveTo(new Vector3(0.01, 0, 0), 1)

			controls.step(DELTA)

			expect(entity.velocity.x).toBe(0)
			expect(entity.velocity.z).toBe(0)
		})

		it('should flag the target as reached and stop moving', () => {
			controls.moveTo(new Vector3(0.01, 0, 0), 1)

			controls.step(DELTA)

			expect(controls.hasReached).toBe(true)
			expect(controls.isMoving).toBe(false)
			expect(entity.getSpeed()).toBe(0)
		})

		it('should face its velocity', () => {
			controls.moveTo(new Vector3(10, 0, 0), 1)

			for (let i = 0; i < 60; i++) controls.step(DELTA)

			expect(new Vector3(0, 0, 1).applyQuaternion(entity.rotation).x).toBeCloseTo(1, 3)
		})
	})

	describe('face', () => {
		const directions = { left: new Vector3(1, 0, 0), behind: new Vector3(0, 0, -1) }
		const facing = () => new Vector3(0, 0, 1).applyQuaternion(entity.rotation)
		const stepFor = (duration: number, fps: number) => {
			for (let i = 0; i < Math.round(duration * fps); i++) controls.step(1 / fps)
		}

		it.each([30, 60, 144])('should turn at a constant speed at %i fps', (fps) => {
			controls.face(directions.behind)

			for (const elapsed of [1 / 6, 2 / 6, 3 / 6]) {
				stepFor(1 / 6, fps)
				expect(Math.PI - facing().angleTo(directions.behind)).toBeCloseTo(TURN_SPEED * elapsed, 5)
			}
		})

		it('should take a time proportional to the angle', () => {
			const slightly = new Vector3(Math.sin(0.2), 0, Math.cos(0.2))
			controls.face(slightly)
			stepFor(0.2 / TURN_SPEED + DELTA, 60)
			expect(facing().angleTo(slightly)).toBeCloseTo(0, 5)

			controls.face(directions.behind)
			stepFor(0.2 / TURN_SPEED + DELTA, 60)
			expect(facing().angleTo(directions.behind)).toBeGreaterThan(2)
		})

		it('should stay upright and on the spot when the target is higher', () => {
			controls.face(new Vector3(3, 2, 0))

			stepFor(Math.PI / TURN_SPEED, 60)

			expect(new Vector3(0, 1, 0).applyQuaternion(entity.rotation).y).toBeCloseTo(1)
			expect(entity.getSpeed()).toBe(0)
		})

		it('should give up when walking away', () => {
			controls.face(directions.left)
			controls.moveTo(new Vector3(0, 0, 0.1), 1)
			controls.step(DELTA)
			entity.runtime.object3D = new Object3D()
			entity.runtime.object3D.position.set(0, 0, 0.1)

			stepFor(Math.PI / TURN_SPEED, 60)

			expect(controls.hasReached).toBe(true)
			expect(facing().x).toBeCloseTo(0)
		})
	})

	describe('follow', () => {
		let object3D: Object3D

		beforeEach(() => {
			object3D = new Object3D()
			entity.runtime.object3D = object3D
		})

		const path = [new Vector3(0, 0, 0), new Vector3(5, 0, 0), new Vector3(5, 0, 5)]

		it('should target the first waypoint and start moving', () => {
			controls.follow(path, 2)

			expect(controls.target).toEqual(path[0])
			expect(controls.speed).toBe(2)
			expect(controls.isMoving).toBe(true)
		})

		it('should ignore an empty path', () => {
			controls.moveTo(new Vector3(1, 0, 1), 1)
			controls.follow([], 2)

			expect(controls.target).toEqual(new Vector3(1, 0, 1))
			expect(controls.speed).toBe(1)
		})

		it('should advance to the next waypoint once reached', () => {
			controls.follow(path, 1)

			controls.step(DELTA)
			expect(controls.target).toEqual(path[1])

			object3D.position.copy(path[1]!)
			controls.step(DELTA)
			expect(controls.target).toEqual(path[2])
		})

		it('should pass through a waypoint repeated under its feet', () => {
			const here = new Vector3(0, 0, 0)
			controls.follow([here, here, here], 1)

			controls.step(DELTA)

			expect(entity.velocity).toEqual(here)
		})

		it('should only flag the last waypoint as reached', () => {
			controls.follow(path, 1)

			controls.step(DELTA)
			object3D.position.copy(path[1]!)
			controls.step(DELTA)

			expect(controls.hasReached).toBe(false)
			expect(controls.isMoving).toBe(true)
		})

		it('should steer around obstacles only when asked to', () => {
			const obstacle = { position: { x: 0, z: -1 }, velocity: { x: 0, z: 0 } }

			controls.follow([new Vector3(0, 0, -5)], 1)
			controls.step(DELTA, [obstacle])
			expect(entity.velocity.x).toBe(0)

			controls.follow([new Vector3(0, 0, -5)], 1, { avoidObstacles: true })
			controls.step(DELTA, [obstacle])
			expect(entity.velocity.x).not.toBe(0)
		})

		it('should not avoid itself', () => {
			controls.follow([new Vector3(0, 0, -5)], 1, { avoidObstacles: true })
			controls.step(DELTA, [entity])

			expect(entity.velocity.x).toBe(0)
		})

		it('should stop avoiding when given a direct target', () => {
			controls.follow([new Vector3(0, 0, -5)], 1, { avoidObstacles: true })
			controls.moveTo(new Vector3(0, 0, -5), 1)

			expect(controls.avoidsObstacles).toBe(false)
		})

		it('should drop the previous path when given a new target', () => {
			controls.follow(path, 1)
			controls.moveTo(new Vector3(0, 0, 0), 1)

			controls.step(DELTA)

			expect(controls.target).toEqual(new Vector3(0, 0, 0))
			expect(controls.hasReached).toBe(true)
		})

		it('should stay on the last waypoint', () => {
			controls.follow(path, 1)
			for (const waypoint of path) {
				object3D.position.copy(waypoint)
				controls.step(DELTA)
			}

			controls.step(DELTA)

			expect(controls.target).toEqual(path[2])
			expect(controls.hasReached).toBe(true)
		})
	})
})
