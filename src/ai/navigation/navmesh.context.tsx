import { createContext, use, useContext, useEffect, useState, type PropsWithChildren } from 'react'
import { NavMesh, NavMeshLoader } from 'yuka'

type NavMeshContextValue = {
	navMesh?: NavMesh
	setNavMeshSource: (source: string) => void
}

const NavMeshContext = createContext<NavMeshContextValue | null>(null)

const navMeshCache = new Map<string, Promise<NavMesh>>()

export function NavMeshProvider({ children }: PropsWithChildren) {
	const [source, setNavMeshSource] = useState<string | null>(null)

	const navMesh = source
		? use(navMeshCache.getOrInsertComputed(source, () => new NavMeshLoader().load(source)))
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
