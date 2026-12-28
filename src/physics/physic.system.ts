import type { Entity } from '../game/entity/entity.model'
import { PhysicState } from '../game/entity/physic-state.model'

type PhysicEntry = {
	entity: Entity
	move?: (delta: number) => void
}

export class PhysicSystem {
	private entries = new Map<string, PhysicEntry>()

	step(delta: number) {
		this.entries.forEach(({ entity, move }) => {
			if (entity.isEnabled) move?.(delta)
		})
	}

	register(entry: PhysicEntry) {
		entry.entity.physic ??= new PhysicState()
		this.entries.set(entry.entity.id, entry)
	}

	unregister(entityId: string) {
		this.entries.delete(entityId)
	}
}
