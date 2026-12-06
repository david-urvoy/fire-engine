import { createRef } from 'react'
import type { PointerLockControls } from 'three-stdlib'
import { proxy, ref } from 'valtio'

export const pointer = proxy({
	ref: ref(createRef<PointerLockControls | null>()),
	isLocked: false,
	lock() {
		pointer.ref.current?.lock()
	},
	unlock() {
		pointer.ref.current?.unlock()
	},
})
