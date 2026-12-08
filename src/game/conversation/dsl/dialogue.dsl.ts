import type {
	DialogueDefinition,
	DialogueNode,
	DialogueOption,
	QuestDialogueDefinition,
} from './dialogue-definition.type'

type NodeIdOf<Nodes> = Extract<keyof Nodes, string>

function hasReachableChoice(
	entryNodeId: string,
	nodes: Readonly<Record<string, DialogueNode<string>>>,
): boolean {
	const visited = new Set<string>()
	const toVisit = [entryNodeId]

	while (toVisit.length) {
		const nodeId = toVisit.pop()
		if (!nodeId || visited.has(nodeId)) continue
		visited.add(nodeId)

		const node = nodes[nodeId]
		if (!node) continue

		if (node.choice?.options?.length) return true

		if (node.nextNodeId) toVisit.push(node.nextNodeId)
		for (const choice of node.choice?.options ?? []) {
			toVisit.push(choice.nextNodeId)
		}
	}

	return false
}

export class DialogueBuilder<
	CharacterId extends string,
	DialogueId extends string,
	ParticipantId extends CharacterId = CharacterId,
> {
	private requiredParticipants: ParticipantId[] = []
	private optionalParticipants: ParticipantId[] = []
	private isNpcOnly = false
	private isLocked = false

	constructor(private readonly dialogueId: DialogueId) {}

	withParticipants<
		RequiredIds extends readonly ParticipantId[],
		OptionalIds extends readonly ParticipantId[] = readonly [],
	>(
		requiredIds: RequiredIds,
		optionalIds?: OptionalIds,
	): DialogueBuilder<CharacterId, DialogueId, RequiredIds[number] | OptionalIds[number]> {
		this.requiredParticipants.push(...requiredIds)
		this.optionalParticipants.push(...(optionalIds ?? []))
		return this
	}

	npcOnly() {
		this.isNpcOnly = true
		return this
	}

	locked() {
		this.isLocked = true

		return this
	}

	option() {}

	nodes<Nodes extends Record<string, DialogueNode<ParticipantId, NodeIdOf<Nodes>>>>(
		entryNodeId: NoInfer<NodeIdOf<Nodes>>,
		nodes: Nodes,
	): DialogueDefinition<ParticipantId, DialogueId, NodeIdOf<Nodes>> {
		const hasChoice = hasReachableChoice(entryNodeId, nodes)

		if (this.isNpcOnly && hasChoice) {
			throw new Error('An npcOnly dialogue cannot contain reachable choices.')
		}

		const definition = {
			id: this.dialogueId,
			participants: [
				...this.requiredParticipants.map((id) => ({ id, required: true })),
				...this.optionalParticipants.map((id) => ({ id, required: false })),
			],
			entryNodeId,
			nodes,
		}

		return this.isNpcOnly
			? { ...definition, isNpcOnly: true }
			: { ...definition, isNpcOnly: false, locked: this.isLocked || hasChoice }
	}
}

export const createDialogueBuilder =
	<AllowedId extends string>() =>
	<Id extends string>(dialogueId: Id): DialogueBuilder<AllowedId, Id> =>
		new DialogueBuilder<AllowedId, Id>(dialogueId)

export function questDialogue<
	ParticipantId extends string,
	DialogueNodeId extends string,
	Nodes extends Record<string, DialogueNode<ParticipantId, NodeIdOf<Nodes> | DialogueNodeId>> &
		Partial<Record<DialogueNodeId, never>>,
>(
	dialogue: DialogueDefinition<ParticipantId, string, DialogueNodeId>,
	option: DialogueOption<NoInfer<NodeIdOf<Nodes>>>,
	nodes: Nodes,
): QuestDialogueDefinition<ParticipantId> {
	return { dialogueId: dialogue.id, option, nodes }
}
