import type { PropsWithChildren } from 'react'

import { cn } from '../lib/design-system/lib/utils'

const CORNERS = [
	'top-0 left-0 border-t-2 border-l-2',
	'top-0 right-0 border-t-2 border-r-2',
	'bottom-0 left-0 border-b-2 border-l-2',
	'right-0 bottom-0 border-r-2 border-b-2',
] as const

export function CornerBrackets({ className }: { className?: string }) {
	return CORNERS.map((corner) => (
		<span
			key={corner}
			className={cn('pointer-events-none absolute size-3 border-cyan-300', corner, className)}
		/>
	))
}

export function Scanlines() {
	return (
		<div className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(to_bottom,rgba(34,211,238,0.035)_0px,rgba(34,211,238,0.035)_1px,transparent_1px,transparent_4px)]" />
	)
}

export function PanelLabel({
	count,
	className,
	children,
}: PropsWithChildren<{ count?: number; className?: string }>) {
	return (
		<h3
			className={cn(
				'flex items-center gap-3 text-[10px] tracking-[0.35em] text-cyan-400/70 uppercase',
				className,
			)}
		>
			<span className="h-px w-4 bg-cyan-400/60" />
			{children}
			{count !== undefined && <span className="text-cyan-200 tabular-nums">{padCount(count)}</span>}
			<span className="h-px flex-1 bg-linear-to-r from-cyan-400/30 to-transparent" />
		</h3>
	)
}

export function padCount(count: number) {
	return count.toString().padStart(2, '0')
}
