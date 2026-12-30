import clsx from 'clsx'
import { Suspense, useEffect } from 'react'
import { ErrorBoundary } from 'react-error-boundary'
import { useSnapshot } from 'valtio'

import { game } from '../../game/game.store'
import { Terminal } from '../terminal'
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
			<Terminal
				title={active.title}
				closeKey="Esc"
				onClose={active.dismissible ? miniGameStore.abort : undefined}
				className="max-h-[90vh] max-w-[90vw]"
			>
				<div className="relative overflow-auto p-6">
					<ErrorBoundary
						key={active.sessionId}
						fallbackRender={() => null}
						onError={(error) => {
							console.error(`Mini-game "${active.id}" crashed`, error)
							miniGameStore.abort()
						}}
					>
						<Suspense fallback={<span className="text-cyan-500/70">Loading…</span>}>
							<MiniGameSlot key={active.sessionId} sessionId={active.sessionId} />
						</Suspense>
					</ErrorBoundary>
				</div>
			</Terminal>
		</div>
	)
}

function MiniGameSlot({ sessionId }: { sessionId: number }) {
	return getMiniGameElement(sessionId)
}
