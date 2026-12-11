import { proxy } from 'valtio'

import { audioStore } from '../audio/audio.store'
import { cameraStore } from '../camera/camera.store'
import { pointer } from '../camera/lock/pointer-lock.store'
import { responsiveStore } from '../camera/responsive/responsive.store'
import { interactable } from '../ui/interactable.store'
import { interfaceStore } from '../ui/interface.store'
import { narrativeStore } from '../ui/narrative/narrative.store'
import { tweaksStore } from '../ui/tweaks/tweaks.store'
import { dialogueStore } from './conversation/dialogue/dialogue.store'
import { debugStore } from './debug/debug.store'
import { hidingStore } from './hiding/hiding.store'

export * from './game.constants'

export const game = proxy({
	interface: interfaceStore,

	get isPaused() {
		return this.interface.pauseMenu.isActive || !!this.interface.miniGame.active?.pauseGame
	},
	pause() {
		game.interface.pauseMenu.pause()
	},
	resume() {
		game.interface.pauseMenu.resume()
	},

	get uiMode():
		| 'gameplay'
		| 'pause'
		| 'miniGame'
		| 'playerMenu'
		| 'dialogue'
		| 'narrative'
		| 'hiding' {
		if (this.interface.pauseMenu.isActive) return 'pause'
		if (this.interface.miniGame.active) return 'miniGame'
		if (dialogueStore.active?.locked) return 'dialogue'
		if (this.interface.playerMenu.isOpen) return 'playerMenu'
		if (this.hiding.spot) return 'hiding'
		return 'gameplay'
	},

	camera: cameraStore,
	pointer,
	interactable,
	controlledCharacter: '',
	dialogue: dialogueStore,
	hiding: hidingStore,
	narrative: narrativeStore,

	audio: audioStore,

	debug: debugStore,
	tweaks: tweaksStore,
	responsive: responsiveStore,
	toggleFullscreen: () => {},
})
