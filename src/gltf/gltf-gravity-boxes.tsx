import type { Object3D } from 'three'

import { GravityBox } from '../physics/gravity/gravity-fields'
import { gltfCuboid } from './gltf-cuboid'

export function GLTFGravityBoxes({
	nodes,
	prefix = 'GRAVITY_',
	acceleration,
}: {
	nodes: Record<string, Object3D>
	prefix?: string
	acceleration?: number
}) {
	return Object.entries(nodes)
		.filter(([name]) => name.startsWith(prefix))
		.map(([name, node]) => (
			<GravityBox key={name} acceleration={acceleration} {...gltfCuboid(node)} />
		))
}
