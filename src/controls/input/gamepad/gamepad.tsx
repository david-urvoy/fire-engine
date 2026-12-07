import { useSnapshot } from 'valtio'

import { ActionPad } from './action-pad'
import { gamepad } from './gamepad.store'
import { Joystick } from './joystick'

export function Gamepad() {
	return (
		<div
			className="virtual-joystick pointer-events-none absolute bottom-1/4 z-50 flex w-full touch-none flex-row justify-between px-[10%]"
			onClick={(e) => e.stopPropagation()}
			onKeyDown={() => {}}
		>
			<Joystick />
			<ActionPad />
		</div>
	)
}

export function useJoystick() {
	return useSnapshot(gamepad).direction
}

export function useActionPad() {}
