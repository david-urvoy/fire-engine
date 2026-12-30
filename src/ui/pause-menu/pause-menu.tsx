import clsx from 'clsx'
import type { ComponentProps } from 'react'
import { useSnapshot } from 'valtio'

import { game } from '../../game'

export function PauseMenu() {
	const { isActive: isPaused } = useSnapshot(game.interface.pauseMenu)

	return (
		<div
			className={clsx(
				'fixed inset-0 z-100 flex flex-col justify-center px-[10vw] text-white select-none',
				'bg-[linear-gradient(to_right,rgb(2_6_23/0.85),transparent_65%),radial-gradient(ellipse_at_center,transparent_50%,rgb(224_242_254/0.4))]',
				'backdrop-brightness-75 backdrop-grayscale',
				'transition-[opacity,visibility]',
				isPaused ? 'duration-700' : 'invisible opacity-0 duration-150',
			)}
		>
			<h2 className="mb-[5vh] text-sm tracking-[0.5em] text-white/50 uppercase">Paused</h2>
			<ul className="flex flex-col items-start gap-[2vh]">
				<li>
					<MenuButton label="Resume" onClick={game.resume} />
				</li>
				<li>
					<MenuButton label="Save" />
				</li>
				<li>
					<MenuButton label="Load" />
				</li>
				<li>
					<MenuButton label="Settings" />
				</li>
				<li className="mt-[4vh]">
					<MenuButton label="Quit" />
				</li>
			</ul>
		</div>
	)
}

function MenuButton({ label, ...props }: ComponentProps<'button'> & { label: string }) {
	return (
		<button
			id={label.toLowerCase()}
			type="button"
			className={clsx(
				'pointer-events-auto text-[min(2.25rem,8vh)] leading-tight font-extralight tracking-widest text-white/70',
				'transition-all duration-500 outline-none',
				'cursor-pointer hover:tracking-[0.2em] hover:text-white focus-visible:tracking-[0.2em] focus-visible:text-white',
			)}
			{...props}
		>
			{label}
		</button>
	)
}
