import type { Entity } from '../entity.model'
import type { EntityControls } from './entity-controls.model'

export class ControlSystem {
	private controls = new Set<EntityControls>()
	private obstacles = new Set<Entity>()

	step(delta: number) {
		const obstacles = Array.from(this.obstacles).filter((entity) => entity.isEnabled)

		this.controls.forEach((controls) => {
			const { entity } = controls
			if (entity.physic && entity.isEnabled) controls.step(delta, obstacles)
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
