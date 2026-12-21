import { describe, expect, it } from 'vitest'
import {
  amountsToRows,
  expandEnvelopePool,
  formatMoney,
  randomSplit,
  validateRandomSetup,
  validateEnvelopeSetup,
  RANDOM_UNIT,
  type EnvelopeSetup,
} from './envelopes'

describe('validateEnvelopeSetup', () => {
  it('rejects a setup that exceeds the budget with the exact requested message', () => {
    const result = validateEnvelopeSetup({
      budget: 1_000_000,
      rows: [
        { amount: 500_000, count: 1 },
        { amount: 200_000, count: 4 },
      ],
    })

    expect(result.valid).toBe(false)
    expect(result.total).toBe(1_300_000)
    expect(result.error).toBe('Ngân sách không đủ để thiết lập')
  })

  it('allows money envelopes and empty envelopes at the exact budget', () => {
    const result = validateEnvelopeSetup({
      budget: 1_000_000,
      rows: [
        { amount: 500_000, count: 2 },
        { amount: 0, count: 3 },
      ],
    })

    expect(result).toMatchObject({ valid: true, total: 1_000_000, count: 5, remainder: 0 })
  })

  it.each([0, -1])('rejects a budget of %i', (budget) => {
    expect(validateEnvelopeSetup({ budget, rows: [{ amount: 0, count: 1 }] }).valid).toBe(false)
  })

  it('rejects a setup with zero envelopes', () => {
    const result = validateEnvelopeSetup({ budget: 50_000, rows: [{ amount: 0, count: 0 }] })
    expect(result.error).toBe('Vui lòng thiết lập ít nhất một bao lì xì')
  })

  it('rejects more than 50 envelopes', () => {
    const result = validateEnvelopeSetup({ budget: 100_000, rows: [{ amount: 0, count: 51 }] })
    expect(result.error).toBe('Mỗi lượt có tối đa 50 bao lì xì')
  })

  it('rejects negative and non-integer inputs', () => {
    const invalidSetups: EnvelopeSetup[] = [
      { budget: 10, rows: [{ amount: -1, count: 1 }] },
      { budget: 10, rows: [{ amount: 1, count: -1 }] },
      { budget: 10, rows: [{ amount: 1.5, count: 1 }] },
      { budget: 10.5, rows: [{ amount: 1, count: 1 }] },
    ]

    for (const setup of invalidSetups) {
      expect(validateEnvelopeSetup(setup).error).toBe('Giá trị phải là số nguyên không âm')
    }
  })

  it('allows an under-budget setup and reports the leftover', () => {
    expect(
      validateEnvelopeSetup({ budget: 1_000_000, rows: [{ amount: 200_000, count: 2 }] }),
    ).toMatchObject({ valid: true, total: 400_000, remainder: 600_000 })
  })
})

describe('expandEnvelopePool', () => {
  it('expands rows to the requested number of envelopes and preserves their total', () => {
    const pool = expandEnvelopePool([
      { amount: 500_000, count: 2 },
      { amount: 0, count: 3 },
      { amount: 50_000, count: 4 },
    ])

    expect(pool).toHaveLength(9)
    expect(pool.filter((amount) => amount === 500_000)).toHaveLength(2)
    expect(pool.filter((amount) => amount === 0)).toHaveLength(3)
    expect(pool.reduce((sum, amount) => sum + amount, 0)).toBe(1_200_000)
  })
})

describe('validateRandomSetup', () => {
  it('rejects a non-positive budget', () => {
    expect(validateRandomSetup(0, 1).error).toBe('Ngân sách phải lớn hơn 0')
  })

  it('rejects non-integer values and negative counts', () => {
    expect(validateRandomSetup(1_000_000.5, 5).error).toBe('Giá trị phải là số nguyên không âm')
    expect(validateRandomSetup(1_000_000, 1.5).error).toBe('Giá trị phải là số nguyên không âm')
    expect(validateRandomSetup(1_000_000, -1).error).toBe('Giá trị phải là số nguyên không âm')
  })

  it('rejects zero envelopes', () => {
    expect(validateRandomSetup(10_000, 0).error).toBe('Vui lòng thiết lập ít nhất một bao lì xì')
  })

  it('rejects more than 50 envelopes', () => {
    expect(validateRandomSetup(510_000, 51).error).toBe('Mỗi lượt có tối đa 50 bao lì xì')
  })

  it('requires the budget to be a multiple of 10,000đ', () => {
    expect(validateRandomSetup(1_005_000, 5).error).toBe('Ngân sách phải là bội số của 10.000đ')
  })

  it('requires at least 10,000đ per envelope', () => {
    expect(validateRandomSetup(50_000, 6).error).toBe(
      'Ngân sách không đủ để mỗi bao có ít nhất 10.000đ',
    )
  })

  it('accepts a valid random setup', () => {
    expect(validateRandomSetup(1_000_000, 5)).toMatchObject({
      valid: true,
      total: 1_000_000,
      count: 5,
      remainder: 0,
    })
  })
})

describe('randomSplit', () => {
  it('splits the budget into valid amounts for many random draws', () => {
    for (let iteration = 0; iteration < 200; iteration += 1) {
      const amounts = randomSplit(1_000_000, 7)
      expect(amounts).toHaveLength(7)
      expect(amounts.reduce((sum, amount) => sum + amount, 0)).toBe(1_000_000)
      expect(amounts.every((amount) => amount >= RANDOM_UNIT && amount % RANDOM_UNIT === 0)).toBe(true)
    }
  })

  it('assigns the full budget to one envelope', () => {
    expect(randomSplit(1_000_000, 1)).toEqual([1_000_000])
  })

  it('assigns the minimum amount when the budget exactly covers all envelopes', () => {
    expect(randomSplit(5 * RANDOM_UNIT, 5)).toEqual(Array(5).fill(RANDOM_UNIT))
  })
})

describe('amountsToRows', () => {
  it('groups equal amounts and sorts rows from highest to lowest', () => {
    expect(amountsToRows([20_000, 500_000, 20_000, 100_000, 500_000])).toEqual([
      { amount: 500_000, count: 2 },
      { amount: 100_000, count: 1 },
      { amount: 20_000, count: 2 },
    ])
  })
})

describe('formatMoney', () => {
  it('formats VND integers with the Vietnamese locale and đ suffix', () => {
    expect(formatMoney(200_000)).toBe('200.000đ')
    expect(formatMoney(0)).toBe('0đ')
  })
})
