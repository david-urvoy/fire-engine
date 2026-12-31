import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { eventBus } from '../../../game.events'
import { game } from '../../../game.store'
import type {
	DialogueDefinition,
	QuestDialogueDefinition,
} from '../../dsl/dialogue-definition.type'
import { questDialogue } from '../../dsl/dialogue.dsl'
import { createDialogue, questExtensionsFor } from '../dialogue.model'
import { dialogueStore } from '../dialogue.store'
import { DialogueSystem } from '../dialogue.system'

function greeting(
	choiceType?: 'fixed' | 'extensible',
): DialogueDefinition<'mother', 'greeting', 'greet' | 'bye'> {
	const options = [{ label: 'Hi mom', nextNodeId: 'bye' as const }]
	return {
		id: 'greeting',
		participants: [{ id: 'mother' }],
		entryNodeId: 'greet',
		nodes: {
			greet: {
				lines: [{ speakerId: 'mother', text: 'Hi' }],
				choice: choiceType ? { type: choiceType, options } : { options },
			},
			bye: { lines: [{ speakerId: 'mother', text: 'Bye' }] },
		},
		isNpcOnly: false,
	}
}

const motherQuest = questDialogue(
	greeting(),
	{ label: 'Start quest', nextNodeId: 'quest' },
	{ quest: { lines: [{ speakerId: 'mother', text: 'Go' }], nextNodeId: 'bye' } },
)

const sisterQuest: QuestDialogueDefinition<string> = {
	dialogueId: 'sister_greeting',
	option: { label: 'Sister quest', nextNodeId: 'sister_quest' },
	nodes: { sister_quest: { lines: [{ speakerId: 'sister', text: 'Hey' }] } },
}

function optionLabels() {
	return dialogueStore.active?.choice?.options.map(({ label }) => label)
}

function optionColors() {
	return dialogueStore.active?.choice?.options.map(({ color }) => color)
}

function definition(
	id: string,
	options: { isNpcOnly?: boolean; locked?: boolean } = {},
): DialogueDefinition<string> {
	const { isNpcOnly = false, locked = false } = options
	const base = {
		id,
		participants: [{ id: 'npc' }],
		entryNodeId: 'start',
		nodes: { start: { lines: [{ speakerId: 'npc', text: 'Hello' }] } },
	}
	return isNpcOnly ? { ...base, isNpcOnly: true } : { ...base, isNpcOnly: false, locked }
}

function endedDialogues() {
	const listener = vi.fn()
	const unsubscribe = eventBus.on('dialogue_ended', listener)
	return {
		ids: () => listener.mock.calls.map(([{ dialogueId }]) => dialogueId),
		unsubscribe,
	}
}

beforeAll(() => {
	vi.stubGlobal('Temporal', { Now: { instant: () => ({ epochMilliseconds: 0 }) } })
})

afterEach(() => {
	dialogueStore.active = undefined
	dialogueStore.all.splice(0)
})

describe('createDialogue', () => {
	it('should register npc dialogues so the system can play them', () => {
		createDialogue(definition('ambient', { isNpcOnly: true }))

		expect(dialogueStore.all.map(({ id }) => id)).toEqual(['ambient'])
	})

	it('should not duplicate an npc dialogue already playing', () => {
		const first = createDialogue(definition('ambient', { isNpcOnly: true }))
		const second = createDialogue(definition('ambient', { isNpcOnly: true }))

		expect(dialogueStore.all).toHaveLength(1)
		expect(second.id).toBe(first.id)
	})

	it('should end an unlocked player dialogue before starting another one', () => {
		const ended = endedDialogues()
		createDialogue(definition('first'))
		createDialogue(definition('second'))

		expect(ended.ids()).toEqual(['first'])
		expect(dialogueStore.active?.id).toBe('second')
		ended.unsubscribe()
	})

	it('should keep a locked player dialogue', () => {
		const ended = endedDialogues()
		createDialogue(definition('first', { locked: true }))
		createDialogue(definition('second'))

		expect(ended.ids()).toEqual([])
		expect(dialogueStore.active?.id).toBe('first')
		ended.unsubscribe()
	})
})

