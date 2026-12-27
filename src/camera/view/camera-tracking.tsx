import { useFrame, useThree } from '@react-three/fiber'
import { useMemo } from 'react'
import { useSnapshot } from 'valtio'

import { game, useEntity } from '../../game'
import { MouseControls } from '../lock/mouse-controls'
import { TouchControls } from '../lock/touch-lock'
import { PlayerView } from './player-view.model'
import { constrainHidingOrientation, useHidingCameraPosition } from './use-hiding-camera'

export function CameraTracking() {
	const { entity } = useEntity()
	const { isMobile } = useSnapshot(game.responsive)
	const camera = useThree(({ camera }) => camera)
	const view = useMemo(() => new PlayerView(camera, entity), [camera, entity])
	const placeCamera = useHidingCameraPosition()

	useFrame((_, delta) => {
		if (!constrainHidingOrientation(camera, delta)) view.update(delta)
		placeCamera(camera, view.eyes, delta)
	})

	return isMobile ? <TouchControls view={view} /> : <MouseControls view={view} />
}
