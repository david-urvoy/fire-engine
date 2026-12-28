import { Tabs } from '@base-ui/react/tabs'
import type { MouseEvent } from 'react'
import { useSnapshot } from 'valtio'

import { Keymap } from '../../controls/input/keyboard/keymap'
import { useKeyLabel } from '../../controls/input/keyboard/use-key-label'
import { game, Items } from '../../game'
import { useOnGoingQuests } from '../../game/quest/quest-store'
import { InventoryInterface } from './inventory-interface'
import { playerMenuStore, type PlayerMenuTab } from './player-menu.store'
import { QuestsInterface } from './quests-interface'
import { CornerBrackets, padCount, Scanlines } from './terminal-frame'

export function PlayerMenu() {
	const { isOpen } = useSnapshot(game.interface.playerMenu)

	if (!isOpen) return null

	return <PlayerMenuPanel />
}

function PlayerMenuPanel() {
	const { tab } = useSnapshot(playerMenuStore)
	const items = Items.useAll()
	const ongoingQuests = useOnGoingQuests()
	const keyLabel = useKeyLabel()
	const close = () => game.interface.playerMenu.close()

	const closeOnBackdrop = (event: MouseEvent) => {
		if (event.target === event.currentTarget) close()
	}

	return (
		<div
			className="pointer-events-auto absolute inset-0 z-10 flex items-center justify-center bg-slate-950/50 p-8 pt-28 backdrop-blur-[2px]"
			onClick={closeOnBackdrop}
		>
			<section className="relative flex h-full max-h-176 w-full max-w-5xl flex-col border border-cyan-400/30 bg-linear-to-br from-slate-900/95 via-slate-950/95 to-slate-900/95 font-mono text-cyan-100 shadow-[0_0_60px_rgba(34,211,238,0.12),inset_0_0_80px_rgba(34,211,238,0.05)] select-none">
				<Scanlines />
				<CornerBrackets />

				<header className="relative flex items-center justify-between border-b border-cyan-400/20 bg-cyan-400/5 px-6 py-3">
					<div className="flex items-center gap-3">
						<span className="size-2 animate-pulse rounded-full bg-cyan-300 shadow-[0_0_8px_rgba(103,232,249,0.9)]" />
						<h2 className="text-sm tracking-[0.4em] text-cyan-100 uppercase">Personal terminal</h2>
						<span className="text-[10px] tracking-[0.3em] text-cyan-500/60 uppercase">
							// link stable
						</span>
					</div>
					<button
						type="button"
						onClick={close}
						className="flex items-center gap-2 border border-cyan-400/30 px-3 py-1 text-[10px] tracking-[0.3em] text-cyan-300/80 uppercase transition-colors hover:border-cyan-300 hover:bg-cyan-400/10 hover:text-cyan-100"
					>
						<kbd className="text-cyan-100">[{keyLabel(Keymap.uiCommand.gameMenu[0])}]</kbd> Close
					</button>
				</header>

				<Tabs.Root
					value={tab}
					onValueChange={playerMenuStore.selectTab}
					className="relative flex min-h-0 flex-1 flex-col"
				>
					<Tabs.List className="flex border-b border-cyan-400/20 px-6">
						<MenuTab value="inventory" label="Inventory" count={items?.length} />
						<MenuTab value="quests" label="Quests" count={ongoingQuests?.length} />
					</Tabs.List>
					<Tabs.Panel value="inventory" className="min-h-0 flex-1 p-6 outline-none">
						<InventoryInterface />
					</Tabs.Panel>
					<Tabs.Panel value="quests" className="min-h-0 flex-1 p-6 outline-none">
						<QuestsInterface />
					</Tabs.Panel>
				</Tabs.Root>
			</section>
		</div>
	)
}

function MenuTab({ value, label, count }: { value: PlayerMenuTab; label: string; count?: number }) {
	return (
		<Tabs.Tab
			value={value}
			className="relative flex items-center gap-3 px-5 py-3 text-xs tracking-[0.3em] text-cyan-500/70 uppercase transition-colors outline-none after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-cyan-300 after:opacity-0 after:shadow-[0_0_8px_rgba(103,232,249,0.9)] after:transition-opacity hover:text-cyan-200 focus-visible:bg-cyan-400/10 data-active:bg-cyan-400/10 data-active:text-cyan-100 data-active:after:opacity-100"
		>
			{label}
			{count !== undefined && (
				<span className="border border-current/40 px-1 text-[10px] tracking-normal tabular-nums">
					{padCount(count)}
				</span>
			)}
		</Tabs.Tab>
	)
}
