import type { RapierRigidBody } from '@react-three/rapier'
import { Euler, PerspectiveCamera, Quaternion, Vector3, type Object3D } from 'three'
import { describe, expect, it } from 'vitest'

import { Entity } from '../../../game/entity/entity.model'
import { PhysicState } from '../../../game/entity/physic-state.model'
import { characterDimensions, UP } from '../../../game/game.constants'
import { PlayerView } from '../player-view.model'

const DELTA = 1 / 60
const { height } = characterDimensions

type Oriented = Pick<Object3D, 'quaternion'>
const forward = ({ quaternion }: Oriented) => new Vector3(0, 0, -1).applyQuaternion(quaternion)
const upwards = ({ quaternion }: Oriented) => new Vector3(0, 1, 0).applyQuaternion(quaternion)
const right = ({ quaternion }: Oriented) => new Vector3(1, 0, 0).applyQuaternion(quaternion)

function createView() {
	const camera = new PerspectiveCamera()
	const entity = new Entity({ id: 'player', size: characterDimensions, runtime: {} })
	const view = new PlayerView(camera, entity)
	const physic = new PhysicState()
	entity.physic = physic

	const attract = (up: Vector3) => {
		entity.gravity.copy(up).multiplyScalar(-9.81)
		entity.followGravity()
	}
	const release = () => {
		entity.gravity.set(0, 0, 0)
		physic.isFlying = true
	}
	const land = () => {
		physic.isNearGround = true
		entity.followGravity()
		physic.isFlying = false
	}
	const wait = (seconds: number) => {
		for (let i = 0; i < seconds / DELTA; i++) view.update(DELTA)
	}

	return {
		camera,
		body: { quaternion: entity.rotation },
		entity,
		view,
		attract,
		release,
		land,
		wait,
	}
}

