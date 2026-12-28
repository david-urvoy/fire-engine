import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { Vector3, type Group } from 'three'

import type { Vec3 } from '../../lib/types/3d.types'

const HIDING_DISTANCE = 15

const center = new Vector3()

export function HudMarker({
	name,
	position,
	radius = 0,
}: {
	name: string
	position?: Vec3
	radius?: number
}) {
	const place = useRef<Group>(null)
	const marker = useRef<HTMLDivElement>(null)
	const distanceLabel = useRef<HTMLSpanElement>(null)

	useFrame(({ camera }) => {
		if (!place.current || !marker.current || !distanceLabel.current) return

		const distanceToCenter = place.current.getWorldPosition(center).distanceTo(camera.position)
		const distance = Math.round(distanceToCenter - radius)

		marker.current.hidden = distance <= HIDING_DISTANCE
		distanceLabel.current.textContent = `${distance} m`
	})

	return (
		<group ref={place} position={position}>
			<Html
				ref={marker}
				center
				className="pointer-events-none flex flex-col items-center font-mono text-xs whitespace-nowrap text-cyan-200 text-shadow-[0_0_4px_black]"
			>
				<span className="mb-1 size-3 rotate-45 border-2 border-cyan-300" />
				<span>{name}</span>
				<span ref={distanceLabel} />
			</Html>
		</group>
	)
}
