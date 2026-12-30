import { proxy } from 'valtio'

import type { NpcDialogue, PlayerDialogue } from './dialogue.model'

export const dialogueStore = proxy({
	active: undefined as PlayerDialogue | undefined,
	all: [] as NpcDialogue[],
	get isLocked() {
		return !!this.active?.locked
	},
	find(dialogueId: string) {
		return [this.active, ...this.all].find((dialogue) => dialogue?.id === dialogueId)
	},
	isTalking(characterId: string) {
		return (
			!!this.active?.involves(characterId) ||
			this.all.some((dialogue) => dialogue.involves(characterId))
		)
	},
})
