import type { Object3D } from 'three'

import type { Vec3 } from '../lib/types/3d.types'

/**
 * Box of a glTF node exported from a Blender cube empty (display size 1): its position and rotation
 * are the box's, its scale its half sizes. Spread it on a `CuboidCollider`.
 */
export function gltfCuboid({ position, quaternion, scale }: Object3D) {
	return {
		args: [Math.abs(scale.x), Math.abs(scale.y), Math.abs(scale.z)] as Vec3,
		position: position.toArray(),
		quaternion: quaternion.toArray(),
	}
}
