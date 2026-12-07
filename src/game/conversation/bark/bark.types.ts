import type { Character } from '../../character/character.types'

export type Bark<C extends Character<string>> = {
	id: string
	speakerId?: C['id']
	type: 'bark'
	text: string
}

export type BarkState<C extends Character<string>> = Bark<C> & {
	startedAt: number
	duration: number
}
