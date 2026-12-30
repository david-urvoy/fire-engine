import { Quaternion, Vector3 } from 'three'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { GravitySystem, type GravityField } from '../../../physics/gravity/gravity.system'
import { PhysicSystem } from '../../../physics/physic.system'
import { createDialogue } from '../../conversation/dialogue/dialogue.model'
import { dialogueStore } from '../../conversation/dialogue/dialogue.store'
import { GRAVITY_CONST, LANDING_DISTANCE, MAX_FRAME_DELTA, UP } from '../../game.constants'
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

describe('ControlSystem during a dialogue', () => {
	const target = new Vector3(10, 0, 0)

	function walkingEntity() {
		const entity = createEntity()
		const controls = new EntityControls(entity)
		new PhysicSystem().register({ entity })
		const system = new ControlSystem()
		system.register(controls)
		return { entity, controls, system }
	}

	function startDialogue(characterId: string, isNpcOnly = false) {
		createDialogue({
			id: 'greeting',
			participants: [{ id: characterId }],
			entryNodeId: 'start',
			nodes: { start: { lines: [{ speakerId: characterId, text: 'Hello' }] } },
			isNpcOnly,
		})
	}

	function endDialogues() {
		dialogueStore.active?.end()
		Array.from(dialogueStore.all).forEach((dialogue) => dialogue.end())
	}

	const kinds = [
		{ kind: 'with the player', isNpcOnly: false },
		{ kind: 'between npcs', isNpcOnly: true },
	]

	beforeEach(() => {
		vi.stubGlobal('Temporal', { Now: { instant: () => ({ epochMilliseconds: 0 }) } })
	})

	afterEach(() => {
		endDialogues()
		vi.unstubAllGlobals()
	})

	it.each(kinds)(
		'should stop a walking participant $kind, then let it resume its path',
		({ isNpcOnly }) => {
			const { entity, controls, system } = walkingEntity()
			controls.moveTo(target, 1)
			system.step(DELTA)
			entity.velocity.y = -3

			startDialogue(entity.id, isNpcOnly)
			system.step(DELTA)
			expect(entity.velocity.x).toBe(0)
			expect(entity.velocity.y).toBe(-3)

			endDialogues()
			system.step(DELTA)
			expect(entity.velocity.x).toBeGreaterThan(0)
		},
	)

	it.each(kinds)(
		'should delay a move requested during a dialogue $kind until it ends',
		({ isNpcOnly }) => {
			const { entity, controls, system } = walkingEntity()
			startDialogue(entity.id, isNpcOnly)

			controls.moveTo(target, 1)
			system.step(DELTA)
			expect(entity.getSpeed()).toBe(0)

			endDialogues()
			system.step(DELTA)
			expect(entity.velocity.x).toBeGreaterThan(0)
		},
	)

	it('should not stop the other characters', () => {
		const { entity, controls, system } = walkingEntity()
		startDialogue('someone-else')

		controls.moveTo(target, 1)
		system.step(DELTA)

		expect(entity.velocity.x).toBeGreaterThan(0)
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

	function everywhere(acceleration: Vector3): GravityField {
		return { accelerationAt: (_, target) => target.copy(acceleration) }
	}

	it('should apply the strongest field, whatever their order, then the ambient gravity', () => {
		const gravity = new GravitySystem()
		const accelerationAtOrigin = () => gravity.accelerationAt(new Vector3(), new Vector3())
		const removeWeakest = gravity.addField(everywhere(new Vector3(1, 0, 0)))
		const removeStrongest = gravity.addField(everywhere(new Vector3(0, 3, 0)))
		const removeMiddle = gravity.addField(everywhere(new Vector3(2, 0, 0)))

		expect(accelerationAtOrigin()).toEqual(new Vector3(0, 3, 0))
		removeStrongest()
		expect(accelerationAtOrigin()).toEqual(new Vector3(2, 0, 0))
		removeMiddle()
		expect(accelerationAtOrigin()).toEqual(new Vector3(1, 0, 0))
		removeWeakest()
		expect(accelerationAtOrigin()).toEqual(gravity.ambient)
	})

	it('should fall toward the closest of two asteroids', () => {
		const gravity = new GravitySystem()
		const asteroid = (center: Vector3): GravityField => ({
			accelerationAt: (position, target) =>
				target.subVectors(center, position).setLength(100 / center.distanceToSquared(position)),
		})
		gravity.addField(asteroid(new Vector3(-20, 0, 0)))
		gravity.addField(asteroid(new Vector3(20, 0, 0)))
		const pullAt = (x: number) => gravity.accelerationAt(new Vector3(x, 0, 0), new Vector3()).x

		expect(pullAt(-5)).toBeLessThan(0)
		expect(pullAt(5)).toBeGreaterThan(0)
	})

	it('should give the landing distance of the strongest field, a short one by default', () => {
		const { entity, gravity } = fallingEntity()
		const landingDistance = () => {
			gravity.step(DELTA)
			return entity.physic?.landingDistance
		}
		gravity.addField({ ...everywhere(new Vector3(0, -20, 0)), landingDistance: 12 })
		const removeStrongest = gravity.addField(everywhere(new Vector3(0, -30, 0)))

		expect(landingDistance()).toBe(LANDING_DISTANCE)
		removeStrongest()
		expect(landingDistance()).toBe(12)
	})

	it('should pull along the field and stand the entity against it', () => {
		const { entity, gravity } = fallingEntity()
		gravity.addField(everywhere(new Vector3(5, 0, 0)))
		entity.velocity.set(0, 3, 0)

		for (let i = 0; i < 60; i++) gravity.step(DELTA)

		expect(entity.velocity.x).toBeCloseTo(5, 5)
		expect(entity.velocity.y).toBe(3)
		expect(entity.up.x).toBe(-1)
		expect(UP.clone().applyQuaternion(entity.rotation).distanceTo(entity.up)).toBeCloseTo(0)
	})

	it('should keep the momentum and the up of a weightless entity', () => {
		const { entity, gravity } = fallingEntity()
		const tilted = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), 1)
		gravity.ambient.set(0, 0, 0)
		entity.velocity.set(1, 2, 3)
		entity.rotation.copy(tilted)

		gravity.step(DELTA)

		expect(entity.isWeightless).toBe(true)
		expect(entity.velocity).toEqual(new Vector3(1, 2, 3))
		expect(entity.up).toEqual(new Vector3(0, 1, 0))
		expect(entity.rotation).toEqual(tilted)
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
