import { Shadow } from '@react-three/drei'
import { CapsuleCollider } from '@react-three/rapier'

import { Visual } from '../../3d/visual/visual'
import { Gravity, KinematicMotor } from '../../physics'
import { FaceInterlocutor } from '../conversation/dialogue/face-interlocutor'
import { Obstacle } from '../entity/controls/obstacle'
import { Entity, type EntityProps } from '../entity/entity'
import { useEntity } from '../entity/entity.context'
import { characterDimensions } from '../game.constants'
import { eventBus } from '../game.events'
import { CharacterProvider } from './character.context'
import type { Character as CharacterType } from './character.types'

export type CharacterProps = Omit<EntityProps, 'id' | 'name' | 'size'> & {
	character: CharacterType
	height?: number
}

function CharacterCollider() {
	const { height, radius } = useEntity().entity.size

	return <CapsuleCollider args={[height / 2 - radius, radius]} position={[0, height / 2, 0]} />
}

export function Character({
	character,
	position = [0, 0, 0],
	height = characterDimensions.height,
	children,
}: CharacterProps) {
	const { id, firstName } = character

	return (
		<Entity
			id={id}
			name={firstName}
			position={position}
			size={{ height, radius: characterDimensions.radius }}
		>
			<CharacterProvider character={character}>
				<KinematicMotor userData={{ id }} colliders={false}>
					<CharacterCollider />
					<Visual
						onClick={() => eventBus.emit('character_interacted', { characterId: id })}
						interactable
					>
						<Shadow color="black" colorStop={0} opacity={0.5} />
						{children}
					</Visual>
				</KinematicMotor>
				<Gravity />
				<Obstacle />
				<FaceInterlocutor />
			</CharacterProvider>
		</Entity>
	)
}
