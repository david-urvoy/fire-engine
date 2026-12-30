import { ref } from 'valtio'

import { eventBus } from '../../game.events'
import { game } from '../../game.store'
import type {
	DialogueDefinition,
	DialogueNode,
	DialogueOption,
	DialogueParticipant,
	QuestDialogueDefinition,
} from '../dsl/dialogue-definition.type'
import { dialogueStore } from './dialogue.store'

export function questExtensionsFor(
	dialogueId: string,
	extensions: Iterable<QuestDialogueDefinition<string>>,
): QuestDialogueDefinition<string>[] {
	return Array.from(extensions).filter((extension) => extension.dialogueId === dialogueId)
}

export abstract class AbstractDialogue {
	id: string
	protected nodes: Record<string, DialogueNode<string>>
	protected currentNodeId: string
	awaitingChoice: boolean
	protected startedAt: number
	timer: { value: number }
	protected currentLineIndex: number
	protected participants: readonly DialogueParticipant<string>[]
	protected extensions: readonly QuestDialogueDefinition<string>[] = []

	protected constructor(
		dialogue: DialogueDefinition<string>,
		extensions: readonly QuestDialogueDefinition<string>[] = [],
	) {
		this.id = dialogue.id
		this.startedAt = Temporal.Now.instant().epochMilliseconds
		this.awaitingChoice = !!dialogue.nodes[dialogue.entryNodeId]?.choice?.options.length
		this.currentNodeId = dialogue.entryNodeId
		this.timer = ref({ value: 0 })
		this.currentLineIndex = 0

		this.participants = dialogue.participants
		this.extensions = extensions

		this.nodes = extensions.reduce<Record<string, DialogueNode<string>>>(
			(acc, extension) => ({ ...acc, ...extension.nodes }),
			dialogue.nodes,
		)
	}

	start(): this {
		eventBus.emit('dialogue_started', { dialogueId: this.id })
		return this
	}

	involves(characterId: string) {
		return this.participants.some(({ id }) => id === characterId)
	}

	abstract interlocutorOf(characterId: string): string | undefined

	private nextLine() {
		if (!this.node) {
			console.warn(`Node with id "${this.currentNodeId}" not found in dialogue "${this.id}".`)
			return false
		}

		if (this.currentLineIndex < this.node.lines.length - 1) {
			this.currentLineIndex++
			return true
		}

		return false
	}

	private nextNode() {
		if (!this.node) {
			console.warn(`Node with id "${this.currentNodeId}" not found in dialogue "${this.id}".`)
			return false
		}

		if (this.node.nextNodeId) {
			this.currentNodeId = this.node.nextNodeId
			this.currentLineIndex = 0
			this.awaitingChoice = !!this.node?.choice?.options.length
			return true
		}

		return false
	}

	next() {
		this.timer.value = 0

		if (this.awaitingChoice) return this
		if (this.nextLine()) return this
		eventBus.emit('dialogue_node_ended', { dialogueId: this.id, nodeId: this.currentNodeId })

		if (this.nextNode()) return this
		return this.end()
	}

	choose(choice: DialogueOption) {
		if (!this.awaitingChoice) {
			console.warn('No choices available at this time.')
			return this
		}

		const validOption = this.node?.choice?.options.find(({ label }) => label === choice.label)

		if (!validOption) {
			console.warn(`Invalid choice: ${choice.label}`)
			return this
		}

		this.currentNodeId = validOption.nextNodeId
		this.currentLineIndex = 0
		this.awaitingChoice = !!this.node?.choice?.options.length

		return this
	}

	end() {
		eventBus.emit('dialogue_ended', { dialogueId: this.id })
	}

	get node() {
		const node = this.nodes[this.currentNodeId]
		if (node?.choice?.type !== 'extensible') return node

		return {
			...node,
			choice: {
				...node.choice,
				options: [
					...node.choice.options,
					...this.extensions.map(({ option }) => ({
						label: option.label,
						nextNodeId: option.nextNodeId,
					})),
				],
			},
		}
	}

	get line() {
		return this.node?.lines[this.currentLineIndex]
	}

	get choice() {
		return this.node?.choice
	}
}

export class NpcDialogue extends AbstractDialogue {
	public constructor(dialogue: DialogueDefinition<string>) {
		super(dialogue)
	}

	override interlocutorOf(characterId: string) {
		return this.participants.find(({ id }) => id !== characterId)?.id
	}

	override end() {
		super.end()
		const dialogueIndex = dialogueStore.all.indexOf(this)

		if (dialogueIndex !== -1) dialogueStore.all.splice(dialogueIndex, 1)
		else console.warn(`Dialogue with id ${this.id} not found in dialogues array.`)
	}
}

export class PlayerDialogue extends AbstractDialogue {
	locked = true

	public constructor(
		dialogue: DialogueDefinition<string>,
		extensions: readonly QuestDialogueDefinition<string>[],
		{ locked = true }: { locked?: boolean },
	) {
		super(dialogue, extensions)
		this.locked = locked
		dialogueStore.active = this
	}

	override interlocutorOf() {
		return game.controlledCharacter
	}

	override end() {
		super.end()
		dialogueStore.active = undefined
	}
}

export function createDialogue(
	dialogue: DialogueDefinition<string>,
	...extensions: QuestDialogueDefinition<string>[]
): AbstractDialogue {
	if (dialogue.isNpcOnly) {
		const existing = dialogueStore.all.find(({ id }) => id === dialogue.id)
		if (existing) return existing

		const npcDialogue = new NpcDialogue(dialogue)
		dialogueStore.all.push(npcDialogue)
		return npcDialogue.start()
	}

	if (dialogueStore.active?.locked) return dialogueStore.active

	dialogueStore.active?.end()
	return new PlayerDialogue(dialogue, extensions, { locked: dialogue.locked }).start()
}
