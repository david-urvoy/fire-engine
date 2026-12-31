import { Vector3 } from 'three'

export const MOVEMENT_SMOOTHING = 50
export const TURN_SMOOTHING = 6.3
/** In rad/s, on the spot. */
export const TURN_SPEED = Math.PI
export const POINTER_SPEED = 0.8

export const GRAVITY_CONST = 9.81
export const MAX_FALLING_SPEED = Infinity
export const REST_SPEED = 1e-6

export const INTERACTION_MAX_DISTANCE = 2

export const FORWARD = new Vector3(0, 0, -1)
export const UP = new Vector3(0, 1, 0)
export const EARTH_GRAVITY = new Vector3(0, -GRAVITY_CONST, 0)

export const POSITION_EPSILON = 0.05
export const MAX_FRAME_DELTA = 1 / 10
export const GROUND_SNAP_DISTANCE = 0.2
export const LANDING_DISTANCE = 1.5

export const characterDimensions = { height: 1.8, radius: 0.25, offset: 0.01 } as const
export type CharacterDimensions = typeof characterDimensions

export const AVOIDANCE_HORIZON = 2
export const AVOIDANCE_CLEARANCE = characterDimensions.radius * 2 + 0.4
export const AVOIDANCE_STRENGTH = 3

/** In ms. */
export const REPATH_INTERVAL = 1_000
