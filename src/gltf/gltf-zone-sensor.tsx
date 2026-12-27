import type { Object3D } from 'three'

import { ZoneSensor } from '../ai/navigation'
import { gltfCuboid } from './gltf-cuboid'

/** `ZoneSensor` over the `ZONE_SENSOR` box marker. Must be rendered inside a `Zone`. */
export function GLTFZoneSensor({ nodes }: { nodes: { ZONE_SENSOR: Object3D } }) {
	return <ZoneSensor {...gltfCuboid(nodes.ZONE_SENSOR)} />
}
