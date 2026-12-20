import { afterEach, describe, expect, it, vi } from 'vitest'
import { readStorage, removeStorage, writeStorage } from './storage'

describe('storage helpers', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('falls back safely when localStorage access throws', () => {
    const throwSecurityError = () => {
      throw new DOMException('Storage is blocked', 'SecurityError')
    }
    vi.stubGlobal('localStorage', {
      getItem: throwSecurityError,
      setItem: throwSecurityError,
      removeItem: throwSecurityError,
    })

    expect(readStorage('key')).toBeNull()
    expect(() => writeStorage('key', 'value')).not.toThrow()
    expect(() => removeStorage('key')).not.toThrow()
  })
})
