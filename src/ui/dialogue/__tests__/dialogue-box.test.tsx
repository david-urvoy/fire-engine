import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { createDialogue } from '../../../game/conversation/dialogue/dialogue.model'
import { dialogueStore } from '../../../game/conversation/dialogue/dialogue.store'
import { createDialogueBuilder, questDialogue } from '../../../game/conversation/dsl/dialogue.dsl'
import { EntityManager } from '../../../game/entity/entity.manager'
import { GameContext, type GameContextValue } from '../../../game/game.context'
import { DialogueBox } from '../dialogue-box'

const greeting = createDialogueBuilder<'mother'>()('greeting')
	.withParticipants(['mother'])
	.nodes('greet', {
		greet: {
			lines: [{ speakerId: 'mother', text: 'Hi' }],
			choice: {
				type: 'extensible',
				options: [
					{ label: 'First cyan', nextNodeId: 'bye' },
					{ label: 'Pink', nextNodeId: 'bye', color: 'pink' },
					{ label: 'Second cyan', nextNodeId: 'bye', color: 'cyan' },
				],
			},
		},
		bye: { lines: [{ speakerId: 'mother', text: 'Bye' }] },
	})

const quest = questDialogue(
	greeting,
	{ label: 'Quest', nextNodeId: 'quest' },
	{ quest: { lines: [{ speakerId: 'mother', text: 'Go' }] } },
)

function displayedOptions() {
	const context = { entityManager: new EntityManager() } as GameContextValue
	const html = renderToStaticMarkup(
		<GameContext.Provider value={context}>
			<DialogueBox />
		</GameContext.Provider>,
	)
	return Array.from(html.matchAll(/([^<>]+)<\/button>/g), ([, label]) => label)
}

describe('DialogueBox', () => {
	beforeEach(() => {
		vi.stubGlobal('Temporal', { Now: { instant: () => ({ epochMilliseconds: 0 }) } })
	})

	afterEach(() => {
		dialogueStore.active = undefined
		vi.unstubAllGlobals()
	})

	it('should show the quest options first, then the pink ones, then the others', () => {
		createDialogue(greeting, quest)

		expect(displayedOptions()).toEqual(['Quest', 'Pink', 'First cyan', 'Second cyan'])
	})
})
