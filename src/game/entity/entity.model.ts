import { Matrix4, Quaternion, Vector3 } from 'three'

import { dampingFactor } from '../../lib/math/damping'
import type { Vec3 } from '../../lib/types/3d.types'
import { EARTH_GRAVITY, TURN_SMOOTHING, TURN_SPEED, UP } from '../game.constants'
import type { EntityRuntime, EntitySize } from './entity.types'
import type { PhysicState } from './physic-state.model'

const POINT: EntitySize = { height: 0, radius: 0 }
const ORIGIN = new Vector3()
const headingMatrix = new Matrix4()

export class Entity {
	readonly id: string
	readonly name: string
	readonly size: EntitySize
	readonly rotation = new Quaternion()
	readonly velocity = new Vector3()
	readonly gravity = EARTH_GRAVITY.clone()
	readonly up = UP.clone()
	physic?: PhysicState
	readonly runtime: EntityRuntime
	pendingTeleport?: Vector3

	private _isEnabled = true

	private readonly initialPosition: Vector3
	private readonly _position = new Vector3()
	private readonly _heading = new Quaternion()
	private readonly _bodyUp = new Vector3()
	private readonly _tilt = new Quaternion()

	constructor({
		id,
		name = id,
		size = POINT,
		initialPosition,
		runtime,
	}: {
		id: string
		name?: string
		size?: EntitySize
		initialPosition?: [number, number, number]
		runtime: EntityRuntime
	}) {
		this.id = id
		this.name = name
		this.size = size
		this.initialPosition = new Vector3(...(initialPosition ?? [0, 0, 0]))
		this.runtime = runtime
	}

	get position(): Readonly<Vector3> {
		const { rigidBody, object3D } = this.runtime

		if (rigidBody?.isValid()) return this._position.copy(rigidBody.translation())
		if (object3D) return object3D.getWorldPosition(this._position)
		return this._position.copy(this.initialPosition)
	}

	/** Converts a position local to the entity into world coordinates. */
	localToWorld(local: Vec3, target = new Vector3()): Vector3 {
		target.set(...local)
		const { object3D } = this.runtime

		if (!object3D) return target.add(this.initialPosition)

		object3D.updateWorldMatrix(true, false)
		return object3D.localToWorld(target)
	}

	setRuntime({ object3D, rigidBody, animations }: EntityRuntime) {
		if (object3D !== undefined) this.runtime.object3D = object3D
		if (rigidBody !== undefined) this.runtime.rigidBody = rigidBody
		if (animations !== undefined) this.runtime.animations = animations
	}

	get isEnabled() {
		return this._isEnabled
	}

	/** Takes the entity out of the world: not simulated, not rendered, not an obstacle. */
	disable() {
		if (!this._isEnabled) return this

		this._isEnabled = false
		this.velocity.set(0, 0, 0)
		this.runtime.rigidBody?.setEnabled(false)
		if (this.runtime.object3D) this.runtime.object3D.visible = false
		return this
	}

	enable() {
		if (this._isEnabled) return this

		this._isEnabled = true
		this.runtime.rigidBody?.setEnabled(true)
		if (this.runtime.object3D) this.runtime.object3D.visible = true
		return this
	}

	teleportTo(target?: Vector3) {
		this.pendingTeleport = target?.clone()
		return this
	}

	distanceTo(target: Vector3) {
		return this.position.distanceTo(target)
	}

	get isWeightless() {
		return this.gravity.lengthSq() === 0
	}

	get isStanding() {
		const { isWeightless, physic } = this
		return !isWeightless && (!physic?.isFlying || physic.isNearGround)
	}

	get verticalSpeed() {
		return this.velocity.dot(this.up)
	}

	set verticalSpeed(speed: number) {
		this.velocity.addScaledVector(this.up, speed - this.verticalSpeed)
	}

	getSpeed() {
		return this.velocity.length()
	}

	followGravity() {
		this.up.copy(this.gravity).normalize().negate()
		if (this.isStanding) this.standUp()
		return this
	}

	private standUp() {
		this._bodyUp.copy(UP).applyQuaternion(this.rotation)
		this._tilt.setFromUnitVectors(this._bodyUp, this.up)
		this.rotation.premultiply(this._tilt).normalize()
	}

	turnTowards(planarDirection: Vector3, delta: number) {
		this.rotation.slerp(this.headingTo(planarDirection), dampingFactor(TURN_SMOOTHING, delta))
		return this
	}

	turnOnTheSpot(planarDirection: Vector3, delta: number) {
		this.rotation.rotateTowards(this.headingTo(planarDirection), TURN_SPEED * delta)
		return this
	}

	private headingTo(planarDirection: Vector3) {
		headingMatrix.lookAt(planarDirection, ORIGIN, this.up)
		return this._heading.setFromRotationMatrix(headingMatrix)
	}
}
