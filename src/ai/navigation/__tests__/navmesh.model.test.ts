import { describe, expect, it } from 'vitest'
import { Vector3 } from 'yuka'

import { navMeshOf } from './nav-mesh-of'

const CORRIDOR_END = new Vector3(19, 0, 0.5)
const BESIDE_THE_CORRIDOR = new Vector3(2, 0, 1.1)

describe('NavMesh', () => {
	const navMesh = navMeshOf([
		[0, 20, 0, 1],
		[-2, 0, 0, 1],
		[-2, 0, 1, 1.4],
		[-2, 0, 1.4, 3],
		[0, 4, 1.4, 3],
	])

	it('should start from the region with the closest side, not with the closest center', () => {
		expect(navMesh.findPath(BESIDE_THE_CORRIDOR, CORRIDOR_END)).toEqual([
			BESIDE_THE_CORRIDOR,
			CORRIDOR_END,
		])
	})

	it('should reach a point slightly off the navmesh from its own side of the wall', () => {
		expect(navMesh.findPath(CORRIDOR_END, BESIDE_THE_CORRIDOR)).toEqual([
			CORRIDOR_END,
			BESIDE_THE_CORRIDOR,
		])
	})
})
