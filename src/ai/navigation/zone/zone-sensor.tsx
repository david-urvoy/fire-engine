import {
	type CollisionPayload,
	type CuboidColliderProps,
	CuboidCollider,
} from '@react-three/rapier'

import { useZone } from './zone.context'

// `Character` puts its id in its rigid body's `userData`.
function characterId({ other }: CollisionPayload) {
	const userData: unknown = other.rigidBody?.userData
	if (typeof userData !== 'object' || userData === null || !('id' in userData)) return undefined

	return typeof userData.id === 'string' ? userData.id : undefined
}

/** Must be rendered inside a `Zone`. `args` and `position` are in the zone's local space. */
export function ZoneSensor(props: CuboidColliderProps) {
	const zone = useZone()

	return (
		<CuboidCollider
			{...props}
			sensor
			activeCollisionTypes={8704}
			onIntersectionEnter={(payload) => {
				const id = characterId(payload)
				if (!id) return
				zone.characters.add(id)
				console.log(`${id} entered ${zone.id}`)
			}}
			onIntersectionExit={(payload) => {
				const id = characterId(payload)
				if (!id) return
				zone.characters.delete(id)
				console.log(`${id} left ${zone.id}`)
			}}
		/>
	)
}
