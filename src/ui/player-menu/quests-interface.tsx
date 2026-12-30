import clsx from 'clsx'

import { useQuests, type QuestRecord } from '../../game/quest/quest-store'
import type { QuestStatus } from '../../game/quest/quest.types'
import { PanelLabel } from '../terminal-frame'

const STATUS_STYLES = {
	ongoing: {
		section: 'Active',
		tag: 'In progress',
		entry:
			'border-cyan-400/30 bg-cyan-400/5 before:bg-cyan-300 before:shadow-[0_0_8px_rgba(103,232,249,0.9)]',
		marker: 'animate-pulse bg-cyan-300 shadow-[0_0_8px_rgba(103,232,249,0.9)]',
		name: 'text-cyan-50',
		tagColor: 'text-cyan-300',
	},
	completed: {
		section: 'Completed',
		tag: 'Done',
		entry: 'border-emerald-400/20 bg-emerald-400/5 before:bg-emerald-400/60',
		marker: 'bg-emerald-400',
		name: 'text-emerald-100/70',
		tagColor: 'text-emerald-400/80',
	},
	failed: {
		section: 'Failed',
		tag: 'Failed',
		entry: 'border-rose-500/20 bg-rose-500/5 before:bg-rose-500/60',
		marker: 'bg-rose-500',
		name: 'text-rose-200/50 line-through',
		tagColor: 'text-rose-400/80',
	},
} as const satisfies Record<QuestStatus, Record<string, string>>

export function QuestsInterface() {
	const quests = useQuests()

	if (!quests) return null

	const byStatus = (status: QuestStatus) => quests.filter((quest) => quest.status === status)

	return (
		<div className="grid h-full min-h-0 grid-cols-[3fr_2fr] gap-6">
			<QuestGroup status="ongoing" quests={byStatus('ongoing')} />
			<div className="flex min-h-0 flex-col gap-6 border-l border-cyan-400/20 pl-6">
				<QuestGroup status="completed" quests={byStatus('completed')} />
				<QuestGroup status="failed" quests={byStatus('failed')} />
			</div>
		</div>
	)
}

function QuestGroup({ status, quests }: { status: QuestStatus; quests: QuestRecord[] }) {
	return (
		<section className="flex min-h-0 flex-col gap-3">
			<PanelLabel count={quests.length}>{STATUS_STYLES[status].section}</PanelLabel>
			{quests.length === 0 ? (
				<p className="px-4 py-2 text-[10px] tracking-[0.3em] text-cyan-500/40 uppercase">
					No entry
				</p>
			) : (
				<ul className="flex min-h-0 flex-col gap-2 overflow-y-auto pr-1">
					{quests.map((quest) => (
						<QuestEntry key={quest.id} name={quest.name} status={status} />
					))}
				</ul>
			)}
		</section>
	)
}

function QuestEntry({ name, status }: { name: string; status: QuestStatus }) {
	const style = STATUS_STYLES[status]

	return (
		<li
			className={clsx(
				'relative flex items-center gap-3 border py-3 pr-4 pl-5',
				'before:absolute before:inset-y-0 before:left-0 before:w-0.5',
				style.entry,
			)}
		>
			<span className={clsx('size-1.5 shrink-0 rotate-45', style.marker)} />
			<span className={clsx('flex-1 truncate text-sm tracking-wider', style.name)}>{name}</span>
			<span className={clsx('shrink-0 text-[10px] tracking-[0.3em] uppercase', style.tagColor)}>
				{style.tag}
			</span>
		</li>
	)
}
