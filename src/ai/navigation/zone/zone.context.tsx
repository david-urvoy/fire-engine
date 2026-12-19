import { createContext, useContext } from 'react'

import type { ZoneId } from '../navigation.register'

export type ZoneContextValue = {
	id: ZoneId
	/** Ids of the characters currently inside the zone, kept up to date by its `ZoneSensor`. */
	characters: Set<string>
}

export const ZoneContext = createContext<ZoneContextValue | null>(null)

export function useZone() {
	const zone = useContext(ZoneContext)
	if (!zone) throw new Error('useZone must be used within a Zone')

	return zone
}
