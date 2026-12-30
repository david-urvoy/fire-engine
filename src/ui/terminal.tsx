import type { PropsWithChildren } from 'react'

import { cn } from '../lib/design-system/lib/utils'
import { CornerBrackets, Scanlines } from './terminal-frame'

export function Terminal({
	title,
	status,
	closeKey,
	onClose,
	className,
	children,
}: PropsWithChildren<{
	title?: string
	status?: string
	closeKey: string
	onClose?: () => void
	className?: string
}>) {
	return (
		<section
			className={cn(
				'relative flex flex-col border border-cyan-400/30 bg-linear-to-br from-slate-900/95 via-slate-950/95 to-slate-900/95 font-mono text-cyan-100 shadow-[0_0_60px_rgba(34,211,238,0.12),inset_0_0_80px_rgba(34,211,238,0.05)] select-none',
				className,
			)}
		>
			<Scanlines />
			<CornerBrackets />

			{(title || onClose) && (
				<header className="relative flex items-center justify-between gap-8 border-b border-cyan-400/20 bg-cyan-400/5 px-6 py-3">
					<div className="flex items-center gap-3">
						<span className="size-2 animate-pulse rounded-full bg-cyan-300 shadow-[0_0_8px_rgba(103,232,249,0.9)]" />
						<h2 className="text-sm tracking-[0.4em] text-cyan-100 uppercase">{title}</h2>
						{status && (
							<span className="text-[10px] tracking-[0.3em] text-cyan-500/60 uppercase">
								// {status}
							</span>
						)}
					</div>
					{onClose && (
						<button
							type="button"
							onClick={onClose}
							className="flex items-center gap-2 border border-cyan-400/30 px-3 py-1 text-[10px] tracking-[0.3em] text-cyan-300/80 uppercase transition-colors hover:border-cyan-300 hover:bg-cyan-400/10 hover:text-cyan-100"
						>
							<kbd className="text-cyan-100">[{closeKey}]</kbd> Close
						</button>
					)}
				</header>
			)}

			{children}
		</section>
	)
}
