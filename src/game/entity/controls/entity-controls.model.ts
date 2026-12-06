import { Vector3, type Vector3Like } from 'three'
import { proxy, ref } from 'valtio'

import { MOVEMENT_SMOOTHING, POSITION_EPSILON } from '../../game.constants'
import type { Entity } from '../entity.model'

export class EntityControls {
	readonly entity: Entity
	target = new Vector3()
	speed = 1
	isMoving = false
	hasReached = false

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

	follow(path: readonly Vector3Like[], speed: number) {
		const [start] = path
		if (!start) return this

		this.path = ref([...path])
		this.waypointIndex = 1
		this.target.copy(start)
		this.speed = speed
		this.isMoving = true
		this.hasReached = false
		return this
	}

	step(delta: number) {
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
		const smoothing = 1 - Math.exp(-MOVEMENT_SMOOTHING * delta)

		velocity.x += ((dx / distance) * speed - velocity.x) * smoothing
		velocity.z += ((dz / distance) * speed - velocity.z) * smoothing
		this.entity.turnTowards(velocity)
	}

	private isAtTarget() {
		const { x, z } = this.entity.position
		return Math.hypot(this.target.x - x, this.target.z - z) < POSITION_EPSILON
	}

	private nextWaypoint() {
		const waypoint = this.path[this.waypointIndex]
		if (!waypoint) return false

		this.target.copy(waypoint)
		this.waypointIndex += 1
		return true
	}
}
