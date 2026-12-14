import { createContext, use, useContext, useEffect, useState, type PropsWithChildren } from 'react'
import { NavMesh, NavMeshLoader } from 'yuka'

type NavMeshContextValue = {
	navMesh?: NavMesh
	setNavMeshSource: (source: string) => void
}

const NavMeshContext = createContext<NavMeshContextValue | null>(null)

declare module 'yuka/src/navigation/navmesh/NavMeshLoader' {
	/** Read by Yuka's loader but missing from `@types/yuka`. */
	interface NavMeshLoaderOptions {
		mergeConvexRegions?: boolean
	}
}

const navMeshCache = new Map<string, Promise<NavMesh>>()

/**
 * Yuka's convex region merge never ends on some navmeshes (starship's lower deck): once two
 * regions sharing several edges are merged, it still tries to merge the merged region with
 * itself and breaks its edge loop. Regions stay the mesh's triangles.
 */
const LOADER_OPTIONS = { mergeConvexRegions: false }

export function NavMeshProvider({ children }: PropsWithChildren) {
	const [source, setNavMeshSource] = useState<string | null>(null)

	const navMesh = source
		? use(
				navMeshCache.getOrInsertComputed(source, () =>
					new NavMeshLoader().load(source, LOADER_OPTIONS),
				),
			)
		: undefined

	return (
		<NavMeshContext.Provider value={{ navMesh, setNavMeshSource }}>
			{children}
		</NavMeshContext.Provider>
	)
}

export function useNavMesh() {
	const context = useContext(NavMeshContext)

	if (!context) {
		throw new Error('useNavMesh must be used within a NavMeshProvider')
	}

	return context
}

export function useLoadNavMesh(navmesh: string) {
	const { setNavMeshSource } = useNavMesh()
	useEffect(() => setNavMeshSource(navmesh), [navmesh, setNavMeshSource])
}
