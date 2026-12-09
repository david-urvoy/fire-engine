import { useEffect, useRef, type PropsWithChildren } from 'react'
import { Mesh, type Group } from 'three'

import { useEntity } from '../../game/entity/entity.context'
import { useGame } from '../../game/game.context'
import { game } from '../../game/game.store'
import type { GroupProps } from '../../lib'
import { LAYERS } from '../../lib/enums/layers'

export interface VisualProps extends GroupProps {
	interactable?: boolean
	/** Max distance between the controlled character and the clicked point. Defaults to `INTERACTION_MAX_DISTANCE`. */
	interactionDistance?: number
}

export function Visual({
	interactable = false,
	interactionDistance,
	children,
	onClick,
	...props
}: PropsWithChildren<VisualProps>) {
	const { entityManager } = useGame()
	const { id } = useEntity()
	const group = useRef<Group>(null)

	useEffect(() => {
		group.current?.traverse((child) => {
			child.userData.entityId = id
		})
	}, [id])

	return (
		<group
			ref={group}
			{...props}
			onClick={(e) => {
				if (
					interactable &&
					!entityManager.get(game.controlledCharacter)?.isInRange(e.point, interactionDistance)
				)
					return

				onClick?.(e)
				e.stopPropagation()
			}}
			onUpdate={(mesh) => {
				mesh.traverse((child) => {
					child.userData.entityId = id
					if (interactable && child instanceof Mesh) {
						child.layers.enable(LAYERS.INTERACTABLE)
					}
				})
			}}
		>
			{children}
		</group>
	)
}
