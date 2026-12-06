import { GravitySystem } from '../../physics/gravity/gravity.system'
import { PhysicSystem } from '../../physics/physic.system'
import { DialogueSystem } from '../conversation/dialogue/dialogue.system'
import { ControlSystem } from '../entity/controls/control.system'
import { MAX_FRAME_DELTA } from '../game.constants'

export class GameLoopSystem {
	gravity = new GravitySystem()
	controls = new ControlSystem()
	physic = new PhysicSystem()
	dialogue = new DialogueSystem()

	step(frameDelta: number) {
		const delta = Math.min(frameDelta, MAX_FRAME_DELTA)

		this.gravity.step(delta)
		this.controls.step(delta)
		this.physic.step(delta)
		this.dialogue.step(delta)
	}
}
