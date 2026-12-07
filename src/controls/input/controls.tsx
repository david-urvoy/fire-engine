import { useSnapshot } from 'valtio'

import { game } from '../../game'
import { Gamepad } from './gamepad/gamepad'
import { KeyboardControls } from './keyboard/keyboard-controls'
import type { KeymapDefinition } from './keyboard/keymap'

export function Controls({ keymap }: { keymap?: KeymapDefinition }) {
	const {
		responsive: { isMobile },
	} = useSnapshot(game)

	return isMobile ? <Gamepad /> : <KeyboardControls map={keymap} />
}
