import RAPIER from '@dimforge/rapier3d-compat'
import { Vector3 } from 'three'
import { beforeAll, describe, expect, it } from 'vitest'

import { characterDimensions } from '../../../game/game.constants'
import {
	createCharacter,
	DELTA,
	initRapier,
	PLANET_RADIUS,
	planetField,
} from '../../../physics/__tests__/character-simulation'
import { JetpackModel } from '../jetpack.model'

const { offset } = characterDimensions
const COAST = new Vector3()
const RIGHT = new Vector3(1, 0, 0)
const UPWARDS = new Vector3(0, 1, 0)

function createPilot(...args: Parameters<typeof createCharacter>) {
	const character = createCharacter(...args)
	const jetpack = new JetpackModel(character.entity)
	const fly = (steps: number, direction = COAST, isBraking = false) => {
		for (let i = 0; i < steps; i++) {
			jetpack.steer(direction, character.entity.rotation)
			jetpack.step(DELTA, isBraking)
			character.step()
		}
	}

	return { ...character, jetpack, fly }
}

beforeAll(initRapier)

describe('JetpackModel', () => {
	it('should drift at a constant speed once the thrust is cut, then brake to a stop', () => {
		const { entity, fly } = createPilot(new Vector3())

		fly(60, RIGHT)
		expect(entity.velocity.x).toBeCloseTo(8)

		const { x } = entity.position
		fly(60)
		expect(entity.position.x - x).toBeCloseTo(8, 0)

		fly(70, COAST, true)
		expect(entity.getSpeed()).toBe(0)
	})

	it('should not exceed its max speed', () => {
		const { entity, fly } = createPilot(new Vector3())

		fly(600, UPWARDS)

		expect(entity.getSpeed()).toBeCloseTo(30)
	})

	it('should not lift off where gravity is stronger than its thrust', () => {
		const { entity, loop, fly } = createPilot(
			new Vector3(0, 0.2, 0),
			RAPIER.ColliderDesc.cuboid(5, 0.5, 5).setTranslation(0, -0.5, 0),
		)
		loop.gravity.ambient.set(0, -9.81, 0)
		fly(60)

		fly(60, UPWARDS)

		expect(entity.physic?.isFlying).toBe(false)
		expect(entity.position.y).toBeLessThan(0.1)
	})

	it('should land upright on a planet from any orientation, walk, then take off again', () => {
		const { entity, controls, loop, fly } = createPilot(
			new Vector3(0, -(PLANET_RADIUS * 3 + 5), 0),
			RAPIER.ColliderDesc.ball(PLANET_RADIUS),
		)
		loop.gravity.addField(planetField)

		fly(60, UPWARDS)
		fly(600)

		expect(entity.physic?.isFlying).toBe(false)
		expect(entity.up.y).toBeCloseTo(-1, 3)
		expect(UPWARDS.clone().applyQuaternion(entity.rotation).y).toBeCloseTo(-1, 3)
		expect(entity.position.length()).toBeCloseTo(PLANET_RADIUS + offset, 1)

		const landing = entity.position.clone()
		for (let i = 0; i < 60; i++) {
			controls.moveBy(new Vector3(0, 0, 8).applyQuaternion(entity.rotation), 4)
			fly(1)
		}
		expect(entity.position.distanceTo(landing)).toBeCloseTo(4, 0)

		fly(60, UPWARDS)
		expect(entity.physic?.isFlying).toBe(true)
		expect(entity.position.length()).toBeGreaterThan(PLANET_RADIUS + 1)
	})

	it('should hand the character back to its controls once removed', () => {
		const { entity, jetpack, fly } = createPilot(new Vector3())
		fly(1, RIGHT)
		expect(entity.physic?.isFlying).toBe(true)

		jetpack.remove()

		expect(entity.physic?.isFlying).toBe(false)
	})
})
