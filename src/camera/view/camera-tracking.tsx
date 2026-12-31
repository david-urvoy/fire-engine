import { useFrame, useThree } from '@react-three/fiber'
import { useMemo } from 'react'
import { useSnapshot } from 'valtio'

import { game, useEntity } from '../../game'
import { MouseControls } from '../lock/mouse-controls'
import { TouchControls } from '../lock/touch-lock'
import { HiddenView } from './hidden-view.model'
import { PlayerView } from './player-view.model'
import { useHidingCameraPosition } from './use-hiding-camera'

export function CameraTracking() {
	const { entity } = useEntity()
	const { isMobile } = useSnapshot(game.responsive)
	const camera = useThree(({ camera }) => camera)
	const view = useMemo(() => new PlayerView(camera, entity), [camera, entity])
	const hiddenView = useMemo(() => new HiddenView(camera), [camera])
	const placeCamera = useHidingCameraPosition()

	useFrame((_, delta) => {
		const { spot } = game.hiding
		if (spot) hiddenView.update(spot, delta)
		else view.update(delta)
		placeCamera(camera, view.eyes, delta)
	})

	return isMobile ? <TouchControls view={view} /> : <MouseControls view={view} />
}
