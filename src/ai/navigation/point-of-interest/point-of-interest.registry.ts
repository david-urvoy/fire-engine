import { MathUtils } from 'three'

import type { ZoneId } from '../navigation.register'
import type { PointOfInterest } from './point-of-interest.model'

export type Zones = Map<ZoneId, Map<string, PointOfInterest>>

type Occupation = { zone: ZoneId; pointOfInterest: string }

export class PointOfInterestRegistry {
	readonly zones: Zones = new Map()
	private occupations = new Map<string, Occupation>()

	addZone(zone: ZoneId) {
		this.zone(zone)
	}

	addPointOfInterest(pointOfInterest: PointOfInterest) {
		this.zone(pointOfInterest.zone).set(pointOfInterest.id, pointOfInterest)
	}

	removePointOfInterest(pointOfInterest: PointOfInterest) {
		this.zones.get(pointOfInterest.zone)?.delete(pointOfInterest.id)
	}

	occupant(zone: ZoneId, pointOfInterest: string) {
		for (const [character, occupation] of this.occupations)
			if (occupation.zone === zone && occupation.pointOfInterest === pointOfInterest)
				return character
	}

	currentPointOfInterest(character: string) {
		const occupation = this.occupations.get(character)
		if (!occupation) return undefined
		return this.zones.get(occupation.zone)?.get(occupation.pointOfInterest)
	}

	availablePointsOfInterest(zone: ZoneId) {
		return Array.from(this.zones.get(zone)?.values() ?? []).filter(
			({ id }) => this.occupant(zone, id) === undefined,
		)
	}

	nextPointOfInterest(character: string, zone: ZoneId) {
		const options = this.availablePointsOfInterest(zone)
		const next = options[MathUtils.randInt(0, options.length - 1)]
		if (!next) return undefined

		this.occupations.set(character, { zone, pointOfInterest: next.id })
		return next
	}

	leavePointOfInterest(character: string) {
		this.occupations.delete(character)
	}

	private zone(zone: ZoneId) {
		const existing = this.zones.get(zone)
		if (existing) return existing

		const created = new Map<string, PointOfInterest>()
		this.zones.set(zone, created)
		return created
	}
}
