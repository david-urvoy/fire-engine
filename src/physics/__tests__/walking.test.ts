import RAPIER from '@dimforge/rapier3d-compat'
import { Quaternion, Vector3 } from 'three'
import { beforeAll, describe, expect, it } from 'vitest'

import { characterDimensions, UP } from '../../game/game.constants'
import {
	createCharacter,
	DELTA,
	initRapier,
	PLANET_RADIUS,
	planetField,
} from './character-simulation'

const { height, offset } = characterDimensions

beforeAll(initRapier)

describe('walking', () => {
	it('should turn the body of a still character', () => {
		const { entity, controls, loop, step } = createCharacter(
			new Vector3(0, 0.1, 0),
			RAPIER.ColliderDesc.cuboid(50, 0.5, 50).setTranslation(0, -0.5, 0),
		)
		loop.gravity.ambient.set(0, -9.81, 0)
		for (let i = 0; i < 60; i++) step()
		const position = entity.position.clone()

		controls.face(new Vector3(5, 0, 0))
		for (let i = 0; i < 60; i++) step()

		const { x, y, z, w } = entity.runtime.rigidBody!.rotation()
		expect(new Vector3(0, 0, 1).applyQuaternion(new Quaternion(x, y, z, w)).x).toBeCloseTo(1, 3)
		expect(entity.position.distanceTo(position)).toBeLessThan(1e-3)
	})

	it('should walk all the way around a planet, upright, at a constant speed', () => {
		const start = new Vector3(0, PLANET_RADIUS + 0.5, 0)
		const { entity, controls, loop, step } = createCharacter(
			start,
			RAPIER.ColliderDesc.ball(PLANET_RADIUS),
		)
		loop.gravity.addField(planetField)
		const speed = 4
		const forward = new Vector3()
		const bodyUp = new Vector3()
		let farthest = 0
		let groundedSteps = 0

		for (let i = 0; i < 30; i++) step()
		expect(entity.position.length()).toBeCloseTo(PLANET_RADIUS + offset, 1)

		const steps = Math.round((2 * Math.PI * PLANET_RADIUS) / (speed * DELTA))
		for (let i = 0; i < steps; i++) {
			controls.moveBy(forward.set(0, 0, 8).applyQuaternion(entity.rotation), speed)
			step()

			farthest = Math.max(farthest, entity.position.distanceTo(start))
			if (entity.physic?.isGrounded) groundedSteps++
			expect(bodyUp.copy(UP).applyQuaternion(entity.rotation).angleTo(entity.up)).toBeLessThan(0.01)
			expect(entity.position.length()).toBeGreaterThan(PLANET_RADIUS - 0.05)
			expect(entity.position.length()).toBeLessThan(PLANET_RADIUS + 0.1)
		}

		expect(farthest).toBeGreaterThan(PLANET_RADIUS * 1.9)
		expect(groundedSteps / steps).toBeGreaterThan(0.99)
		expect(entity.position.distanceTo(new Vector3(0, PLANET_RADIUS, 0))).toBeLessThan(2)
	})

	it('should stay on the ground of a slope on the way down', () => {
		const slope = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), -Math.PI / 9)
		const { entity, controls, loop, step } = createCharacter(
			new Vector3(0, 0.8, 0),
			RAPIER.ColliderDesc.cuboid(50, 0.5, 50).setRotation(slope),
		)
		loop.gravity.ambient.set(0, -9.81, 0)
		for (let i = 0; i < 60; i++) step()

		let airborneSteps = 0
		for (let i = 0; i < 120; i++) {
			controls.moveBy(new Vector3(8, 0, 0), 4)
			step()
			if (!entity.physic?.isGrounded) airborneSteps++
		}

		expect(entity.position.x).toBeGreaterThan(7)
		expect(airborneSteps).toBeLessThan(3)
	})

	it('should stand up around its center when it falls head first', () => {
		const { entity, loop, step } = createCharacter(
			new Vector3(0, -PLANET_RADIUS - 5, 0),
			RAPIER.ColliderDesc.ball(PLANET_RADIUS),
		)
		loop.gravity.addField(planetField)
		const bodyUp = UP.clone()
		const center = () => entity.position.clone().addScaledVector(bodyUp, height / 2)
		const before = center()

		step()
		bodyUp.applyQuaternion(entity.rotation)

		expect(bodyUp.y).toBeCloseTo(-1)
		expect(center().distanceTo(before)).toBeLessThan(0.01)
	})

	it.each([0.3, 0.5, 0.8])('should stand up on the floor it was lying %d m above', (altitude) => {
		const { entity, loop, step } = createCharacter(
			new Vector3(altitude, 0, 0),
			RAPIER.ColliderDesc.cuboid(0.1, 5, 5).setTranslation(-0.1, 0, 0),
		)
		loop.gravity.ambient.set(-5, 0, 0)

		for (let i = 0; i < 60; i++) step()

		expect(entity.physic?.isGrounded).toBe(true)
		expect(entity.position.x).toBeGreaterThan(0)
		expect(entity.position.x).toBeLessThan(offset * 2)
	})

	it.each([0.03, 0.2, 0.7, 1.5, 2.9])(
		'should land on the floor from %d m, not above it',
		(drop) => {
			const { entity, loop, step } = createCharacter(
				new Vector3(0, drop, 0),
				RAPIER.ColliderDesc.cuboid(50, 0.5, 50).setTranslation(0, -0.5, 0),
			)
			loop.gravity.ambient.set(0, -9.81, 0)

			for (let i = 0; i < 90; i++) step()

			expect(entity.physic?.isGrounded).toBe(true)
			expect(Math.abs(entity.position.y - offset)).toBeLessThan(0.01)
		},
	)

	it('should stay still on a slope of a planet', () => {
		const { entity, loop, step } = createCharacter(
			new Vector3(3, PLANET_RADIUS, 5),
			RAPIER.ColliderDesc.cuboid(15, 1, 15).setTranslation(0, PLANET_RADIUS - 2, 0),
		)
		loop.gravity.addField(planetField)
		for (let i = 0; i < 90; i++) step()
		const landing = entity.position.clone()

		for (let i = 0; i < 300; i++) step()

		expect(entity.physic?.isGrounded).toBe(true)
		expect(entity.position.distanceTo(landing)).toBeLessThan(0.001)
	})

	it.each([0.05, 1, 4])(
		'should keep its height and its speed of %d m/s on a flat floor',
		(speed) => {
			const { entity, controls, loop, step } = createCharacter(
				new Vector3(0, 0.5, 0),
				RAPIER.ColliderDesc.cuboid(50, 0.5, 50).setTranslation(0, -0.5, 0),
			)
			loop.gravity.ambient.set(0, -9.81, 0)
			for (let i = 0; i < 60; i++) step()
			const { x } = entity.position

			for (let i = 0; i < 60; i++) {
				controls.moveBy(new Vector3(8, 0, 0), speed)
				step()
			}

			expect((entity.position.x - x) / speed).toBeCloseTo(1, 1)
			expect(Math.abs(entity.position.y - offset)).toBeLessThan(0.005)
		},
	)
})
