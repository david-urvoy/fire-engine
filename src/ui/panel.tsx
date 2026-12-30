import type { ComponentProps } from 'react'

import { cn } from '../lib/design-system/lib/utils'
import { CornerBrackets, Scanlines } from './terminal-frame'

export function Panel({ className, children, ...props }: ComponentProps<'div'>) {
	return (
		<div
			className={cn(
				'relative border border-cyan-400/20 bg-[#071116]/70 p-4 font-mono text-xs text-cyan-100 select-none',
				'shadow-[0_0_24px_rgba(34,211,238,0.12),inset_0_0_24px_rgba(34,211,238,0.06)]',
				className,
			)}
			{...props}
		>
			<Scanlines />
			<CornerBrackets className="size-2 border-cyan-300/70" />
			{children}
		</div>
	)
}