describe('interlocutorOf', () => {
	it('should be the player in their own dialogue', () => {
		game.controlledCharacter = 'player'
		createDialogue(greeting())

		expect(dialogueStore.active?.interlocutorOf()).toBe('player')
		game.controlledCharacter = ''
	})

	it('should be the other participant between npcs', () => {
		createDialogue({
			...definition('ambient', { isNpcOnly: true }),
			participants: [{ id: 'mother' }, { id: 'father' }],
		})

		expect(dialogueStore.all[0]?.interlocutorOf('mother')).toBe('father')
		expect(dialogueStore.all[0]?.interlocutorOf('father')).toBe('mother')
	})
})

describe('DialogueSystem', () => {
	it('should step every npc dialogue even when one of them ends', () => {
		const ended = endedDialogues()
		createDialogue(definition('first', { isNpcOnly: true }))
		createDialogue(definition('second', { isNpcOnly: true }))

		new DialogueSystem().step(5)

		expect(ended.ids()).toEqual(['first', 'second'])
		expect(dialogueStore.all).toHaveLength(0)
		ended.unsubscribe()
	})
})

describe('questExtensionsFor', () => {
	it('should keep only the quest extensions of the given dialogue', () => {
		expect(questExtensionsFor('greeting', new Set([motherQuest, sisterQuest]))).toEqual([
			motherQuest,
		])
	})
})

describe('quest extensions', () => {
	it('should add quest options to extensible choices', () => {
		createDialogue(greeting('extensible'), motherQuest)

		expect(optionLabels()).toEqual(['Hi mom', 'Start quest'])
	})

	it('should color quest options in green by default', () => {
		createDialogue(greeting('extensible'), motherQuest)

		expect(optionColors()).toEqual([undefined, 'green'])
	})

	it('should keep the color chosen for a quest option', () => {
		createDialogue(greeting('extensible'), {
			...motherQuest,
			option: { ...motherQuest.option, color: 'pink' },
		})

		expect(optionColors()).toEqual([undefined, 'pink'])
	})

	it('should not add quest options to fixed choices', () => {
		createDialogue(greeting('fixed'), motherQuest)

		expect(optionLabels()).toEqual(['Hi mom'])
	})

	it('should not add quest options to choices without a type', () => {
		createDialogue(greeting(), motherQuest)

		expect(optionLabels()).toEqual(['Hi mom'])
	})

	it('should let quest nodes link back to the dialogue nodes', () => {
		createDialogue(greeting('extensible'), motherQuest)

		dialogueStore.active?.choose({ label: 'Start quest', nextNodeId: 'quest' })
		expect(dialogueStore.active?.line?.text).toBe('Go')

		dialogueStore.active?.next()
		expect(dialogueStore.active?.line?.text).toBe('Bye')
	})
})

describe('dialogue_started', () => {
	it('should be emitted once the player dialogue is active and configured', () => {
		const states: { id?: string; locked?: boolean }[] = []
		const unsubscribe = eventBus.on('dialogue_started', () => {
			states.push({ id: dialogueStore.active?.id, locked: dialogueStore.active?.locked })
		})

		createDialogue(definition('first'))

		expect(states).toEqual([{ id: 'first', locked: false }])
		unsubscribe()
	})

	it('should be emitted once the npc dialogue is registered', () => {
		const registered: string[][] = []
		const unsubscribe = eventBus.on('dialogue_started', () => {
			registered.push(dialogueStore.all.map(({ id }) => id))
		})

		createDialogue(definition('ambient', { isNpcOnly: true }))

		expect(registered).toEqual([['ambient']])
		unsubscribe()
	})
})
