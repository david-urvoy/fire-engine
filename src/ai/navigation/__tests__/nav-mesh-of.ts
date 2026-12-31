import { NavMesh, Polygon, Vector3 } from 'yuka'

type Rectangle = [minX: number, maxX: number, minZ: number, maxZ: number]

/** Neighbours only connect through a whole side: their corners must match. */
export function navMeshOf(rectangles: Rectangle[]) {
	const navMesh = new NavMesh()
	navMesh.mergeConvexRegions = false

	return navMesh.fromPolygons(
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
