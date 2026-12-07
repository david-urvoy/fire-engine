import { Shadow } from '@react-three/drei'
import { CapsuleCollider } from '@react-three/rapier'

import { Visual } from '../../3d/visual/visual'
import { Gravity, KinematicMotor } from '../../physics'
import { Obstacle } from '../entity/controls/obstacle'
import { Entity, type EntityProps } from '../entity/entity'
import { characterDimensions } from '../game.constants'
import { eventBus } from '../game.events'
import { CharacterProvider } from './character.context'
import { Character as CharacterModel } from './character.model'

export function Character({
	id,
	position = [0, 0, 0],
	height = characterDimensions.height,
	children,
	...props
}: EntityProps & {
	height?: number
	name: string
	position?: [number, number, number]
}) {
	return (
		<Entity id={id} position={position} {...props}>
			<CharacterProvider character={new CharacterModel(id, props.name, '', 0)}>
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
