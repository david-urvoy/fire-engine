import type { EntityControls } from './entity-controls.model'

export class ControlSystem {
	private controls = new Set<EntityControls>()

	step(delta: number) {
		this.controls.forEach((controls) => {
			if (controls.entity.physic) controls.step(delta)
		})
	}

	register(controls: EntityControls) {
		this.controls.add(controls)
	}

	unregister(controls: EntityControls) {
		this.controls.delete(controls)
	}
}
