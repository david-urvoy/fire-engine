import type { EntityControls } from './entity-controls.model'

export class EntityControlsManager {
	private readonly controls = new Map<string, EntityControls>()

	add(controls: EntityControls) {
		this.controls.set(controls.id, controls)
		return controls
	}

	get(id: string): EntityControls | undefined {
		return this.controls.get(id)
	}

	delete(controls: EntityControls) {
		return this.controls.delete(controls.id)
	}
}
