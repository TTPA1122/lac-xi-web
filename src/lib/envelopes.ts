import { randomInt } from './random'

export type EnvelopeRow = {
  amount: number
  count: number
}

export type EnvelopeSetup = {
  budget: number
  rows: EnvelopeRow[]
}

export type SetupValidation = {
  valid: boolean
  total: number
  count: number
  remainder: number
  error?: string
}

export const RANDOM_UNIT = 10_000

export function validateEnvelopeSetup({ budget, rows }: EnvelopeSetup): SetupValidation {
  const count = rows.reduce((sum, row) => sum + row.count, 0)
  const total = rows.reduce((sum, row) => sum + row.amount * row.count, 0)
  const result = { valid: false, total, count, remainder: budget - total }

  if (budget <= 0) {
    return { ...result, error: 'Ngân sách phải lớn hơn 0' }
  }

  if (
    !Number.isInteger(budget) ||
    rows.some(({ amount, count: rowCount }) =>
      !Number.isInteger(amount) ||
      !Number.isInteger(rowCount) ||
      amount < 0 ||
      rowCount < 0,
    )
  ) {
    return { ...result, error: 'Giá trị phải là số nguyên không âm' }
  }

  if (count === 0) {
    return { ...result, error: 'Vui lòng thiết lập ít nhất một bao lì xì' }
  }

  if (count > 50) {
    return { ...result, error: 'Mỗi lượt có tối đa 50 bao lì xì' }
  }

  if (total > budget) {
    return { ...result, error: 'Ngân sách không đủ để thiết lập' }
  }

  return { ...result, valid: true }
}

export function validateRandomSetup(budget: number, count: number): SetupValidation {
  const result = { valid: false, total: budget, count, remainder: 0 }

  if (budget <= 0) {
    return { ...result, error: 'Ngân sách phải lớn hơn 0' }
  }

  if (!Number.isInteger(budget) || !Number.isInteger(count) || count < 0) {
    return { ...result, error: 'Giá trị phải là số nguyên không âm' }
  }

  if (count === 0) {
    return { ...result, error: 'Vui lòng thiết lập ít nhất một bao lì xì' }
  }

  if (count > 50) {
    return { ...result, error: 'Mỗi lượt có tối đa 50 bao lì xì' }
  }

  if (budget % RANDOM_UNIT !== 0) {
    return { ...result, error: 'Ngân sách phải là bội số của 10.000đ' }
  }

  if (budget < count * RANDOM_UNIT) {
    return { ...result, error: 'Ngân sách không đủ để mỗi bao có ít nhất 10.000đ' }
  }

  return { ...result, valid: true }
}

export function randomSplit(budget: number, count: number, unit = RANDOM_UNIT): number[] {
  const extra = budget / unit - count
  const cuts = Array.from({ length: count - 1 }, () => randomInt(extra + 1)).sort((a, b) => a - b)
  let previous = 0

  return [...cuts, extra].map((cut) => {
    const amount = (1 + cut - previous) * unit
    previous = cut
    return amount
  })
}

export function amountsToRows(amounts: number[]): EnvelopeRow[] {
  const counts = new Map<number, number>()
  for (const amount of amounts) {
    counts.set(amount, (counts.get(amount) ?? 0) + 1)
  }

  return [...counts]
    .map(([amount, count]) => ({ amount, count }))
    .sort((a, b) => b.amount - a.amount)
}

export function expandEnvelopePool(rows: EnvelopeRow[]): number[] {
  return rows.flatMap(({ amount, count }) => Array.from({ length: count }, () => amount))
}

export function formatMoney(amount: number): string {
  return `${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }).format(amount)}đ`
}

export function formatQuickAmount(amount: number): string {
  return amount > 0 && amount % 1000 === 0 ? `${amount / 1000}k` : formatMoney(amount)
}
