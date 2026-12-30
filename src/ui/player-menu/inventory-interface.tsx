import clsx from 'clsx'
import { useState } from 'react'

import { Items, type ItemRecord } from '../../game'
import { CornerBrackets, PanelLabel } from '../terminal-frame'

const SLOTS_PER_ROW = 5
const MIN_SLOTS = SLOTS_PER_ROW * 4

const storedAtFormat = new Intl.DateTimeFormat(undefined, {
	dateStyle: 'short',
	timeStyle: 'short',
})

export function InventoryInterface() {
	const items = Items.useAll()
	const [selectedId, select] = useState<string>()

	if (!items) return null

	const selected = items.find((item) => item.id === selectedId) ?? items[0]
	const slotCount = Math.max(MIN_SLOTS, Math.ceil(items.length / SLOTS_PER_ROW) * SLOTS_PER_ROW)

	return (
		<div className="flex h-full min-h-0 gap-6">
			<div className="flex min-h-0 flex-1 flex-col gap-4">
				<PanelLabel count={items.length}>Cargo hold</PanelLabel>
				<ul className="grid min-h-0 grid-cols-5 content-start gap-2 overflow-y-auto pr-1">
					{items.map((item) => (
						<InventorySlot
							key={item.id}
							item={item}
							isSelected={item.id === selected?.id}
							onSelect={() => select(item.id)}
						/>
					))}
					{Array.from({ length: slotCount - items.length }, (_, index) => (
						<li
							key={index}
							className="aspect-square border border-dashed border-cyan-400/10 bg-slate-950/40"
						/>
					))}
				</ul>
			</div>
			<ItemDetails item={selected} />
		</div>
	)
}

function InventorySlot({
	item,
	isSelected,
	onSelect,
}: {
	item: ItemRecord
	isSelected: boolean
	onSelect: () => void
}) {
	return (
		<li className="aspect-square">
			<button
				type="button"
				title={item.name}
				onClick={onSelect}
				className={clsx(
					'group relative flex size-full flex-col items-center justify-center gap-1 border p-2 transition-all duration-200',
					isSelected
						? 'border-cyan-300/80 bg-cyan-400/15 shadow-[0_0_16px_rgba(34,211,238,0.35),inset_0_0_12px_rgba(34,211,238,0.2)]'
						: 'border-cyan-400/25 bg-slate-900/80 hover:border-cyan-300/60 hover:bg-cyan-400/5',
				)}
			>
				{isSelected && <CornerBrackets className="border-cyan-200" />}
				<ItemImage item={item} className="min-h-0 w-3/4 flex-1" />
				<span
					className={clsx(
						'w-full truncate text-center text-[10px] tracking-wider uppercase',
						isSelected ? 'text-cyan-100' : 'text-cyan-400/80 group-hover:text-cyan-200',
					)}
				>
					{item.name}
				</span>
			</button>
		</li>
	)
}

function ItemDetails({ item }: { item?: ItemRecord }) {
	return (
		<aside className="flex w-64 shrink-0 flex-col gap-4 border-l border-cyan-400/20 pl-6">
			<PanelLabel>Analysis</PanelLabel>
			{item ? (
				<ItemDetailsContent key={item.id} item={item} />
			) : (
				<p className="text-[10px] tracking-[0.3em] text-cyan-500/50 uppercase">
					Hold empty. Nothing to scan.
				</p>
			)}
		</aside>
	)
}

function ItemDetailsContent({ item }: { item: ItemRecord }) {
	const drop = Items.useDelete(item.id)

	return (
		<>
			<div className="relative flex aspect-square items-center justify-center border border-cyan-400/30 bg-[radial-gradient(circle,rgba(34,211,238,0.18),transparent_70%)]">
				<CornerBrackets />
				<ItemImage item={item} className="size-2/3" />
			</div>
			<dl className="flex flex-col gap-3">
				<ItemField label="Designation" value={item.name} />
				<ItemField label="Reference" value={item.id} />
				{item.collectedAt !== undefined && (
					<ItemField label="Stored" value={storedAtFormat.format(item.collectedAt)} />
				)}
			</dl>
			<button
				type="button"
				onClick={drop}
				className="mt-auto border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs tracking-[0.3em] text-rose-200 uppercase transition-all hover:border-rose-400 hover:bg-rose-500/20 hover:shadow-[0_0_16px_rgba(244,63,94,0.35)]"
			>
				Drop
			</button>
		</>
	)
}

function ItemField({ label, value }: { label: string; value: string }) {
	return (
		<div className="flex flex-col gap-0.5">
			<dt className="text-[10px] tracking-[0.3em] text-cyan-500/60 uppercase">{label}</dt>
			<dd className="truncate text-sm text-cyan-100">{value}</dd>
		</div>
	)
}

function ItemImage({ item, className }: { item: ItemRecord; className?: string }) {
	if (!item.image)
		return (
			<span
				className={clsx(
					'flex items-center justify-center text-2xl text-cyan-300/70 uppercase',
					className,
				)}
			>
				{item.name.charAt(0)}
			</span>
		)

	return (
		<img
			src={item.image}
			alt={item.name}
			draggable={false}
			className={clsx('object-contain drop-shadow-[0_0_6px_rgba(34,211,238,0.35)]', className)}
		/>
	)
}
