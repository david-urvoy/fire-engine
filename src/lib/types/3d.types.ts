import type { Vector3Like } from 'three'

export type PlanarVector = Pick<Vector3Like, 'x' | 'z'>

export type MovingBody = {
	readonly position: PlanarVector
	readonly velocity: PlanarVector
}

export type Vec3 = [number, number, number]
