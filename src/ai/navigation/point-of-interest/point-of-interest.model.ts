export type PointOfInterest<Id extends string = string, Group extends string = string> = {
	id: Id
	name: string
	group: Group
	position: [number, number, number]
	radius: number
}
