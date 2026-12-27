export const Keymap = {
	movement: {
		up: ['ArrowUp', 'KeyW'],
		down: ['ArrowDown', 'KeyS'],
		left: ['ArrowLeft', 'KeyA'],
		right: ['ArrowRight', 'KeyD'],
		sprint: ['ShiftLeft'],
	},
	flight: {
		thrustUp: ['Space'],
		thrustDown: ['ShiftLeft'],
		rollLeft: ['KeyQ'],
		rollRight: ['KeyE'],
		brake: ['KeyF'],
	},
	action: {
		clearInventory: ['KeyX'],
		interact: ['KeyE'],
	},
	dialogue: {
		nextDialogue: ['Space'],
	},
	uiCommand: {
		pause: ['KeyP'],
		gameMenu: ['KeyI'],
		mobile: ['KeyM'],
		toggleDebug: ['KeyK'],
		switchCameraType: ['KeyL'],
		fullscreen: ['KeyO'],
	},
	misc: {
		meta: ['MetaLeft'],
		alt: ['AltLeft'],
		snap: ['KeyN'],
	},
} as const

export type Category = keyof typeof Keymap
export type Action = { [C in Category]: keyof (typeof Keymap)[C] }[Category]

export type KeymapDefinition = {
	readonly [C in Category]: { readonly [A in keyof (typeof Keymap)[C]]: readonly string[] }
}

export type KeyBinding = { code: string; action: Action; category: Category }

export function mapCodesToActions(keymap: KeymapDefinition) {
	const bindings = Object.entries(keymap).flatMap(([category, actions]) =>
		Object.entries(actions).flatMap(([action, codes]) =>
			codes.map((code) => ({ code, action, category })),
		),
	) as KeyBinding[]

	return Object.groupBy(bindings, ({ code }) => code)
}
