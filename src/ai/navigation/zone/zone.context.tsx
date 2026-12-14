import { createContext, useContext } from 'react'

export type ZoneContextValue<Id extends string = string> = {
	id: Id
	/** Ids of the characters currently inside the zone, kept up to date by its `ZoneSensor`. */
	characters: Set<string>
}

export const ZoneContext = createContext<ZoneContextValue | null>(null)

export function useZone<Id extends string = string>() {
	const zone = useContext(ZoneContext)
	if (!zone) throw new Error('useZone must be used within a Zone')

	return zone as ZoneContextValue<Id>
}
