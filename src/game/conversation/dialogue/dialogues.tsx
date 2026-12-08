import { useEffect } from 'react'

import { useCharacter } from '../../character/character.context'
import { eventBus } from '../../game.events'
import type { DialogueDefinition } from '../dsl/dialogue-definition.type'
import { useDialogue } from './dialogue.context'
import { createDialogue, questExtensionsFor } from './dialogue.model'

export interface DialogueProps {
	resolver: () => DialogueDefinition<string>
}

export function Dialogues({ resolver }: DialogueProps) {
	const { id } = useCharacter()
	const { questExtensions } = useDialogue()

	useEffect(() => {
		const unsubscribe = eventBus.on('character_interacted', ({ characterId }) => {
			if (characterId !== id) return
			const dialogue = resolver()
			createDialogue(structuredClone(dialogue), ...questExtensionsFor(dialogue.id, questExtensions))
		})

		return () => unsubscribe()
	}, [id, resolver, questExtensions])

	return <></>
}
