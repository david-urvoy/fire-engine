import { useEffect } from 'react'

import { useEntity } from '../../entity/entity.context'
import { useGame } from '../../game.context'
import { eventBus } from '../../game.events'
import { dialogueStore } from './dialogue.store'

export function FaceInterlocutor() {
	const { id, controls } = useEntity()
	const { entityManager } = useGame()

	useEffect(() => {
		const unsubscribe = eventBus.on('dialogue_started', ({ dialogueId }) => {
			const dialogue = dialogueStore.find(dialogueId)
			if (!dialogue?.involves(id)) return

			const interlocutorId = dialogue.interlocutorOf(id)
			const interlocutor = interlocutorId && entityManager.get(interlocutorId)
			if (interlocutor) controls.face(interlocutor.position)
		})

		return () => unsubscribe()
	}, [id, controls, entityManager])

	return null
}
