import { Vector3, type Vector3Like } from 'three'
import { proxy, ref } from 'valtio'

import { dampingFactor } from '../../../lib/math/damping'
import type { MovingBody, PlanarVector } from '../../../lib/types/3d.types'
import { MOVEMENT_SMOOTHING, POSITION_EPSILON } from '../../game.constants'
import type { Entity } from '../entity.model'
import { avoid } from './avoidance'

export class EntityControls {
	readonly entity: Entity
	target = new Vector3()
	speed = 1
	isMoving = false
	hasReached = false
	avoidsObstacles = false

	private path: Vector3Like[] = ref([])
	private waypointIndex = 0

	constructor(entity: Entity) {
		this.entity = ref(entity)
		return proxy(this)
	}

	get id() {
		return this.entity.id
	}

	moveTo(target: Vector3Like, speed: number) {
		return this.follow([target], speed)
	}

	moveBy(delta: Vector3Like, speed = 1) {
		return this.moveTo(this.entity.position.clone().add(delta), speed)
	}

	follow(
		path: readonly Vector3Like[],
		speed: number,
		{ avoidObstacles = false }: { avoidObstacles?: boolean } = {},
	) {
		const [start] = path
		if (!start) return this

		this.path = ref([...path])
		this.waypointIndex = 1
		this.target.copy(start)
		this.speed = speed
		this.isMoving = true
		this.hasReached = false
		this.avoidsObstacles = avoidObstacles
		return this
	}

	step(delta: number, obstacles: readonly MovingBody[] = []) {
		const { velocity, position } = this.entity

		if (this.isMoving && this.isAtTarget() && !this.nextWaypoint()) {
			this.isMoving = false
			this.hasReached = true
		}

		if (!this.isMoving) {
			velocity.x = 0
			velocity.z = 0
			return
		}

		const dx = this.target.x - position.x
		const dz = this.target.z - position.z
		const distance = Math.hypot(dx, dz)
		const speed = Math.min(this.speed, distance / delta)
		const desired = this.avoid(
			{ x: (dx / distance) * speed, z: (dz / distance) * speed },
			obstacles,
		)
		const smoothing = dampingFactor(MOVEMENT_SMOOTHING, delta)

		velocity.x += (desired.x - velocity.x) * smoothing
		velocity.z += (desired.z - velocity.z) * smoothing
		this.entity.turnTowards(velocity, delta)
	}

	private avoid(desired: PlanarVector, obstacles: readonly MovingBody[]) {
		if (!this.avoidsObstacles) return desired

		const others = obstacles.filter((obstacle) => obstacle !== this.entity)
		return avoid(this.entity.position, desired, others)
	}

	private isAtTarget() {
		const { x, z } = this.entity.position
		return Math.hypot(this.target.x - x, this.target.z - z) < POSITION_EPSILON
	}

	private nextWaypoint() {
		const waypoint = this.path[this.waypointIndex]
		if (!waypoint) return false

		this.target.copy(waypoint)
		this.waypointIndex++
		return true
	}
}
