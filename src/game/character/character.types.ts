export interface Character<Id extends string = string> {
	id: Id
	firstName: string
	lastName: string
	age: number
}