describe('PlayerView', () => {
	it('should turn like a head around the vertical', () => {
		const { camera, view, wait } = createView()

		view.look(0.4, 0)
		view.look(0, 0.3)
		wait(DELTA)
		view.look(0.2, 0)

		const { x, y, z } = new Euler().setFromQuaternion(camera.quaternion, 'YXZ')
		expect(x).toBeCloseTo(0.3)
		expect(y).toBeCloseTo(0.6)
		expect(z).toBeCloseTo(0)
	})

	it('should not look past the zenith in a gravity field', () => {
		const { camera, view } = createView()

		for (let i = 0; i < 100; i++) view.look(0, 0.1)

		expect(forward(camera).y).toBeCloseTo(1, 4)
		expect(upwards(camera).y).toBeGreaterThan(0)
	})

	it('should turn past the zenith while weightless', () => {
		const { camera, view, release, wait } = createView()
		release()
		wait(DELTA)

		view.look(0, Math.PI)
		expect(upwards(camera).y).toBeCloseTo(-1)
	})

	it('should keep the horizon level all the way around a planet', () => {
		const { camera, view, attract } = createView()
		const up = UP.clone()

		for (let i = 0; i < 360; i++) {
			attract(up.applyAxisAngle(new Vector3(1, 0, 0), -Math.PI / 180))
			view.update(DELTA)
			expect(right(camera).dot(up)).toBeCloseTo(0, 5)
			expect(forward(camera).dot(up)).toBeCloseTo(0, 5)
		}

		expect(camera.quaternion.angleTo(new Quaternion())).toBeCloseTo(0, 4)
	})

	it('should not turn with the body while flying', () => {
		const { camera, view, attract, release, wait } = createView()
		release()
		wait(DELTA)
		view.look(0.4, 1)
		const before = camera.quaternion.clone()

		attract(new Vector3(1, -1, 0.5).normalize())
		wait(1)
		attract(new Vector3(-1, 1, -0.5).normalize())
		wait(1)

		expect(camera.quaternion.angleTo(before)).toBeCloseTo(0, 5)
	})

	it('should turn the body with the view just before landing, without moving the view', () => {
		const { body, camera, entity, view, attract, release, wait } = createView()
		release()
		if (entity.physic) entity.physic.isNearGround = true
		attract(UP)
		wait(DELTA)
		view.look(0.7, -0.5)
		const before = camera.quaternion.clone()

		wait(DELTA)

		expect(camera.quaternion.angleTo(before)).toBeCloseTo(0, 5)
		expect(upwards(body).y).toBeCloseTo(1)
		expect(forward(body).dot(forward(camera).setY(0).normalize())).toBeCloseTo(1)
	})

	it('should turn past the zenith while flying in a gravity field', () => {
		const { camera, view, attract, release, wait } = createView()
		release()
		attract(UP)
		wait(DELTA)

		view.look(0, Math.PI)

		expect(upwards(camera).y).toBeCloseTo(-1)
	})

	it('should keep looking at the same point on landing, then level the horizon', () => {
		const { camera, view, attract, release, land, wait } = createView()
		const up = new Vector3(1, -1, 0.5).normalize()
		release()
		wait(DELTA)
		camera.quaternion.setFromEuler(new Euler(0.4, 1, 2))
		const target = forward(camera)
		const before = camera.quaternion.clone()
		attract(up)
		wait(1)

		land()
		view.update(DELTA)
		expect(camera.quaternion.angleTo(before)).toBeLessThan(0.2)

		wait(10)
		expect(forward(camera).distanceTo(target)).toBeCloseTo(0, 4)
		expect(right(camera).dot(up)).toBeCloseTo(0, 4)
		expect(upwards(camera).dot(up)).toBeGreaterThan(0)
	})

	it('should keep the body upright, facing the same way as the view', () => {
		const { body, camera, view, attract, wait } = createView()
		const up = new Vector3(1, 0, 0)
		attract(up)
		wait(DELTA)

		view.look(0.7, -0.5)
		wait(DELTA)

		expect(upwards(body).dot(up)).toBeCloseTo(1)
		const planarView = forward(camera).projectOnPlane(up).normalize()
		expect(forward(body).dot(planarView)).toBeCloseTo(1)
	})

	it('should not turn along with a body that turns towards its movement', () => {
		const { body, camera, entity, view, wait } = createView()
		view.look(0.7, 0.2)
		wait(DELTA)
		const before = camera.quaternion.clone()

		for (let i = 0; i < 60; i++) {
			entity.turnTowards(new Vector3(1, 0, 0), DELTA)
			view.update(DELTA)
		}

		expect(camera.quaternion.angleTo(before)).toBeCloseTo(0, 4)
		expect(forward(body).dot(forward(camera).setY(0).normalize())).toBeCloseTo(1)
	})

	it('should lower the eyes to the center of a flying body, then raise them back near the ground', () => {
		const { entity, view, attract, release, wait } = createView()
		expect(view.eyes.y).toBeCloseTo(height * 0.9)

		release()
		wait(5)
		expect(view.eyes.y).toBeCloseTo(height / 2)

		attract(UP)
		wait(5)
		expect(view.eyes.y).toBeCloseTo(height / 2)

		if (entity.physic) entity.physic.isNearGround = true
		wait(5)
		expect(view.eyes.y).toBeCloseTo(height * 0.9)
	})

	it('should place the eyes along the simulated body, which stands up a step later', () => {
		const { entity, view, attract } = createView()
		const rotation = new Quaternion()
		entity.setRuntime({
			rigidBody: {
				isValid: () => true,
				translation: () => new Vector3(),
				rotation: () => rotation,
			} as unknown as RapierRigidBody,
		})

		attract(new Vector3(1, 0, 0))
		expect(view.eyes.y).toBeCloseTo(height * 0.9)

		rotation.copy(entity.rotation)
		expect(view.eyes.x).toBeCloseTo(height * 0.9)
	})
})
