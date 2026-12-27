import { useEffect } from 'react'

import { game, POINTER_SPEED } from '../../game'
import type { PlayerView } from '../view/player-view.model'

const RADIANS_PER_PIXEL = 0.002 * POINTER_SPEED

export function MouseControls({ view }: { view: PlayerView }) {
	useEffect(() => {
		const look = ({ movementX, movementY }: MouseEvent) => {
			if (!game.pointer.isLocked) return
			view.look(-movementX * RADIANS_PER_PIXEL, -movementY * RADIANS_PER_PIXEL)
		}

		document.addEventListener('mousemove', look)
		return () => document.removeEventListener('mousemove', look)
	}, [view])

	return null
}
