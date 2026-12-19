import type { ZoneId } from '../navigation.register'

export type PointOfInterest<Id extends string = string> = {
	id: Id
	name: string
	zone: ZoneId
	position: [number, number, number]
	radius: number
}
