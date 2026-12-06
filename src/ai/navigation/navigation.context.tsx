import { createContext, useContext, useState, type PropsWithChildren } from 'react'

import { PointOfInterestRegistry } from './point-of-interest/point-of-interest.registry'

const NavigationContext = createContext<PointOfInterestRegistry | null>(null)

export function NavigationProvider({ children }: PropsWithChildren) {
	const [registry] = useState(() => new PointOfInterestRegistry())

	return <NavigationContext.Provider value={registry}>{children}</NavigationContext.Provider>
}

export function useNavigation() {
	const context = useContext(NavigationContext)
	if (!context) throw new Error('useNavigation must be used within a NavigationProvider')

	return context
}
