/**
 * Frame-rate independent interpolation factor for exponential smoothing:
 * `value += (target - value) * dampingFactor(lambda, delta)`.
 * The higher `lambda`, the faster `value` converges to `target`.
 */
export function dampingFactor(lambda: number, delta: number): number {
	return 1 - Math.exp(-lambda * delta)
}
