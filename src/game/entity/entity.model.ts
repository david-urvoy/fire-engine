import { Quaternion, Vector3 } from 'three'
import { MovingEntity, Vector3 as YukaVector3 } from 'yuka'

import { INTERACTION_MAX_DISTANCE } from '../game.constants'
import type { EntityRuntime, PhysicState } from './entity.types'

export class Entity {
	readonly id: string
	readonly name: string
	readonly rotation: Quaternion
	physic?: PhysicState
	readonly runtime: EntityRuntime
	pendingTeleport?: Vector3

	private readonly initialPosition: Vector3
	private readonly _position = new Vector3()
	private _proxy = new MovingEntity()
	private _quaternion = new Quaternion()

	constructor({
		id,
		name = id,
		initialPosition,
		runtime,
	}: {
		id: string
		name?: string
		initialPosition?: [number, number, number]
		runtime: EntityRuntime
	}) {
		this.id = id
		this.name = name
		this.initialPosition = new Vector3(...(initialPosition ?? [0, 0, 0]))
		this.rotation = new Quaternion()
		this.runtime = runtime
	}

	get position(): Readonly<Vector3> {
		const { rigidBody, object3D } = this.runtime

		if (rigidBody?.isValid()) return this._position.copy(rigidBody.translation())
		if (object3D) return object3D.getWorldPosition(this._position)
		return this._position.copy(this.initialPosition)
	}

	setRuntime({ object3D, rigidBody, animations }: EntityRuntime) {
		if (object3D !== undefined) this.runtime.object3D = object3D
		if (rigidBody !== undefined) this.runtime.rigidBody = rigidBody
		if (animations !== undefined) this.runtime.animations = animations
	}

	teleportTo(target?: Vector3) {
		this.pendingTeleport = target?.clone()
		return this
	}

	distanceTo(target: Vector3) {
		return this.position.distanceTo(target)
	}

	isInRange(target: Vector3, maxDistance = INTERACTION_MAX_DISTANCE) {
		return this.distanceTo(target) <= maxDistance
	}

	get velocity() {
		return this._proxy.velocity
	}

	getSpeed() {
		return this._proxy.getSpeed()
	}

	lookAt(target: YukaVector3) {
		this._proxy.lookAt(target)
		this._quaternion.copy(this._proxy.rotation)
		this.rotation.slerp(this._quaternion, 0.1)
		return this
	}
}
