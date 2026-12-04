import type { Entity } from '../game/entity/entity.model'

type PhysicEntry = {
	entity: Entity
	move?: () => void
}

export class PhysicSystem {
	private entities = new Map<string, PhysicEntry & { refCount: number }>()

	step(delta: number) {
		this.entities.forEach(({ entity, move }) => {
			if (!entity.physic || entity.physic.isSleeping) return
			if (entity.getSpeed() === 0 && !entity.pendingTeleport) return

			entity.velocity.multiplyScalar(delta)
			move?.()
		})
	}

	register(character: PhysicEntry) {
		const id = character.entity.id
		const existing = this.entities.get(id)

		if (existing) {
			if (character.move && !existing.move) existing.move = character.move
			existing.refCount = (existing.refCount ?? 1) + 1
		} else {
			const { entity } = character

			if (!entity.physic) {
				entity.physic = {
					isGrounded: false,
					setGrounded: (grounded: boolean) => {
						entity.physic!.isGrounded = grounded
					},
					isSleeping: false,
				}
			}

			this.entities.set(id, {
				...character,
				refCount: 1,
			})
		}
	}

	unregister(entityId: string) {
		const existing = this.entities.get(entityId)
		if (!existing) return

		if (existing.refCount <= 1) this.entities.delete(entityId)
		else {
			existing.refCount = existing.refCount - 1
		}
	}
}
