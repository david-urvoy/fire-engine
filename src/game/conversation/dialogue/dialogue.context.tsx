import { createContext, useCallback, useContext, useState, type PropsWithChildren } from 'react'

import {
	isDialogueDefinition,
	type DialogueDefinition,
	type QuestDialogueDefinition,
} from '../dsl/dialogue-definition.type'

const DialogueContext = createContext<{
	dialogues: ReadonlySet<DialogueDefinition<string>>
	questExtensions: ReadonlySet<QuestDialogueDefinition<string>>
	register: (definition: DialogueDefinition<string> | QuestDialogueDefinition<string>) => void
	unregister: (definition: DialogueDefinition<string> | QuestDialogueDefinition<string>) => void
} | null>(null)

export function DialogueProvider({ children }: PropsWithChildren) {
	const [dialogues, setDialogues] = useState<ReadonlySet<DialogueDefinition<string>>>(
		() => new Set(),
	)
	const [questExtensions, setQuestExtensions] = useState<
		ReadonlySet<QuestDialogueDefinition<string>>
	>(() => new Set())

	const register = useCallback(
		(definition: DialogueDefinition<string> | QuestDialogueDefinition<string>) => {
			if (isDialogueDefinition(definition)) setDialogues((prev) => new Set([...prev, definition]))
			else setQuestExtensions((prev) => new Set([...prev, definition]))
		},
		[],
	)

	const unregister = useCallback(
		(definition: DialogueDefinition<string> | QuestDialogueDefinition<string>) => {
			if (isDialogueDefinition(definition))
				setDialogues((prev) => new Set([...prev].filter((item) => item !== definition)))
			else
				setQuestExtensions((prev) => new Set([...prev].filter((item) => item !== definition)))
		},
		[],
	)

	return (
		<DialogueContext.Provider value={{ dialogues, questExtensions, register, unregister }}>
			{children}
		</DialogueContext.Provider>
	)
}

export function useDialogue() {
	const context = useContext(DialogueContext)
	if (!context) throw new Error('useDialogue must be used inside DialogueProvider')

	return context
}
