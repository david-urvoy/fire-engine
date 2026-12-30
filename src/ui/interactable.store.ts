import { proxy } from 'valtio'

export const interactable = proxy({
	active: '',
	set(name: string) {
		interactable.active = name
	},
	clear() {
		interactable.active = ''
	},
})
