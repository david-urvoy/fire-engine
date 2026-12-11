import { useFrame } from '@react-three/fiber'
import { Vector3 } from 'three'

import { characterDimensions, game, UP, useEntity } from '../../game'
import { constrainHidingOrientation, useHidingCameraPosition } from './use-hiding-camera'

const eye = new Vector3()

function CameraPosition() {
	const { entity } = useEntity()
	const placeCamera = useHidingCameraPosition()

	useFrame(({ camera }, delta) => {
		eye.copy(entity.position)
		eye.y += characterDimensions.height * 0.9

		placeCamera(camera, eye, delta)
	})

	return <></>
}

function CameraOrientation() {
	const { entity } = useEntity()

	useFrame(({ camera }, delta) => {
		if (constrainHidingOrientation(camera, delta)) return

		const controls = game.pointer.ref.current
		if (!controls) return

		const q = controls.getObject().quaternion.clone()
		const yaw = Math.atan2(2 * (q.w * q.y + q.x * q.z), 1 - 2 * (q.y * q.y + q.z * q.z))

		q.setFromAxisAngle(UP, yaw)
		entity.rotation.set(q.x, q.y, q.z, q.w)
	})

	return <></>
}

export function CameraTracking() {
	return (
		<>
			<CameraPosition />
			<CameraOrientation />
		</>
	)
}
