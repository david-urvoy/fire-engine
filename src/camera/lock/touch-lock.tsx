import { useEffect, useMemo, useRef } from 'react'

import type { PlayerView } from '../view/player-view.model'

export function TouchControls({ view }: { view: PlayerView }) {
	const sensitivity = 0.02

	const touch = useRef({ x: 0, y: 0 })
	const activeTouchId = useRef<number | null>(null)

	const isTouchOnJoystick = useMemo(
		() =>
			(target: EventTarget | null): boolean => {
				if (!(target instanceof HTMLElement)) return false
				return !!target.closest('.virtual-joystick')
			},
		[],
	)

	useEffect(() => {
		const onTouchStart = (e: TouchEvent) => {
			if (activeTouchId.current !== null) return

			const t = e.changedTouches[0]
			if (!t || isTouchOnJoystick(e.target)) return

			activeTouchId.current = t.identifier
			touch.current.x = t.clientX
			touch.current.y = t.clientY
		}

		const onTouchMove = (e: TouchEvent) => {
			if (activeTouchId.current === null) return

			const t = Array.from(e.changedTouches).find((t) => t.identifier === activeTouchId.current)
			if (!t) return

			const dx = t.clientX - touch.current.x
			const dy = t.clientY - touch.current.y

			view.look(-dx * sensitivity, -dy * sensitivity)

			touch.current.x = t.clientX
			touch.current.y = t.clientY
		}

		const onTouchEnd = (e: TouchEvent) => {
			const ended = Array.from(e.changedTouches).some((t) => t.identifier === activeTouchId.current)
			if (ended) activeTouchId.current = null
		}

		window.addEventListener('touchstart', onTouchStart)
		window.addEventListener('touchmove', onTouchMove)
		window.addEventListener('touchend', onTouchEnd)
		window.addEventListener('touchcancel', onTouchEnd)

		return () => {
			window.removeEventListener('touchstart', onTouchStart)
			window.removeEventListener('touchmove', onTouchMove)
			window.removeEventListener('touchend', onTouchEnd)
			window.removeEventListener('touchcancel', onTouchEnd)
		}
	}, [view, isTouchOnJoystick])

	return null
}
