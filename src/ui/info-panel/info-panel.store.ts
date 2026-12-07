import { proxy } from 'valtio'

import { pointer } from '../../camera/lock/pointer-lock.store'

export const infoPanelStore = proxy({
	content: null as string | null,
	set(content: string) {
		infoPanelStore.content = content
		pointer.unlock()
	},
	clear() {
		infoPanelStore.content = null
		pointer.lock()
	},
})
