import { proxy } from 'valtio'

import { pointer } from '../../camera/lock/pointer-lock.store'

export const playerMenuStore = proxy({
	isOpen: false,
	open() {
		playerMenuStore.isOpen = true
		pointer.unlock()
	},
	close() {
		if (!playerMenuStore.isOpen) return

		playerMenuStore.isOpen = false
		pointer.lock()
	},
	toggle() {
		if (playerMenuStore.isOpen) playerMenuStore.close()
		else playerMenuStore.open()
	},
})
