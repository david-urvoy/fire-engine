import { Vector2 } from 'three'
import { proxy } from 'valtio'

export const gamepad = proxy({
	direction: new Vector2(),
})
