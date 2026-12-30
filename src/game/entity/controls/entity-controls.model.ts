import { Vector3, type Vector3Like } from 'three'
import { proxy, ref } from 'valtio'

import { dampingFactor } from '../../../lib/math/damping'
import type { MovingBody, PlanarVector } from '../../../lib/types/3d.types'
import { dialogueStore } from '../../conversation/dialogue/dialogue.store'
import { MOVEMENT_SMOOTHING, POSITION_EPSILON } from '../../game.constants'
import type { Entity } from '../entity.model'
import { avoid } from './avoidance'

const planarOffset = new Vector3()
const planarVelocity = new Vector3()

export class EntityControls {
	readonly entity: Entity
	target = new Vector3()
	speed = 1
	isMoving = false
	hasReached = false
	avoidsObstacles = false

	private path: Vector3Like[] = ref([])
	private waypointIndex = 0
	private faced?: Vector3

	constructor(entity: Entity) {
		this.entity = ref(entity)
		return proxy(this)
	}

	get id() {
		return this.entity.id
	}

	/** While false, the path is kept, to be resumed afterwards. */
	get canMove() {
		return !dialogueStore.isTalking(this.id)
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

	/** Turns on the spot towards `target`, until it walks again. */
	face(target: Vector3Like) {
		this.faced = new Vector3().copy(target)
		return this
	}

	step(delta: number, obstacles: readonly MovingBody[] = []) {
		const { velocity, up } = this.entity

		if (this.isMoving && this.isAtTarget() && !this.nextWaypoint()) {
			this.isMoving = false
			this.hasReached = true
		}

		planarVelocity.copy(velocity).projectOnPlane(up)
		velocity.sub(planarVelocity)
		if (!this.isMoving || !this.canMove) {
			if (this.faced) this.entity.turnOnTheSpot(this.planarOffsetTo(this.faced), delta)
			return
		}

		this.faced = undefined
		const desired = this.planarOffsetTo(this.target)
		desired.setLength(Math.min(this.speed, desired.length() / delta))
		const { x, z } = this.avoid(desired, obstacles)
		desired.set(x, desired.y, z)

		planarVelocity.lerp(desired, dampingFactor(MOVEMENT_SMOOTHING, delta))
		velocity.add(planarVelocity)
		this.entity.turnTowards(planarVelocity, delta)
	}

	private avoid(desired: PlanarVector, obstacles: readonly MovingBody[]) {
		if (!this.avoidsObstacles) return desired

		const others = obstacles.filter((obstacle) => obstacle !== this.entity)
		return avoid(this.entity.position, desired, others)
	}

	private planarOffsetTo(point: Vector3) {
		const { position, up } = this.entity
		return planarOffset.subVectors(point, position).projectOnPlane(up)
	}

	private isAtTarget() {
		return this.planarOffsetTo(this.target).length() < POSITION_EPSILON
	}

	private nextWaypoint() {
		const waypoint = this.path[this.waypointIndex]
		if (!waypoint) return false

		this.target.copy(waypoint)
		this.waypointIndex++
		return true
	}
}
