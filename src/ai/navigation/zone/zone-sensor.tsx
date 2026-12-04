import { type CuboidColliderProps, CuboidCollider } from '@react-three/rapier'

export function ZoneSensor(props: CuboidColliderProps) {
	return (
		<CuboidCollider
			{...props}
			sensor
			activeCollisionTypes={8704}
			onIntersectionEnter={({ rigidBody }) =>
				console.log(((rigidBody?.userData as { id: string }) || undefined)['id'])
			}
			onIntersectionExit={() => console.log('exited')}
		/>
	)
}
