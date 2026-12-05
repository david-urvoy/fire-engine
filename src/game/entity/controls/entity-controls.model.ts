import { Vector3, type Vector3Like } from 'three'
import { proxy, ref } from 'valtio'
import { Vector3 as YukaVector3 } from 'yuka'

import { MOVEMENT_SMOOTHING, POSITION_EPSILON } from '../../game.constants'
import type { Entity } from '../entity.model'

const heading = new YukaVector3()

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

	setIsMoving(isMoving: boolean) {
		this.isMoving = isMoving
		return this
	}

	moveTo(target: Vector3Like, speed: number) {
		this.target.copy(target)
		this.speed = speed
		this.isMoving = true
		return this
	}

	moveBy(delta: Vector3Like, speed = 1) {
		this.target.copy(this.entity.position).add(delta)
		this.speed = speed
		this.isMoving = true
		return this
	}

	follow(path: readonly Vector3Like[], speed: number) {
		const [start] = path
		if (!start) return this

		this.path = ref([...path])
		this.waypointIndex = 1
		this.target.copy(start)
		this.speed = speed
		this.isMoving = true
		return this
	}

	step(delta: number) {
		const velocity = this.entity.velocity

		if (!this.isMoving) {
			velocity.x = 0
			velocity.z = 0
			return false
		}

		if (this.computeHasReached() && !this.nextWaypoint()) {
			velocity.x = 0
			velocity.z = 0
			return true
		}

		const dx = this.target.x - this.entity.position.x
		const dz = this.target.z - this.entity.position.z
		const distance = Math.hypot(dx, dz)
		const speed = Math.min(this.speed, distance / delta)
		const smoothing = 1 - Math.exp(-MOVEMENT_SMOOTHING * delta)

		velocity.x += ((dx / distance) * speed - velocity.x) * smoothing
		velocity.z += ((dz / distance) * speed - velocity.z) * smoothing
		this.entity.lookAt(heading.set(velocity.x, 0, velocity.z))

		return true
	}

	private computeHasReached() {
		const dx = this.target.x - this.entity.position.x
		const dz = this.target.z - this.entity.position.z
		const hasReached = Math.hypot(dx, dz) < POSITION_EPSILON

		this.hasReached = hasReached
		return hasReached
	}

	private nextWaypoint() {
		const waypoint = this.path[this.waypointIndex]
		if (!waypoint) return false

		this.target.copy(waypoint)
		this.waypointIndex += 1
		return true
	}
}
