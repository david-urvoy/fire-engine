import { useThree } from '@react-three/fiber'
import clsx from 'clsx'
import { useEffect, useRef } from 'react'
import { useSnapshot } from 'valtio'

import { dialogueStore, game, useGame } from '../../game'
import type { DialogueOptionColor } from '../../game/conversation/dsl/dialogue-definition.type'
import { CornerBrackets, Scanlines } from '../terminal-frame'

const OPTION_STYLES = {
	cyan: {
		button: clsx(
			'border-cyan-400/30 from-cyan-500/20 to-cyan-500/5 text-cyan-100',
			'hover:border-cyan-300/80 hover:bg-cyan-950/90',
			'hover:shadow-[0_0_16px_rgba(34,211,238,0.35),inset_0_0_12px_rgba(34,211,238,0.2)]',
			'before:bg-cyan-500 hover:before:bg-cyan-300 hover:before:shadow-[0_0_8px_rgba(103,232,249,0.9)]',
		),
		corners: 'border-cyan-300',
	},
	pink: {
		button: clsx(
			'border-pink-400/30 from-pink-500/20 to-pink-500/5 text-pink-100',
			'hover:border-pink-300/80 hover:bg-pink-950/90',
			'hover:shadow-[0_0_16px_rgba(244,114,182,0.35),inset_0_0_12px_rgba(244,114,182,0.2)]',
			'before:bg-pink-500 hover:before:bg-pink-300 hover:before:shadow-[0_0_8px_rgba(249,168,212,0.9)]',
		),
		corners: 'border-pink-300',
	},
	green: {
		button: clsx(
			'border-green-400/30 from-green-500/20 to-green-500/5 text-green-100',
			'hover:border-green-300/80 hover:bg-green-950/90',
			'hover:shadow-[0_0_16px_rgba(74,222,128,0.35),inset_0_0_12px_rgba(74,222,128,0.2)]',
			'before:bg-green-500 hover:before:bg-green-300 hover:before:shadow-[0_0_8px_rgba(134,239,172,0.9)]',
		),
		corners: 'border-green-300',
	},
} as const satisfies Record<DialogueOptionColor, Record<string, string>>

const DEFAULT_OPTION_COLOR = 'cyan' satisfies DialogueOptionColor

const OPTION_RANKS = { green: 0, pink: 1, cyan: 2 } as const satisfies Record<
	DialogueOptionColor,
	number
>

function optionRank({ color = DEFAULT_OPTION_COLOR }: { color?: DialogueOptionColor }) {
	return OPTION_RANKS[color]
}

export function DialogueBox() {
	const { entityManager } = useGame()
	const { active: dialogue } = useSnapshot(dialogueStore)

	if (!dialogue?.line) return null

	const { text, speakerId } = dialogue.line
	const options = dialogue.locked
		? dialogue.choice?.options.toSorted((a, b) => optionRank(a) - optionRank(b))
		: undefined

	return (
		<div
			id="dialogue-box"
			className="absolute bottom-14 left-1/2 w-2xl max-w-full -translate-x-1/2 cursor-default select-none"
		>
			<div className="border-l-2 border-amber-300 bg-linear-to-r from-zinc-950/85 via-zinc-950/70 via-70% to-transparent pt-3 pr-12 pb-4 pl-5">
				<p className="text-sm font-semibold text-amber-300">
					{entityManager.get(speakerId)?.name ?? speakerId}
				</p>
				<p
					key={text}
					className="mt-1 text-xl leading-normal text-white transition-opacity duration-300 starting:opacity-0"
				>
					{text}
				</p>
			</div>
			{!!options?.length && (
				<ul className="pointer-events-auto mt-3 flex flex-col gap-1.5 pl-10">
					{options.map((option) => (
						<li key={option.label}>
							<OptionButton
								label={option.label}
								color={option.color}
								onChoose={() => dialogueStore.active?.choose(option)}
							/>
						</li>
					))}
				</ul>
			)}
		</div>
	)
}

interface OptionButtonProps {
	label: string
	color?: DialogueOptionColor
	onChoose: () => void
}

function OptionButton({ label, color = DEFAULT_OPTION_COLOR, onChoose }: OptionButtonProps) {
	const style = OPTION_STYLES[color]

	return (
		<button
			type="button"
			onMouseUp={onChoose}
			className={clsx(
				'group relative w-full border bg-[#071116]/85 bg-linear-to-r px-5 py-2.5',
				'text-left font-mono text-sm transition-all duration-200 hover:text-white',
				'before:absolute before:top-1/2 before:-left-5 before:size-2 before:-translate-y-1/2 before:rounded-full',
				'before:transition-all before:duration-200',
				style.button,
			)}
		>
			<Scanlines />
			<CornerBrackets
				className={clsx(
					'size-2 opacity-0 transition-opacity duration-200 group-hover:opacity-100',
					style.corners,
				)}
			/>
			{label}
		</button>
	)
}

export function DialogueEventBlocker() {
	const { events } = useThree()
	const previousModeRef = useRef<boolean | null>(null)
	const { isPaused } = useSnapshot(game)
	const { active: activeDialogue } = useSnapshot(dialogueStore)

	useEffect(() => {
		const syncEvents = () => {
			const isDialogueMode = !isPaused && !!activeDialogue?.locked
			events.enabled = !isDialogueMode

			if (previousModeRef.current !== null && previousModeRef.current !== isDialogueMode) {
				if (isDialogueMode) game.pointer.unlock()
				else game.pointer.lock()
			}

			previousModeRef.current = isDialogueMode
		}

		syncEvents()
	}, [events, isPaused, activeDialogue])

	return null
}
