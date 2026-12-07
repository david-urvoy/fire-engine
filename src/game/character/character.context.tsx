import { createContext, useContext, type PropsWithChildren } from 'react'

import type { Character } from './character.types'

const CharacterContext = createContext<Character | null>(null)

export function CharacterProvider({
	character,
	children,
}: PropsWithChildren<{ character: Character }>) {
	return <CharacterContext.Provider value={character}>{children}</CharacterContext.Provider>
}

export function useCharacter() {
	const character = useContext(CharacterContext)

	if (!character) throw new Error('useCharacter must be used within a CharacterProvider')

	return character
}
