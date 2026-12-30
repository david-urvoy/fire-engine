import RAPIER from '@dimforge/rapier3d-compat'
import { Euler, Quaternion, Vector3 } from 'three'
import { beforeAll, describe, expect, it } from 'vitest'

import { characterDimensions, LANDING_DISTANCE } from '../../../game/game.constants'
import {
	createCharacter,
	DELTA,
	initRapier,
	PLANET_LANDING_DISTANCE,
	PLANET_RADIUS,
	planetField,
} from '../../../physics/__tests__/character-simulation'
import { JetpackModel } from '../jetpack.model'

const { height, offset } = characterDimensions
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

	it('should stand up just before landing, around its center', () => {
		const { entity, loop, fly } = createPilot(
			new Vector3(PLANET_RADIUS + 20, 0, 0),
			RAPIER.ColliderDesc.ball(PLANET_RADIUS),
		)
		loop.gravity.addField(planetField)
		const bodyUp = () => UPWARDS.clone().applyQuaternion(entity.rotation)
		const center = () => entity.position.clone().addScaledVector(bodyUp(), height / 2)
		const isUpright = () => bodyUp().angleTo(entity.up) < 0.01

		fly(1)
		const orientation = entity.rotation.clone()
		let before = center()
		while (!isUpright() && !entity.physic?.isGrounded) {
			expect(entity.rotation.angleTo(orientation)).toBeCloseTo(0)
			before = center()
			fly(1)
		}

		const altitude = center().length() - PLANET_RADIUS
		expect(altitude).toBeGreaterThan(height)
		expect(altitude).toBeLessThan(PLANET_LANDING_DISTANCE)
		expect(center().distanceTo(before)).toBeCloseTo(entity.getSpeed() * DELTA, 1)

		fly(120)
		expect(entity.physic?.isFlying).toBe(false)
		expect(isUpright()).toBe(true)
	})

	it.each([0, 5, 15, 30])('should stand up closer to a platform, arriving at %i m/s', (speed) => {
		const { entity, loop, fly } = createPilot(
			new Vector3(0, 4, 0),
			RAPIER.ColliderDesc.cuboid(5, 0.5, 5).setTranslation(0, -0.5, 0),
		)
		loop.gravity.ambient.set(0, -4, 0)
		entity.rotation.setFromAxisAngle(RIGHT, 2)
		entity.velocity.set(0, -speed, 0)
		const bodyUp = () => UPWARDS.clone().applyQuaternion(entity.rotation)
		const altitude = () => entity.position.y + (bodyUp().y * height) / 2
		const isUpright = () => bodyUp().angleTo(entity.up) < 0.01

		while (!isUpright() && !entity.physic?.isGrounded) fly(1)

		expect(altitude()).toBeGreaterThan(height / 2)
		expect(altitude()).toBeLessThan(LANDING_DISTANCE)

		fly(120)
		expect(entity.physic?.isFlying).toBe(false)
		expect(isUpright()).toBe(true)
		expect(entity.position.y).toBeCloseTo(offset, 1)
	})

	it('should take off wherever its pilot looks', () => {
		const { entity, jetpack, loop, step, fly } = createPilot(
			new Vector3(0, PLANET_RADIUS + 0.1, 0),
			RAPIER.ColliderDesc.ball(PLANET_RADIUS),
		)
		loop.gravity.addField(planetField)
		fly(60)
		const lookingDown = new Quaternion().setFromAxisAngle(RIGHT, -Math.PI / 2.1)

		for (let i = 0; i < 80; i++) {
			jetpack.steer(UPWARDS, lookingDown)
			jetpack.step(DELTA, false)
			step()
		}

		expect(entity.position.length()).toBeGreaterThan(PLANET_RADIUS + 2)
	})

	it.each([RIGHT, UPWARDS, new Vector3(0, 0, -1)])(
		'should thrust along the view far from the ground, whatever the gravity (%o)',
		(direction) => {
			const { entity, jetpack, loop } = createPilot(new Vector3(0, PLANET_RADIUS * 2, 0))
			loop.gravity.addField(planetField)
			jetpack.step(DELTA, false)
			loop.gravity.step(DELTA)
			entity.velocity.set(0, 0, 0)
			const view = new Quaternion().setFromEuler(new Euler(1, 2, 3))

			jetpack.steer(direction, view)
			jetpack.step(DELTA, false)

			const expected = direction.clone().applyQuaternion(view)
			expect(entity.velocity.clone().normalize().distanceTo(expected)).toBeCloseTo(0)
		},
	)

	it('should hand the character back to its controls once removed', () => {
		const { entity, jetpack, fly } = createPilot(new Vector3())
		fly(1, RIGHT)
		expect(entity.physic?.isFlying).toBe(true)

		jetpack.remove()

		expect(entity.physic?.isFlying).toBe(false)
	})
})
