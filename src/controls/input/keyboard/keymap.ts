export const Keymap = {
	movement: {
		up: ['ArrowUp', 'KeyW'],
		down: ['ArrowDown', 'KeyS'],
		left: ['ArrowLeft', 'KeyA'],
		right: ['ArrowRight', 'KeyD'],
		sprint: ['ShiftLeft'],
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
		mobile: ['KeyM'],
		toggleDebug: ['KeyK'],
		switchCameraType: ['KeyL'],
		fullscreen: ['KeyO'],
	},
	misc: {
		meta: ['MetaLeft'],
		alt: ['AltLeft'],
		gameMenu: ['KeyH'],
		snap: ['KeyN'],
	},
} as const

export type Category = keyof typeof Keymap
export type Action = { [C in Category]: keyof (typeof Keymap)[C] }[Category]

export type KeymapDefinition = {
	readonly [C in Category]: { readonly [A in keyof (typeof Keymap)[C]]: readonly string[] }
}

export type KeyBinding = { action: Action; category: Category }

export function mapCodesToActions(keymap: KeymapDefinition) {
	return Object.fromEntries(
		Object.entries(keymap).flatMap(([category, actions]) =>
			Object.entries(actions).flatMap(([action, codes]) =>
				codes.map((code) => [code, { action, category }]),
			),
		),
	) as Record<string, KeyBinding>
}

export const KEYBOARD_CODE_TO_ACTION = mapCodesToActions(Keymap)
