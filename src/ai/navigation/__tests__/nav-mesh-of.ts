import { Polygon, Vector3 } from 'yuka'

import { NavMesh } from '../navmesh.model'

type Rectangle = [minX: number, maxX: number, minZ: number, maxZ: number]

/** Neighbours only connect through a whole side: their corners must match. */
export function navMeshOf(rectangles: Rectangle[]) {
	return new NavMesh().fromPolygons(
		rectangles.map(([minX, maxX, minZ, maxZ]) =>
			new Polygon().fromContour([
				new Vector3(minX, 0, minZ),
				new Vector3(minX, 0, maxZ),
				new Vector3(maxX, 0, maxZ),
				new Vector3(maxX, 0, minZ),
			]),
		),
	)
}
