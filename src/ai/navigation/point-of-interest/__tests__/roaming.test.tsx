import { act, createRoot, extend } from '@react-three/fiber'
import { Group, type WebGLRenderer } from 'three'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { EntityControls } from '../../../../game/entity/controls/entity-controls.model'
import { EntityProvider } from '../../../../game/entity/entity.context'
import { Entity } from '../../../../game/entity/entity.model'
import { NavigationProvider } from '../../navigation.context'
import { PointOfInterest } from '../point-of-interest'
import { PointOfInterestRoam } from '../roaming'

vi.mock('../../navmesh.context', async () => {
	const { navMeshOf } = await import('../../__tests__/nav-mesh-of')
	const navMesh = navMeshOf([[0, 10, 0, 10]])
	return { useNavMesh: () => ({ navMesh }) }
})

const INTERVAL = 10_000

describe('PointOfInterestRoam', () => {
	let root: ReturnType<typeof createRoot>
	let controls: EntityControls
	const position = { x: 5, y: 0, z: 5 }

	const wait = (ms: number) => act(async () => vi.advanceTimersByTime(ms))
	const walk = () =>
		act(async () => {
			while (controls.isMoving) {
				Object.assign(position, { x: controls.target.x, z: controls.target.z })
				controls.step(1 / 60)
			}
		})

	beforeEach(async () => {
		Object.assign(position, { x: 5, z: 5 })
		extend({ Group })
		vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
		vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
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
					<PointOfInterest id="bar" name="Bar" zone="kitchen" position={[1, 0, 1]} radius={1} />
					<PointOfInterest id="sink" name="Sink" zone="kitchen" position={[9, 0, 9]} radius={1} />
					<EntityProvider entity={entity} controls={controls} setRuntime={() => {}}>
						<PointOfInterestRoam zones={['kitchen']} interval={INTERVAL} />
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

	it('should keep its destination while it gets closer, however long the walk', async () => {
		await wait(INTERVAL)
		controls.step(1 / 60)
		const destination = controls.target.clone()

		for (let i = 0; i < 3; i++) {
			Object.assign(position, { x: position.x + 1 })
			await wait(INTERVAL)
			controls.step(1 / 60)
			expect(controls.target).toEqual(destination)
		}
	})

	it('should choose another destination when something blocks its way', async () => {
		await wait(INTERVAL)
		controls.step(1 / 60)
		const destination = controls.target.clone()

		await wait(INTERVAL)
		controls.step(1 / 60)

		expect(controls.target).not.toEqual(destination)
	})

	it('should stay for the interval once arrived, then leave', async () => {
		await wait(INTERVAL)
		await wait(INTERVAL / 2)
		await walk()

		await wait(INTERVAL - 1)
		expect(controls.isMoving).toBe(false)

		await wait(1)
		expect(controls.isMoving).toBe(true)
	})
})
