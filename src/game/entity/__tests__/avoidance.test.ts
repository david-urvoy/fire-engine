import type { Vector3Like } from 'three'
import { describe, expect, it } from 'vitest'

import { characterDimensions } from '../../game.constants'
import { avoid } from '../controls/avoidance'

const DELTA = 1 / 60

type Agent = {
	position: Pick<Vector3Like, 'x' | 'z'>
	velocity: Pick<Vector3Like, 'x' | 'z'>
	goal: Pick<Vector3Like, 'x' | 'z'>
	speed: number
	avoids?: boolean
	wallX?: number
}

function towards({ position, goal, speed }: Agent): Pick<Vector3Like, 'x' | 'z'> {
	const dx = goal.x - position.x
	const dz = goal.z - position.z
	const distance = Math.hypot(dx, dz)
	return distance < 0.05
		? { x: 0, z: 0 }
		: { x: (dx / distance) * speed, z: (dz / distance) * speed }
}

function simulate(agents: readonly Agent[], seconds: number) {
	const frames = Math.round(seconds / DELTA)
	return Array.from({ length: frames }).reduce<{ agents: readonly Agent[]; closest: number }>(
		(state) => {
			const next = state.agents.map((agent, index) => {
				const others = state.agents.filter((_, other) => other !== index)
				const velocity =
					agent.avoids === false ? towards(agent) : avoid(agent.position, towards(agent), others)
				const x = agent.position.x + velocity.x * DELTA
				const position = {
					x: agent.wallX === undefined ? x : Math.max(x, agent.wallX),
					z: agent.position.z + velocity.z * DELTA,
				}
				return { ...agent, position, velocity }
			})
			const [a, b] = next
			const gap =
				a && b ? Math.hypot(a.position.x - b.position.x, a.position.z - b.position.z) : Infinity
			return { agents: next, closest: Math.min(state.closest, gap) }
		},
		{ agents, closest: Infinity },
	)
}

const STILL = { x: 0, z: 0 }
const CONTACT = characterDimensions.radius * 2 + 0.1
const SAFE_GAP = CONTACT + 0.1

describe('avoid', () => {
	it('should keep the desired velocity without anyone around', () => {
		expect(avoid(STILL, { x: 1, z: 0 }, [])).toEqual({ x: 1, z: 0 })
	})

	it('should ignore bodies moving away or out of the way', () => {
		const behind = { position: { x: -1, z: 0 }, velocity: STILL }
		const aside = { position: { x: 2, z: 3 }, velocity: STILL }

		expect(avoid(STILL, { x: 1, z: 0 }, [behind, aside])).toEqual({ x: 1, z: 0 })
	})

	it('should keep its speed while steering to its right on a head-on collision', () => {
		const facing = { position: { x: 0, z: -1 }, velocity: { x: 0, z: 1 } }

		const { x, z } = avoid(STILL, { x: 0, z: -1 }, [facing])

		expect(x).toBeGreaterThan(0)
		expect(Math.hypot(x, z)).toBeCloseTo(1, 6)
	})

	it('should let two characters cross a corridor without touching', () => {
		const { agents, closest } = simulate(
			[
				{ position: { x: 0, z: 0 }, velocity: STILL, goal: { x: 0, z: -6 }, speed: 1.15 },
				{ position: { x: 0.05, z: -6 }, velocity: STILL, goal: { x: 0.05, z: 0 }, speed: 1.15 },
			],
			10,
		)

		expect(closest).toBeGreaterThan(SAFE_GAP)
		agents.forEach((agent) =>
			expect(
				Math.hypot(agent.goal.x - agent.position.x, agent.goal.z - agent.position.z),
			).toBeLessThan(0.1),
		)
	})

	it('should pass a character walking along a wall', () => {
		const { closest } = simulate(
			[
				{ position: { x: 0, z: 3 }, velocity: STILL, goal: { x: 0, z: -4 }, speed: 1.15, wallX: 0 },
				{ position: { x: -0.65, z: -1.5 }, velocity: STILL, goal: { x: 0.6, z: 4 }, speed: 1.15 },
			],
			10,
		)

		expect(closest).toBeGreaterThan(SAFE_GAP)
	})

	it('should walk around a standing character', () => {
		const { closest } = simulate(
			[
				{ position: { x: 0, z: 0 }, velocity: STILL, goal: { x: 0, z: -6 }, speed: 1.15 },
				{ position: { x: 0, z: -3 }, velocity: STILL, goal: { x: 0, z: -3 }, speed: 0 },
			],
			10,
		)

		expect(closest).toBeGreaterThan(SAFE_GAP)
	})

	it('should get out of the way of a running player', () => {
		const { closest } = simulate(
			[
				{ position: { x: 0, z: 0 }, velocity: STILL, goal: { x: 0, z: -6 }, speed: 1.15 },
				{
					position: { x: 0, z: -6 },
					velocity: STILL,
					goal: { x: 0, z: 0 },
					speed: 2.3,
					avoids: false,
				},
			],
			10,
		)

		expect(closest).toBeGreaterThan(SAFE_GAP)
	})
})
