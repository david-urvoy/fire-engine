import { useCallback } from 'react'

import { useEntity } from '../../game'

export function useTeleport() {
	const { entity } = useEntity()

	return useCallback(() => {
		const body = entity.runtime.rigidBody
		const physic = entity.physic
		const teleport = entity.pendingTeleport
		if (!body || !physic || !teleport) return

		body.setTranslation(teleport, false)

		entity.position.copy(teleport)
		entity.velocity.set(0, 0, 0)
		physic.setGrounded(false)

		entity.teleportTo(undefined)
	}, [entity])
}
