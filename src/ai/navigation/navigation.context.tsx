import { createContext, useContext, useState, type PropsWithChildren } from 'react'

import type { PointOfInterest } from './point-of-interest/point-of-interest.model'
import { PointOfInterestRegistry, type Zones } from './point-of-interest/point-of-interest.registry'

type NavigationContextType = {
	zones: Zones
	addZone: (zone: string) => void
	addPointOfInterest: (pointOfInterest: PointOfInterest) => void
	removePointOfInterest: (pointOfInterest: PointOfInterest) => void
	nextPointOfInterest: (character: string, zone: string) => PointOfInterest | undefined
	leavePointOfInterest: (character: string) => void
}

const NavigationContext = createContext<NavigationContextType | null>(null)

export function NavigationProvider({ children }: PropsWithChildren) {
	const [value] = useState<NavigationContextType>(() => {
		const registry = new PointOfInterestRegistry()
		return {
			zones: registry.zones,
			addZone: (zone) => registry.addZone(zone),
			addPointOfInterest: (pointOfInterest) => registry.addPointOfInterest(pointOfInterest),
			removePointOfInterest: (pointOfInterest) => registry.removePointOfInterest(pointOfInterest),
			nextPointOfInterest: (character, zone) => registry.nextPointOfInterest(character, zone),
			leavePointOfInterest: (character) => registry.leavePointOfInterest(character),
		}
	})

	return <NavigationContext.Provider value={value}>{children}</NavigationContext.Provider>
}

export function useNavigation() {
	const context = useContext(NavigationContext)
	if (!context) throw new Error('useNavigation must be used within a NavigationProvider')

	return context
}
