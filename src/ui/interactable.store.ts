import { proxy } from 'valtio'

export const interactable = proxy({
	active: '',
	set(entityId: string) {
		interactable.active = entityId
	},
	clear() {
		interactable.active = ''
	},
})
