import type { AbstractDialogue } from './dialogue.model'
import { dialogueStore } from './dialogue.store'

export class DialogueSystem {
	private _step({ dialogue, delta }: { dialogue: AbstractDialogue; delta: number }) {
		dialogue.timer.value = (dialogue.timer.value || 0) + delta

		if (dialogue.timer.value >= 5) {
			dialogue.timer.value = 0
			dialogue.next()
		}
	}

	step(delta: number) {
		Array.from(dialogueStore.all).forEach((dialogue) => this._step({ dialogue, delta }))
		if (dialogueStore.active) this._step({ dialogue: dialogueStore.active, delta })
	}
}
