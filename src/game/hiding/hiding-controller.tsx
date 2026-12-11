import { useEffect } from 'react'
import { Vector3 } from 'three'
import { useSnapshot } from 'valtio'

import { useEntity } from '../entity/entity.context'
import { hidingStore } from './hiding.store'

/** Takes the controlled entity out of the world while `hidingStore.spot` is set. */
export function HidingController() {
	const { entity } = useEntity()
	const { spot } = useSnapshot(hidingStore)

	useEffect(() => {
		if (!spot) return

		entity.disable()
		return () => {
			entity.enable().teleportTo(new Vector3(...spot.exit))
			hidingStore.leave()
		}
	}, [entity, spot])

	return null
}
