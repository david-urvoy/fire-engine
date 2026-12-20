import { describe, expect, it } from 'vitest'

import type { PointOfInterest } from '../point-of-interest.model'
import { PointOfInterestRegistry } from '../point-of-interest.registry'

function pointOfInterest(id: string, zone = 'kitchen'): PointOfInterest {
	return { id, name: id, zone, position: [0, 0, 0], radius: 1 }
}

function registryWith(...ids: string[]) {
	const registry = new PointOfInterestRegistry()
	registry.addZone('kitchen')
	ids.forEach((id) => registry.addPointOfInterest(pointOfInterest(id)))
	return registry
}

describe('PointOfInterestRegistry', () => {
	it('registers points of interest even before their zone', () => {
		const registry = new PointOfInterestRegistry()
		registry.addPointOfInterest(pointOfInterest('bar'))
		registry.addZone('kitchen')

		expect(registry.zones.get('kitchen')?.has('bar')).toBe(true)
	})

	it('assigns an available point of interest to a character', () => {
		const registry = registryWith('bar')

		expect(registry.nextPointOfInterest('sister', ['kitchen'])?.id).toBe('bar')
		expect(registry.occupant('kitchen', 'bar')).toBe('sister')
		expect(registry.currentPointOfInterest('sister')?.id).toBe('bar')
	})

	it('never assigns a point of interest occupied by another character', () => {
		const registry = registryWith('bar', 'sink', 'table')
		const taken = registry.nextPointOfInterest('mother', ['kitchen'])?.id

		for (let i = 0; i < 20; i++) {
			const next = registry.nextPointOfInterest('sister', ['kitchen'])
			expect(next?.id).toBeDefined()
			expect(next?.id).not.toBe(taken)
		}
	})

	it('moves a character to another point of interest and frees the previous one', () => {
		const registry = registryWith('bar', 'sink')
		const first = registry.nextPointOfInterest('sister', ['kitchen'])?.id
		const second = registry.nextPointOfInterest('sister', ['kitchen'])?.id

		expect(second).toBeDefined()
		expect(second).not.toBe(first)
		expect(registry.occupant('kitchen', first ?? '')).toBeUndefined()
	})

	it('returns undefined and keeps the current one when nothing is available', () => {
		const registry = registryWith('bar')
		registry.nextPointOfInterest('sister', ['kitchen'])

		expect(registry.nextPointOfInterest('sister', ['kitchen'])).toBeUndefined()
		expect(registry.nextPointOfInterest('mother', ['kitchen'])).toBeUndefined()
		expect(registry.occupant('kitchen', 'bar')).toBe('sister')
	})

	it('frees the point of interest when its character leaves', () => {
		const registry = registryWith('bar')
		registry.nextPointOfInterest('sister', ['kitchen'])
		registry.leavePointOfInterest('sister')

		expect(registry.occupant('kitchen', 'bar')).toBeUndefined()
		expect(registry.nextPointOfInterest('mother', ['kitchen'])?.id).toBe('bar')
	})

	it('draws among the points of interest of every given zone', () => {
		const registry = registryWith('bar')
		registry.addPointOfInterest(pointOfInterest('table', 'cafeteria'))
		const drawn = new Set<string>()

		for (let i = 0; i < 50; i++) {
			const next = registry.nextPointOfInterest('sister', ['kitchen', 'cafeteria'])
			if (next) drawn.add(`${next.zone}/${next.id}`)
		}

		expect(drawn).toEqual(new Set(['kitchen/bar', 'cafeteria/table']))
		expect(registry.currentPointOfInterest('sister')).toBeDefined()
	})

	it('skips the zones without a free point of interest', () => {
		const registry = registryWith('bar')
		registry.addZone('cafeteria')
		registry.addPointOfInterest(pointOfInterest('table', 'cafeteria'))
		registry.nextPointOfInterest('mother', ['cafeteria'])

		for (let i = 0; i < 10; i++) {
			expect(registry.nextPointOfInterest('sister', ['kitchen', 'cafeteria', 'gym'])?.id).toBe(
				'bar',
			)
			registry.leavePointOfInterest('sister')
		}
	})

	it('keeps occupation across re-registration of the same point of interest', () => {
		const registry = registryWith('bar')
		registry.nextPointOfInterest('sister', ['kitchen'])
		registry.removePointOfInterest(pointOfInterest('bar'))
		registry.addPointOfInterest(pointOfInterest('bar'))

		expect(registry.nextPointOfInterest('mother', ['kitchen'])).toBeUndefined()
	})
})
