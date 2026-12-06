import { proxy } from 'valtio'

export const pauseMenuStore = proxy({
	isActive: false,
	pause() {
		pauseMenuStore.isActive = true
	},
	resume() {
		pauseMenuStore.isActive = false
	},
})
