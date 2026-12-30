import { useEffect, useRef } from 'react'
import { Box3, Vector3, type Group } from 'three'

import { GRAVITY_CONST } from '../../game/game.constants'
import { useGameLoopSystem } from '../../game/system/game-loop.context'
import type { Vec3 } from '../../lib/types/3d.types'
import { landingDistanceOn } from './landing-distance'

const localPoint = new Vector3()

export function AmbientGravity({ acceleration: [x, y, z] }: { acceleration: Vec3 }) {
	const { gravity } = useGameLoopSystem()

	useEffect(() => {
		const previous = gravity.ambient.clone()
		gravity.ambient.set(x, y, z)
		return () => {
			gravity.ambient.copy(previous)
		}
	}, [gravity, x, y, z])

	return null
}

export type GravityBoxProps = {
	args: [halfWidth: number, halfHeight: number, halfDepth: number]
	position?: Vec3
	quaternion?: [number, number, number, number]
	acceleration?: number
}

export function GravityBox({
	args: [halfWidth, halfHeight, halfDepth],
	position,
	quaternion,
	acceleration = GRAVITY_CONST,
}: GravityBoxProps) {
	const { gravity } = useGameLoopSystem()
	const box = useRef<Group>(null)

	useEffect(() => {
		const { current: group } = box
		if (!group) return

		const bounds = new Box3(
			new Vector3(-halfWidth, -halfHeight, -halfDepth),
			new Vector3(halfWidth, halfHeight, halfDepth),
		)

		const isInside = (point: Vector3) =>
			bounds.containsPoint(group.worldToLocal(localPoint.copy(point)))

		return gravity.addField({
			accelerationAt: (point, target) =>
				isInside(point)
					? target.set(0, -1, 0).transformDirection(group.matrixWorld).setLength(acceleration)
					: target.set(0, 0, 0),
		})
	}, [gravity, acceleration, halfWidth, halfHeight, halfDepth])

	return <group ref={box} position={position} quaternion={quaternion} />
}

export type GravitySphereProps = {
	position?: Vec3
	radius: number
	surfaceAcceleration?: number
	range?: number
}

function inverseSquareFalloff(distance: number, radius: number) {
	return Math.min(1, (radius / distance) ** 2)
}

export function GravitySphere({
	position,
	radius,
	surfaceAcceleration = GRAVITY_CONST,
	range = radius * 3,
}: GravitySphereProps) {
	const { gravity } = useGameLoopSystem()
	const sphere = useRef<Group>(null)

	useEffect(() => {
		const { current: group } = sphere
		if (!group) return

		return gravity.addField({
			landingDistance: landingDistanceOn(surfaceAcceleration),
			accelerationAt: (point, target) => {
				const distance = group.getWorldPosition(target).sub(point).length()
				return distance <= range
					? target.setLength(surfaceAcceleration * inverseSquareFalloff(distance, radius))
					: target.set(0, 0, 0)
			},
		})
	}, [gravity, surfaceAcceleration, radius, range])

	return <group ref={sphere} position={position} />
}
