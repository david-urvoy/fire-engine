import clsx from 'clsx'
import { type PropsWithChildren } from 'react'
import { useSnapshot } from 'valtio'

import { game } from '../game/game.store'
import { DialogueBox } from './dialogue/dialogue-box'
import { CameraTypeIcon } from './hud/camera-type-icon'
import { Reticle } from './hud/reticle'
import { InfoPanel } from './info-panel/info-panel'
import { MiniGameHost } from './mini-game/mini-game-host'
import { Panel } from './panel'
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
	const { active: dialogue } = useSnapshot(game.dialogue)

	return (
		<Panel
			className={clsx(
				'absolute bottom-24 left-1/2 flex -translate-x-1/2 gap-4 px-6 py-2 text-base',
				'transition-opacity duration-200',
				(!spot || dialogue) && 'opacity-0',
			)}
		>
			<span className="font-semibold">E</span>
			<span className="text-cyan-500/70">Leave</span>
		</Panel>
	)
}

function InteractableLabel() {
	const { active } = useSnapshot(game.interactable)
	const { active: dialogue } = useSnapshot(game.dialogue)

	if (!active || dialogue) return null

	return (
		<div
			className={clsx(
				'absolute bottom-24 left-1/2 -translate-x-1/2 px-20 py-2 whitespace-nowrap select-none',
				'border-y [border-image:linear-gradient(to_right,transparent,var(--color-cyan-300),transparent)_1]',
				'bg-[linear-gradient(to_right,transparent,rgb(7_17_22/0.85)_30%,rgb(7_17_22/0.85)_70%,transparent)]',
				'indent-[0.2em] font-mono text-lg font-semibold tracking-[0.2em] text-cyan-200 uppercase text-shadow-[0_0_12px_rgba(103,232,249,0.6)]',
				'transition-opacity duration-200 starting:opacity-0',
			)}
		>
			{active}
		</div>
	)
}
