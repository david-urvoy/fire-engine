import { Shadow } from '@react-three/drei'
import { CapsuleCollider } from '@react-three/rapier'

import { Visual } from '../../3d/visual/visual'
import { Gravity, KinematicMotor } from '../../physics'
import { Obstacle } from '../entity/controls/obstacle'
import { Entity, type EntityProps } from '../entity/entity'
import { characterDimensions } from '../game.constants'
import { eventBus } from '../game.events'
import { CharacterProvider } from './character.context'
import type { Character as CharacterType } from './character.types'

export type CharacterProps = Omit<EntityProps, 'id'> & {
	character: CharacterType
	height?: number
}

export function Character({
	character,
	position = [0, 0, 0],
	height = characterDimensions.height,
	children,
}: CharacterProps) {
	const { id } = character

	return (
		<Entity id={id} position={position}>
			<CharacterProvider character={character}>
				<KinematicMotor userData={{ id }} colliders={false}>
					<CapsuleCollider
						args={[(height - characterDimensions.radius * 2) * 0.5, characterDimensions.radius]}
						position={[0, height * 0.5, 0]}
					/>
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
			</CharacterProvider>
		</Entity>
	)
}
