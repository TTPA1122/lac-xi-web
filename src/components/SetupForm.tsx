import { useMemo, useState, type FormEvent } from 'react'
import {
  amountsToRows,
  formatMoney,
  formatQuickAmount,
  randomSplit,
  validateRandomSetup,
  validateEnvelopeSetup,
  type EnvelopeRow,
} from '../lib/envelopes'

const quickPicks = [0, 10_000, 20_000, 50_000, 100_000, 200_000, 500_000]
const initialRows = [
  { amount: 200_000, count: 4 },
  { amount: 100_000, count: 2 },
  { amount: 0, count: 3 },
]

export type SetupStart = {
  budget: number
  rows: EnvelopeRow[]
  randomCount?: number
}

type SetupFormProps = {
  onStart: (setup: SetupStart, title: string) => void
  buttonText?: string
  titleValue?: string
  onTitleChange?: (title: string) => void
}

export function SetupForm({
  onStart,
  buttonText = 'Bắt đầu',
  titleValue,
  onTitleChange,
}: SetupFormProps) {
  const [budget, setBudget] = useState(1_000_000)
  const [rows, setRows] = useState<EnvelopeRow[]>(initialRows)
  const [mode, setMode] = useState<'manual' | 'random'>('manual')
  const [randomCount, setRandomCount] = useState(5)
  const [attempted, setAttempted] = useState(false)
  const [titleError, setTitleError] = useState('')
  const validation = useMemo(
    () =>
      mode === 'random'
        ? validateRandomSetup(budget, randomCount)
        : validateEnvelopeSetup({ budget, rows }),
    [budget, mode, randomCount, rows],
  )

  function updateRow(index: number, field: keyof EnvelopeRow, value: number) {
    setRows((current) =>
      current.map((row, rowIndex) => (rowIndex === index ? { ...row, [field]: value } : row)),
    )
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setAttempted(true)
    if (onTitleChange && !titleValue?.trim()) {
      setTitleError('Vui lòng nhập tên lượt lì xì.')
      return
    }
    setTitleError('')
    if (!validation.valid) return

    const setup =
      mode === 'random'
        ? { budget, rows: amountsToRows(randomSplit(budget, randomCount)), randomCount }
        : { budget, rows }
    onStart(setup, titleValue?.trim() ?? '')
  }

  return (
    <form className="setup-card" onSubmit={submit}>
      {onTitleChange && (
        <label className="field-label title-input">
          Tên lượt lì xì
          <input
            required
            maxLength={60}
            value={titleValue ?? ''}
            onChange={(event) => {
              onTitleChange(event.target.value)
              if (event.target.value.trim()) setTitleError('')
            }}
            placeholder="Ví dụ: Lì xì gia đình mình"
          />
          {titleError && <span className="inline-error" role="alert">{titleError}</span>}
        </label>
      )}

      <label className="field-label budget-input">
        Ngân sách
        <span className="money-input-wrap">
          <input
            type="number"
            min="1"
            step="1"
            value={budget}
            onChange={(event) => setBudget(Number(event.target.value))}
            aria-label="Ngân sách (VND)"
          />
          <span>đ</span>
        </span>
      </label>

      <div className="setup-mode-toggle" role="group" aria-label="Cách chia lì xì">
        <button
          type="button"
          aria-pressed={mode === 'manual'}
          onClick={() => setMode('manual')}
        >
          Tự đặt cơ cấu
        </button>
        <button
          type="button"
          aria-pressed={mode === 'random'}
          onClick={() => setMode('random')}
        >
          Chia ngẫu nhiên
        </button>
      </div>

      {mode === 'manual' ? (
        <>
          <div className="setup-heading">
            <div>
              <h2>Cơ cấu lì xì</h2>
              <p>Chọn mệnh giá và số bao. Mệnh giá 0 là bao rỗng.</p>
            </div>
            <button
              className="button button-soft add-row"
              type="button"
              onClick={() => setRows((current) => [...current, { amount: 0, count: 1 }])}
            >
              <span aria-hidden="true">+</span> Thêm mệnh giá
            </button>
          </div>

          <div className="envelope-rows">
            {rows.map((row, index) => (
              <div className="envelope-row" key={`row-${index}`}>
                <div className="row-main">
                  <label className="field-label amount-field">
                    Mệnh giá
                    <span className="money-input-wrap">
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={row.amount}
                        onChange={(event) => updateRow(index, 'amount', Number(event.target.value))}
                        aria-label={`Mệnh giá dòng ${index + 1}`}
                      />
                      <span>đ</span>
                    </span>
                  </label>
                  <label className="field-label count-field">
                    Số bao
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={row.count}
                      onChange={(event) => updateRow(index, 'count', Number(event.target.value))}
                      aria-label={`Số bao dòng ${index + 1}`}
                    />
                  </label>
                  <button
                    className="remove-row"
                    type="button"
                    onClick={() => setRows((current) => current.filter((_, rowIndex) => rowIndex !== index))}
                    aria-label={`Xóa dòng ${index + 1}`}
                    title="Xóa mệnh giá"
                  >
                    ×
                  </button>
                </div>
                <div className="quick-picks" aria-label="Chọn nhanh mệnh giá">
                  {quickPicks.map((amount) => (
                    <button
                      className={`quick-pick${row.amount === amount ? ' is-selected' : ''}`}
                      key={amount}
                      type="button"
                      onClick={() => updateRow(index, 'amount', amount)}
                    >
                      {formatQuickAmount(amount)}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </>
      ) : (
        <>
          <div className="setup-heading">
            <div>
              <h2>Chia ngẫu nhiên</h2>
              <p>Tổng các bao đúng bằng ngân sách. Mỗi bao từ 10k, làm tròn đến 10k.</p>
            </div>
          </div>
          <label className="field-label random-count-field">
            Số bao
            <input
              type="number"
              min="1"
              max="50"
              step="1"
              value={randomCount}
              onChange={(event) => setRandomCount(Number(event.target.value))}
              aria-label="Số bao"
            />
          </label>
        </>
      )}

      <div className="setup-summary" aria-live="polite">
        <div>
          <span>Số bao</span>
          <strong>{validation.count}</strong>
        </div>
        <div>
          <span>Tổng tiền</span>
          <strong>{formatMoney(validation.total)}</strong>
        </div>
        {mode === 'random' ? (
          <div>
            <span>Trung bình</span>
            <strong>{randomCount > 0 ? formatMoney(Math.round(budget / randomCount)) : '—'}</strong>
          </div>
        ) : (
          <div>
            <span>Còn dư</span>
            <strong className={validation.remainder < 0 ? 'summary-negative' : 'summary-positive'}>
              {formatMoney(validation.remainder)}
            </strong>
          </div>
        )}
      </div>

      {mode === 'manual' && validation.valid && validation.remainder > 0 && (
        <p className="remainder-note">Còn dư {formatMoney(validation.remainder)} trong ngân sách.</p>
      )}
      {!validation.valid && (attempted || validation.error) && (
        <p className="form-error" role="alert">
          {validation.error}
        </p>
      )}

      <button className="button button-primary setup-submit" type="submit">
        {buttonText} <span aria-hidden="true">↗</span>
      </button>
    </form>
  )
}
