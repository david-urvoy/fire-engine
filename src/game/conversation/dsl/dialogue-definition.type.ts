export type ParticipantRole = 'npc' | 'player'

export interface DialogueLine<Id extends string> {
	speakerId: Id
	text: string
}

export type DialogueOptionColor = 'cyan' | 'pink' | 'green'

export interface DialogueOption<NodeId extends string = string> {
	label: string
	nextNodeId: NodeId
	color?: DialogueOptionColor
}

export interface DialogueNode<Id extends string, NodeId extends string = string> {
	lines: DialogueLine<Id>[]
	choice?: {
		options: DialogueOption<NodeId>[]
		type?: 'fixed' | 'extensible'
	}
	nextNodeId?: NodeId
}

export interface DialogueParticipant<Id extends string> {
	id: Id
	required?: boolean
}

export type DialogueDefinition<
	P extends string,
	Id extends string = string,
	NodeId extends string = string,
> = {
	id: Id
	participants: readonly DialogueParticipant<P>[]
} & ({
	entryNodeId: NodeId
	nodes: Record<NodeId, DialogueNode<P, NodeId>>
} & (
	| {
			isNpcOnly: true
			locked?: never
	  }
	| {
			isNpcOnly: false
			locked?: boolean
	  }
))

export function isDialogueDefinition<P extends string, Id extends string = string>(
	dialogue: DialogueDefinition<P, Id> | QuestDialogueDefinition<P>,
): dialogue is DialogueDefinition<P, Id> {
	return 'entryNodeId' in dialogue && 'nodes' in dialogue
}

export interface QuestDialogueDefinition<P extends string> {
	dialogueId: string
	option: DialogueOption
	nodes: Record<string, DialogueNode<P>>
}
