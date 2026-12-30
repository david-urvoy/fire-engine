import { useFrame, useThree } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { Raycaster, Vector2, type Intersection, type Object3D } from 'three'

import { game, INTERACTION_MAX_DISTANCE, useGame } from '../../game'
import { LAYERS } from '../../lib/enums/layers'

export function Reticle() {
	return (
		<div className="absolute flex h-full w-full items-center justify-center">
			<div className="pointer-events-none z-10 h-1 w-1 rounded-full bg-white" />
		</div>
	)
}

const CENTER = new Vector2(0, 0)

function ignorePlayer({ object }: Intersection) {
	return object.userData.entityId !== game.controlledCharacter
}

export function useReticleInteraction() {
	const { camera } = useThree()
	const { entityManager } = useGame()

	const raycaster = useMemo(() => {
		const rc = new Raycaster()
		rc.layers.set(LAYERS.INTERACTABLE)
		rc.firstHitOnly = true
		rc.far = INTERACTION_MAX_DISTANCE
		return rc
	}, [])

	const lastHit = useRef<Object3D | null>(null)

	useFrame(({ scene }) => {
		raycaster.setFromCamera(CENTER, camera)

		const hit = game.hiding.spot
			? null
			: (raycaster.intersectObject(scene, true).find(ignorePlayer)?.object ?? null)

		if (hit === lastHit.current) return

		if (!hit && lastHit.current) {
			lastHit.current.userData.isInteracting = false
			game.interactable.clear()
		}

		if (hit) {
			hit.userData.isInteracting = true
			game.interactable.set(entityManager.get(hit.userData.entityId)?.name ?? '')
		}

		lastHit.current = hit
	})
}
