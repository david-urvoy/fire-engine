import { act, createRoot, extend } from '@react-three/fiber'
import { Group, type WebGLRenderer } from 'three'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { EntityControls } from '../../../../game/entity/controls/entity-controls.model'
import { EntityProvider } from '../../../../game/entity/entity.context'
import { Entity } from '../../../../game/entity/entity.model'
import { REPATH_INTERVAL } from '../../../../game/game.constants'
import { NavigationProvider } from '../../navigation.context'
import { PointOfInterestNavigation } from '../navigation'
import { PointOfInterest } from '../point-of-interest'

const CORNER = vi.hoisted(() => ({ x: 1, z: 1 }))
const START = { x: 4, z: 0.5 }
const BAR = { x: 0.5, z: 4 }

vi.mock('../../navmesh.context', async () => {
	const { navMeshOf } = await import('../../__tests__/nav-mesh-of')
	const navMesh = navMeshOf([
		[0, CORNER.x, 0, CORNER.z],
		[CORNER.x, 5, 0, CORNER.z],
		[0, CORNER.x, CORNER.z, 5],
	])
	return { useNavMesh: () => ({ navMesh }) }
})

describe('PointOfInterestNavigation', () => {
	let root: ReturnType<typeof createRoot>
	let controls: EntityControls
	const position = { x: 0, y: 0, z: 0 }

	const push = (point: typeof START) => Object.assign(position, point)
	const reach = (point: typeof START) => {
		push(point)
		controls.step(1 / 60)
	}

	beforeEach(async () => {
		extend({ Group })
		vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
		vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
		push(START)
		const rigidBody = { translation: () => position, isValid: () => true }
		const entity = new Entity({ id: 'aunt', runtime: { rigidBody: rigidBody as never } })
		controls = new EntityControls(entity)

		root = createRoot({ style: {} } as unknown as HTMLCanvasElement)
		await root.configure({
			frameloop: 'never',
			size: { width: 1, height: 1, top: 0, left: 0 },
			gl: {
				render() {},
				setPixelRatio() {},
				setSize() {},
				xr: { addEventListener() {}, removeEventListener() {} },
			} as unknown as WebGLRenderer,
		})
		await act(async () => {
			root.render(
				<NavigationProvider>
					<PointOfInterest
						id="bar"
						name="Bar"
						zone="kitchen"
						position={[BAR.x, 0, BAR.z]}
						radius={1}
					/>
					<EntityProvider entity={entity} controls={controls} setRuntime={() => {}}>
						<PointOfInterestNavigation zone="kitchen" pointOfInterest="bar" />
					</EntityProvider>
				</NavigationProvider>,
			)
		})
	})

	afterEach(async () => {
		await act(async () => root.unmount())
		vi.useRealTimers()
		vi.unstubAllGlobals()
	})

	it('should turn at the corner again once pushed back before it', () => {
		reach(START)
		reach(CORNER)
		expect(controls.target).toMatchObject(BAR)

		push(START)
		vi.advanceTimersByTime(REPATH_INTERVAL)
		reach(START)

		expect(controls.target).toMatchObject(CORNER)
	})

	it('should not turn back when slightly off the navmesh', () => {
		reach(START)
		reach(CORNER)

		push({ x: CORNER.x + 0.05, z: CORNER.z + 0.5 })
		vi.advanceTimersByTime(REPATH_INTERVAL)
		controls.step(1 / 60)
		controls.step(1 / 60)

		expect(controls.target).toMatchObject(BAR)
	})

	it('should find its path again once pushed off the navmesh', () => {
		reach(START)
		reach(CORNER)

		push({ x: START.x, z: CORNER.z + 0.05 })
		vi.advanceTimersByTime(REPATH_INTERVAL)
		controls.step(1 / 60)
		controls.step(1 / 60)

		expect(controls.target).toMatchObject(CORNER)
	})

	it('should not walk again once arrived', () => {
		reach(START)
		reach(CORNER)
		reach(BAR)
		expect(controls.hasReached).toBe(true)

		push(START)
		vi.advanceTimersByTime(REPATH_INTERVAL)

		expect(controls.isMoving).toBe(false)
	})
})
