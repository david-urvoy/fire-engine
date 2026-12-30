import { Euler, MathUtils, Quaternion, Vector3, type Camera } from 'three'

import type { Entity } from '../../game/entity/entity.model'
import { UP } from '../../game/game.constants'

const MAX_PITCH = Math.PI / 2 - 1e-3
const HORIZON_SMOOTHING = 3
const EYE_LEVEL = 0.9
const CENTER_LEVEL = 0.5
const EYE_LEVEL_SMOOTHING = 1.5

export class PlayerView {
	private readonly up: Vector3
	private readonly angles = new Euler(0, 0, 0, 'YXZ')
	private readonly rotation = new Quaternion()
	private readonly bodyUp = new Vector3()
	private readonly _eyes = new Vector3()
	private eyeLevel = EYE_LEVEL
	private isFree = false

	constructor(
		private readonly camera: Camera,
		private readonly entity: Entity,
	) {
		this.up = entity.up.clone()
	}

	get eyes(): Readonly<Vector3> {
		const { position, runtime, size, up } = this.entity
		const body = runtime.rigidBody
		if (body?.isValid()) this.bodyUp.copy(UP).applyQuaternion(body.rotation())
		else this.bodyUp.copy(up)

		return this._eyes.copy(position).addScaledVector(this.bodyUp, size.height * this.eyeLevel)
	}

	look(yaw: number, pitch: number) {
		if (this.isFree) {
			this.camera.rotateY(yaw)
			this.camera.rotateX(pitch)
			return
		}

		this.readAngles()
		this.angles.y += yaw
		this.angles.x = MathUtils.clamp(this.angles.x + pitch, -MAX_PITCH, MAX_PITCH)
		this.applyAngles()
	}

	update(delta: number) {
		const { isStanding, physic } = this.entity
		const isFlying = physic?.isFlying ?? false
		const eyeLevel = isStanding ? EYE_LEVEL : CENTER_LEVEL
		this.eyeLevel = MathUtils.damp(this.eyeLevel, eyeLevel, EYE_LEVEL_SMOOTHING, delta)

		if (!isFlying) {
			if (!this.isFree) this.leanWithBody()
			this.levelHorizon(delta)
			this.up.copy(this.entity.up)
		}
		if (isStanding) this.turnBody()
		this.isFree = isFlying
	}

	private leanWithBody() {
		this.camera.quaternion.premultiply(this.rotation.setFromUnitVectors(this.up, this.entity.up))
	}

	private levelHorizon(delta: number) {
		this.readAngles()
		this.angles.z = MathUtils.damp(this.angles.z, 0, HORIZON_SMOOTHING, delta)
		this.applyAngles()
	}

	private turnBody() {
		this.readAngles()
		this.entity.rotation.multiply(this.rotation.setFromAxisAngle(UP, this.angles.y))
	}

	private readAngles() {
		this.rotation.copy(this.entity.rotation).invert().multiply(this.camera.quaternion)
		this.angles.setFromQuaternion(this.rotation)
	}

	private applyAngles() {
		this.camera.quaternion.setFromEuler(this.angles).premultiply(this.entity.rotation)
	}
}
