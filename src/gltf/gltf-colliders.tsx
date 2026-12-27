import { CuboidCollider } from '@react-three/rapier'
import type { Object3D } from 'three'

import { gltfCuboid } from './gltf-cuboid'

/** One `CuboidCollider` per box marker whose name starts with `prefix`. */
export function GLTFColliders({
	nodes,
	prefix = 'COL_',
}: {
	nodes: Record<string, Object3D>
	prefix?: string
}) {
	return Object.entries(nodes)
		.filter(([name]) => name.startsWith(prefix))
		.map(([name, node]) => <CuboidCollider key={name} name={name} {...gltfCuboid(node)} />)
}
