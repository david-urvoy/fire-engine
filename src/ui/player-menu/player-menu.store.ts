import { proxy } from 'valtio'

import { pointer } from '../../camera/lock/pointer-lock.store'

export type PlayerMenuTab = 'inventory' | 'quests'

export const playerMenuStore = proxy({
	isOpen: false,
	tab: 'inventory' as PlayerMenuTab,
	open() {
		playerMenuStore.isOpen = true
		pointer.unlock()
	},
	close() {
		if (!playerMenuStore.isOpen) return

		playerMenuStore.isOpen = false
		pointer.lock()
	},
	selectTab(tab: PlayerMenuTab) {
		playerMenuStore.tab = tab
	},
	toggle() {
		if (playerMenuStore.isOpen) playerMenuStore.close()
		else playerMenuStore.open()
	},
})
