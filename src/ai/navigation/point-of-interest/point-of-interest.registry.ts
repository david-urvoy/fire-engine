import { MathUtils } from 'three'

import type { PointOfInterest } from './point-of-interest.model'

export type Zones = Map<string, Map<string, PointOfInterest>>

type Occupation = { zone: string; pointOfInterest: string }

export class PointOfInterestRegistry {
	readonly zones: Zones = new Map()
	private occupations = new Map<string, Occupation>()

	addZone(zone: string) {
		this.zone(zone)
	}

	addPointOfInterest(pointOfInterest: PointOfInterest) {
		this.zone(pointOfInterest.group).set(pointOfInterest.id, pointOfInterest)
	}

	removePointOfInterest(pointOfInterest: PointOfInterest) {
		this.zones.get(pointOfInterest.group)?.delete(pointOfInterest.id)
	}

	occupant(zone: string, pointOfInterest: string) {
		for (const [character, occupation] of this.occupations)
			if (occupation.zone === zone && occupation.pointOfInterest === pointOfInterest)
				return character
	}

	currentPointOfInterest(character: string) {
		const occupation = this.occupations.get(character)
		if (!occupation) return undefined
		return this.zones.get(occupation.zone)?.get(occupation.pointOfInterest)
	}

	availablePointsOfInterest(zone: string) {
		return Array.from(this.zones.get(zone)?.values() ?? []).filter(
			({ id }) => this.occupant(zone, id) === undefined,
		)
	}

	nextPointOfInterest(character: string, zone: string) {
		const options = this.availablePointsOfInterest(zone)
		const next = options[MathUtils.randInt(0, options.length - 1)]
		if (!next) return undefined

		this.occupations.set(character, { zone, pointOfInterest: next.id })
		return next
	}

	leavePointOfInterest(character: string) {
		this.occupations.delete(character)
	}

	private zone(zone: string) {
		const existing = this.zones.get(zone)
		if (existing) return existing

		const created = new Map<string, PointOfInterest>()
		this.zones.set(zone, created)
		return created
	}
}
