import { LineSegment, NavMeshLoader, Vector3, NavMesh as YukaNavMesh, type Polygon } from 'yuka'

declare module 'yuka/src/navigation/navmesh/NavMeshLoader' {
	/** Read by Yuka's loader but missing from `@types/yuka`. */
	interface NavMeshLoaderOptions {
		mergeConvexRegions?: boolean
	}
}

/**
 * Yuka's convex region merge never ends on some navmeshes (starship's lower deck): once two
 * regions sharing several edges are merged, it still tries to merge the merged region with
 * itself and breaks its edge loop. Regions stay the mesh's triangles.
 */
const MERGE_CONVEX_REGIONS = false

export class NavMesh extends YukaNavMesh {
	override mergeConvexRegions = MERGE_CONVEX_REGIONS

	static async load(source: string) {
		const { regions } = await new NavMeshLoader().load(source, {
			mergeConvexRegions: MERGE_CONVEX_REGIONS,
		})
		return new NavMesh().fromPolygons(regions)
	}

	/**
	 * Where a path starts or ends off the navmesh. Yuka compares the centers of the regions, which may
	 * pick one behind a wall.
	 */
	override getClosestRegion(point: Vector3) {
		return this.regions.reduce((closest, region) =>
			squaredDistanceToSides(region, point) < squaredDistanceToSides(closest, point)
				? region
				: closest,
		)
	}
}

function squaredDistanceToSides(region: Polygon, point: Vector3) {
	const corners = region.getContour([])
	const distances = corners.map((corner, index) =>
		new LineSegment(corners.at(index - 1), corner)
			.closestPointToPoint(point, true, new Vector3())
			.squaredDistanceTo(point),
	)
	return Math.min(...distances)
}
