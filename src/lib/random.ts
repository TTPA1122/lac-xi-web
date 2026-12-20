export function shuffle<T>(items: readonly T[]): T[] {
  const shuffled = [...items]
  const randomValue = new Uint32Array(1)

  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const range = index + 1
    const limit = Math.floor(0x1_0000_0000 / range) * range
    do {
      globalThis.crypto.getRandomValues(randomValue)
    } while (randomValue[0] >= limit)
    const swapIndex = randomValue[0] % range
    ;[shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]]
  }

  return shuffled
}
