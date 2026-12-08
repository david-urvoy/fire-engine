import clsx from 'clsx'
import { Suspense, useEffect } from 'react'
import { ErrorBoundary } from 'react-error-boundary'
import { useSnapshot } from 'valtio'

import { game } from '../../game/game.store'
import { getMiniGameElement, miniGameStore } from './mini-game.store'

/** True while the pause menu is shown above the mini-game: timers should stop. */
export function useMiniGamePaused(): boolean {
	return useSnapshot(game.interface.pauseMenu).isActive
}

export function MiniGameHost() {
	const { active } = useSnapshot(miniGameStore)

	useEffect(() => {
		if (!active?.dismissible) return

		const controller = new AbortController()
		window.addEventListener(
			'keydown',
			({ code }) => {
				if (code === 'Escape' && !game.interface.pauseMenu.isActive) miniGameStore.abort()
			},
			{ signal: controller.signal },
		)

		return () => controller.abort()
	}, [active?.dismissible, active?.sessionId])

	if (!active) return null

	return (
		<div
			className={clsx(
				'pointer-events-auto fixed inset-0 z-90',
				'flex items-center justify-center',
				'bg-black/60 backdrop-blur-sm',
			)}
			role="dialog"
			aria-modal="true"
			aria-label={active.title ?? active.id}
		>
			<div
				className={clsx(
					'relative flex max-h-[90vh] max-w-[90vw] flex-col',
					'rounded-2xl border border-cyan-400/30',
					'bg-linear-to-br from-slate-800/95 to-slate-900/95',
					'shadow-[0_0_40px_rgba(56,189,248,0.15)]',
				)}
			>
				{(active.title || active.dismissible) && (
					<header className="flex items-center justify-between gap-8 border-b border-cyan-400/20 px-6 py-3">
						<span className="font-bebas text-2xl tracking-[0.2em] text-cyan-300 uppercase">
							{active.title}
						</span>
						{active.dismissible && (
							<button
								type="button"
								aria-label="Close"
								onClick={miniGameStore.abort}
								className="font-bebas text-xl text-cyan-300/70 transition-colors hover:text-cyan-100"
							>
								✕
							</button>
						)}
					</header>
				)}
				<div className="overflow-auto p-6">
					<ErrorBoundary
						key={active.sessionId}
						fallbackRender={() => null}
						onError={(error) => {
							console.error(`Mini-game "${active.id}" crashed`, error)
							miniGameStore.abort()
						}}
					>
						<Suspense fallback={<span className="text-cyan-300/70">Loading…</span>}>
							<MiniGameSlot key={active.sessionId} sessionId={active.sessionId} />
						</Suspense>
					</ErrorBoundary>
				</div>
			</div>
		</div>
	)
}

function MiniGameSlot({ sessionId }: { sessionId: number }) {
	return getMiniGameElement(sessionId)
}
