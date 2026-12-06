import { proxy } from 'valtio'

import { game } from '../../game'

export const playerMenuStore = proxy({
	isOpen: false,
	open() {
		playerMenuStore.isOpen = true
		game.pointer.unlock()
	},
	close() {
		if (!playerMenuStore.isOpen) return

		playerMenuStore.isOpen = false
		game.pointer.lock()
	},
	toggle() {
		if (playerMenuStore.isOpen) playerMenuStore.close()
		else playerMenuStore.open()
	},
})
