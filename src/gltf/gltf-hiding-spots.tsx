import type { Object3D } from 'three'

import { usePlayerInZone, useZone } from '../ai/navigation'
import { Entity } from '../game/entity'
import { characterDimensions } from '../game/game.constants'
import { HidingSpot } from '../game/hiding'
import { gltfCuboid } from './gltf-cuboid'

const EXIT_DISTANCE = characterDimensions.radius + 0.05
const FRONT_VIEW = { center: Math.PI, halfRange: Math.PI / 4 }

/**
 * One `HidingSpot` per `HIDING_*` box marker, named by its `label` extra: the player looks out and
 * leaves through its front (+Z). Must be rendered inside a `Zone`, in the markers' space: a spot is
 * only within reach of a player who is in that zone, not through the walls.
 */
export function GLTFHidingSpots({ nodes }: { nodes: Record<string, Object3D> }) {
	const { id: zone } = useZone()
	const isPlayerInZone = usePlayerInZone()
	if (!isPlayerInZone) return null

	return Object.entries(nodes)
		.filter(([name]) => name.startsWith('HIDING_'))
		.map(([name, node]) => {
			const { args, ...placement } = gltfCuboid(node)
			const [halfWidth, halfHeight, halfDepth] = args

			return (
				<group key={name} {...placement}>
					<Entity id={`${zone}/${name}`} name={node.userData.label}>
						<HidingSpot
							viewpoint={[0, halfHeight / 2, halfDepth]}
							exit={[0, -halfHeight, halfDepth + EXIT_DISTANCE]}
							yaw={FRONT_VIEW}
						>
							<mesh visible={false}>
								<boxGeometry args={[halfWidth * 2, halfHeight * 2, halfDepth * 2]} />
							</mesh>
						</HidingSpot>
					</Entity>
				</group>
			)
		})
}
