const UINT32_RANGE = 0x1_0000_0000

export function randomInt(range: number): number {
  if (!Number.isSafeInteger(range) || range <= 0 || range > UINT32_RANGE) {
    throw new RangeError('range must be a positive integer no greater than 2^32')
  }

  const limit = Math.floor(UINT32_RANGE / range) * range
  const randomValue = new Uint32Array(1)
  do {
    globalThis.crypto.getRandomValues(randomValue)
  } while (randomValue[0] >= limit)

  return randomValue[0] % range
}

export function shuffle<T>(items: readonly T[]): T[] {
  const shuffled = [...items]

  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const range = index + 1
    const swapIndex = randomInt(range)
    ;[shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]]
  }

  return shuffled
}
