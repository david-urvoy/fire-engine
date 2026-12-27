import RAPIER from '@dimforge/rapier3d-compat'
import { Vector3 } from 'three'
import { beforeAll, describe, expect, it } from 'vitest'

import { PhysicState } from '../../game/entity/physic-state.model'
import { characterDimensions } from '../../game/game.constants'
import { createCharacter, initRapier } from './character-simulation'

const { radius, offset } = characterDimensions
const EAST = new Vector3(1, 0, 0)
const NORTH = new Vector3(0, 0, -1)

function createFlyer(...args: Parameters<typeof createCharacter>) {
	const { entity, controls, step } = createCharacter(...args)
	const physic = new PhysicState()
	physic.isFlying = true
	entity.physic = physic

	const fly = (steps: number) => {
		for (let i = 0; i < steps; i++) step()
	}

	return { entity, controls, physic, fly }
}

const floor = () => RAPIER.ColliderDesc.cuboid(50, 0.5, 50).setTranslation(0, -0.5, 0)
const wall = () => RAPIER.ColliderDesc.cuboid(0.1, 20, 20).setTranslation(10, 0, 0)
const platform = () => RAPIER.ColliderDesc.cuboid(5, 0.5, 5).setTranslation(10, -0.5, 0)

beforeAll(initRapier)

describe('flying', () => {
	it('should keep its momentum whatever its controls ask', () => {
		const { entity, controls, fly } = createFlyer(new Vector3())
		entity.velocity.set(2, 1, 0)
		controls.moveBy(NORTH, 4)

		fly(60)

		expect(entity.velocity.toArray()).toEqual([2, 1, 0])
		expect(entity.position.distanceTo(new Vector3(2, 1, 0))).toBeLessThan(0.05)
	})

	it('should obey its controls again once it stops flying', () => {
		const { entity, controls, physic, fly } = createFlyer(new Vector3())
		entity.velocity.copy(EAST)
		fly(10)

		physic.isFlying = false
		controls.moveBy(NORTH.clone().multiplyScalar(100), 4)
		fly(60)

		expect(entity.velocity.x).toBeCloseTo(0, 1)
		expect(entity.velocity.z).toBeCloseTo(-4, 1)
	})

	it('should drift off the ground, however slowly', () => {
		const { entity, physic, fly } = createFlyer(new Vector3(0, offset, 0), floor())
		physic.isGrounded = true
		entity.velocity.set(0, 0.03, 0)

		fly(60)

		expect(entity.position.y).toBeCloseTo(offset + 0.03, 2)
	})

	it('should lose the speed a wall blocks and keep the rest', () => {
		const { entity, fly } = createFlyer(new Vector3(), wall())
		entity.velocity.set(8, 2, 0)

		fly(120)

		expect(entity.position.x).toBeLessThan(10 - 0.1 - radius + 0.01)
		expect(Math.abs(entity.velocity.x)).toBeLessThan(0.5)
		expect(entity.velocity.y).toBeCloseTo(2, 0)
	})

	it('should slide over an edge it brushes', () => {
		const { entity, fly } = createFlyer(new Vector3(0, -0.15, 0), platform())
		entity.velocity.set(4, 0, 0)

		fly(120)

		expect(entity.position.x).toBeGreaterThan(5)
		expect(entity.position.y).toBeGreaterThan(0)
	})
})
