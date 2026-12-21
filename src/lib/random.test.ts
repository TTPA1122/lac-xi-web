import { describe, expect, it, vi } from 'vitest'
import { randomInt, shuffle } from './random'

describe('randomInt', () => {
  it('uses crypto rejection sampling and returns a value in range', () => {
    const values = [0xffff_ffff, 13]
    const randomValues = vi.spyOn(globalThis.crypto, 'getRandomValues').mockImplementation((array) => {
      ;(array as Uint32Array)[0] = values.shift() ?? 0
      return array
    })

    expect(randomInt(3)).toBe(1)
    expect(randomValues).toHaveBeenCalledTimes(2)

    randomValues.mockRestore()
  })
})

describe('shuffle', () => {
  it('returns a permutation of the input', () => {
    const source = [0, 1, 2, 3, 4, 5]
    const result = shuffle(source)

    expect([...result].sort()).toEqual(source)
    expect(source).toEqual([0, 1, 2, 3, 4, 5])
  })

  it('uses crypto.getRandomValues for Fisher–Yates choices', () => {
    const randomValues = vi.spyOn(globalThis.crypto, 'getRandomValues').mockImplementation((values) => {
      ;(values as Uint32Array)[0] = 0
      return values
    })

    expect(shuffle(['a', 'b', 'c'])).toEqual(['b', 'c', 'a'])
    expect(randomValues).toHaveBeenCalledTimes(2)

    randomValues.mockRestore()
  })
})
