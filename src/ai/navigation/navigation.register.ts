/**
 * Types the navigation API with the game's own ids. Empty in the engine: the game augments it once,
 * `declare module '@david-urvoy/fire-engine' { interface NavigationRegister { zone: 'kitchen' | 'gym' } }`;
 * without it, ids stay plain strings.
 */
export interface NavigationRegister {}

export type ZoneId = NavigationRegister extends { zone: infer Id extends string } ? Id : string
