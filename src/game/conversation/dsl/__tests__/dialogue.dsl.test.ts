import { describe, expect, it } from 'vitest'

import { createDialogueBuilder, questDialogue } from '../dialogue.dsl'

const dialogue = createDialogueBuilder<'mother' | 'father'>()

const greeting = dialogue('greet')
	.withParticipants(['mother'])
	.nodes('start', {
		start: {
			lines: [{ speakerId: 'mother', text: 'Hi' }],
			choice: { type: 'extensible', options: [{ label: 'Hello', nextNodeId: 'end' }] },
		},
		end: { lines: [{ speakerId: 'mother', text: 'Bye' }] },
	})

describe('createDialogueBuilder', () => {
	it('should build a dialogue from its entry node and nodes', () => {
		const definition = dialogue('meal')
			.withParticipants(['mother'], ['father'])
			.nodes('start', {
				start: { lines: [{ speakerId: 'mother', text: "Let's eat!" }], nextNodeId: 'end' },
				end: { lines: [{ speakerId: 'father', text: 'Thanks' }] },
			})

		expect(definition).toMatchObject({
			id: 'meal',
			entryNodeId: 'start',
			participants: [
				{ id: 'mother', required: true },
				{ id: 'father', required: false },
			],
		})
		expect(Object.keys(definition.nodes)).toEqual(['start', 'end'])
	})

	it('should not define locked on an npc only dialogue', () => {
		const definition = dialogue('ambient')
			.withParticipants(['mother'])
			.npcOnly()
			.nodes('start', { start: { lines: [{ speakerId: 'mother', text: 'Hi' }] } })

		expect(definition).not.toHaveProperty('locked')
	})

	it('should reject an npc only dialogue with a reachable choice', () => {
		const builder = dialogue('ambient').withParticipants(['mother']).npcOnly()

		expect(() =>
			builder.nodes('start', {
				start: {
					lines: [{ speakerId: 'mother', text: 'Hi' }],
					choice: { options: [{ label: 'Hello', nextNodeId: 'start' }] },
				},
			}),
		).toThrow('npcOnly')
	})

	it('should lock a dialogue with a reachable choice', () => {
		expect(greeting).toMatchObject({ isNpcOnly: false, locked: true })
	})
})

describe('questDialogue', () => {
	it('should attach the quest to the extended dialogue', () => {
		const quest = questDialogue(
			greeting,
			{ label: 'Quest', nextNodeId: 'quest' },
			{ quest: { lines: [{ speakerId: 'mother', text: 'Go' }], nextNodeId: 'end' } },
		)

		expect(quest).toEqual({
			dialogueId: 'greet',
			option: { label: 'Quest', nextNodeId: 'quest' },
			nodes: { quest: { lines: [{ speakerId: 'mother', text: 'Go' }], nextNodeId: 'end' } },
		})
	})
})
