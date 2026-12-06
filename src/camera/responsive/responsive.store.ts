import { proxy } from 'valtio'

export const responsiveStore = proxy({
	isMobile: typeof window !== 'undefined' && 'ontouchstart' in window,
	toggle() {
		responsiveStore.isMobile = !responsiveStore.isMobile
	},
})
