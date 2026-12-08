import { pointer } from '../camera/lock/pointer-lock.store'
import { EventBus } from '../lib/events/event-bus.model'
import type { MiniGameEvents } from '../ui/mini-game/mini-game.types'
import type { DialogueEvents } from './conversation/dialogue/dialogue.events'
import type { ItemRecord } from './item/items.hooks'
import type { QuestEvents } from './quest/quest.events'

export type DefaultEventMap = {
	character_interacted: { characterId: string }
	item_collected: ItemRecord
	clear_inventory: void
} & DialogueEvents &
	QuestEvents &
	MiniGameEvents

function isPointerLocked() {
	return pointer.isLocked
}

export const eventBus = new EventBus<DefaultEventMap>({
	character_interacted: {
		canEmit: isPointerLocked,
	},
	item_collected: {
		canEmit: isPointerLocked,
	},
})
