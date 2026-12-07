import { useEffect } from 'react'
import { useSnapshot } from 'valtio'

import { game } from '../../game/game.store'
import { useWindowFocus } from '../../lib/hooks/window-focus.hook'
import { isDev } from '../../settings'

export function WindowVisibility() {
	const isFocused = useWindowFocus()
	const { keepOpen } = useSnapshot(game.tweaks)

	useEffect(() => {
		if (isDev || keepOpen) return
		if (!isFocused) game.pause()
	}, [isFocused, keepOpen])

	return null
}
