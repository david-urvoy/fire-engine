import type { Entity } from '../entity.model'
import type { EntityControls } from './entity-controls.model'

export class ControlSystem {
	private controls = new Set<EntityControls>()
	private obstacles = new Set<Entity>()

	step(delta: number) {
		const obstacles = Array.from(this.obstacles).filter((entity) => entity.isEnabled)

		this.controls.forEach((controls) => {
			const { isEnabled, physic } = controls.entity
			if (isEnabled && physic && !physic.isFlying) controls.step(delta, obstacles)
		})
	}

	register(controls: EntityControls) {
		this.controls.add(controls)
	}

	unregister(controls: EntityControls) {
		this.controls.delete(controls)
	}

	addObstacle(entity: Entity) {
		this.obstacles.add(entity)
	}

	removeObstacle(entity: Entity) {
		this.obstacles.delete(entity)
	}
}
