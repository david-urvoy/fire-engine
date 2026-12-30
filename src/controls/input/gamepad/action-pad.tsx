import { game } from '../../../game/game.store'

export function ActionPad() {
	return (
		<div
			className="pointer-events-auto z-50 h-20 w-20 rounded-full border-2 border-cyan-500/70 bg-[#071116]/70 shadow-[0_0_24px_rgba(34,211,238,0.2)] active:border-cyan-300"
			onClick={(e) => {
				game.toggleFullscreen()
				e.stopPropagation()
			}}
			onKeyUp={() => {}}
		/>
	)
}
