import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { eventBus } from '../../../../lib/events/event-bus'
import type { DialogueDefinition } from '../../dsl/dialogue-definition.type'
import { createDialogue } from '../dialogue.model'
import { dialogueStore } from '../dialogue.store'
import { DialogueSystem } from '../dialogue.system'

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
