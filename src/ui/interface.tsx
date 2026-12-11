import clsx from 'clsx'
import { type PropsWithChildren } from 'react'
import { useSnapshot } from 'valtio'

import { game } from '../game/game.store'
import { DialogueBox } from './dialogue/dialogue-box'
import { CameraTypeIcon } from './hud/camera-type-icon'
import { Reticle } from './hud/reticle'
import { InfoPanel } from './info-panel/info-panel'
import { MiniGameHost } from './mini-game/mini-game-host'
import { PauseMenu } from './pause-menu/pause-menu'

export function Interface({ children }: PropsWithChildren) {
	const {
		narrative: { showCanvas },
		camera,
	} = useSnapshot(game)
	return (
		<div
			id="interface"
			className="pointer-events-none fixed top-0 left-0 z-50 h-full w-full"
			hidden={!showCanvas}
		>
			<span id="camera-position" className="absolute w-full text-center text-white">
				{`[ ${camera.position.x.toFixed(2)}, ${camera.position.y.toFixed(2)}, ${camera.position.z.toFixed(2)} ]`}
			</span>
			<PauseMenu />
			<MiniGameHost />
			<InfoPanel />
			<Reticle />
			<InteractableLabel />
			<HidingHint />
			<DialogueBox />
			<DebugUI />
			<CameraTypeIcon />
			{children}
		</div>
	)
}

function DebugUI() {
	const { debug } = useSnapshot(game)

	if (Object.entries(debug).length === 0) return null

	return (
		<div className="absolute bottom-0 whitespace-pre-wrap text-amber-300 text-shadow-[-2px_-2px_0_black,2px_-2px_0_black,-2px_2px_0_black,2px_2px_0_black]">
			{debug.enabled && JSON.stringify(debug.value, null, 2)}
		</div>
	)
}

function HidingHint() {
	const { spot } = useSnapshot(game.hiding)

	return (
		<div
			className={clsx(
				'absolute select-none',
				'bottom-24 left-1/2 -translate-x-1/2',
				'rounded-lg bg-black/40 px-6 py-2 text-center',
				'font-bebas text-3xl text-white backdrop-blur-sm transition-opacity duration-200',
				spot ? 'opacity-100' : 'opacity-0',
			)}
		>
			E — Leave
		</div>
	)
}

function InteractableLabel() {
	const { active } = useSnapshot(game.interactable)

	return (
		<div
			className={clsx(
				'pointer-events-auto absolute select-none',
				'bottom-24 left-1/2 -translate-x-1/2',
				'rounded-lg px-6 py-2 text-center',
				'font-bebas text-3xl text-white backdrop-blur-sm transition-opacity duration-200',
				active ? 'bg-black/40 opacity-100' : 'opacity-0',
			)}
		>
			{active}
		</div>
	)
}
