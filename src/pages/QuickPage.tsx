import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { EnvelopeFan } from '../components/EnvelopeFan'
import { SetupForm, type SetupStart } from '../components/SetupForm'
import { Blossom } from '../components/TetArt'
import { playFanSound } from '../lib/audio'
import {
  amountsToRows,
  expandEnvelopePool,
  formatMoney,
  randomSplit,
  type EnvelopeRow,
} from '../lib/envelopes'
import { shuffle } from '../lib/random'
import { readStorage, removeStorage, writeStorage } from '../lib/storage'

type QuickDraw = {
  index: number
  amount: number
  total: number
}

type QuickSession = {
  budget: number
  rows: EnvelopeRow[]
  randomCount?: number
  pool: number[]
  remaining: number[]
  draws: QuickDraw[]
}

const STORAGE_KEY = 'lacxi:quick-session'

function restoreSession(): QuickSession | null {
  try {
    const saved = readStorage(STORAGE_KEY)
    return saved ? (JSON.parse(saved) as QuickSession) : null
  } catch {
    removeStorage(STORAGE_KEY)
    return null
  }
}

export function QuickPage() {
  const [session, setSession] = useState<QuickSession | null>(() => restoreSession())
  const [summaryVisible, setSummaryVisible] = useState(
    () => Boolean(session && session.remaining.length === 0),
  )
  const remainingCards = useMemo(
    () => session?.remaining.map((index) => ({ index, amount: session.pool[index] })) ?? [],
    [session],
  )

  useEffect(() => {
    if (session) writeStorage(STORAGE_KEY, JSON.stringify(session))
  }, [session])

  function startSession(setup: SetupStart) {
    const rows = setup.randomCount
      ? amountsToRows(randomSplit(setup.budget, setup.randomCount))
      : setup.rows
    const pool = shuffle(expandEnvelopePool(rows))
    setSession({
      budget: setup.budget,
      rows,
      randomCount: setup.randomCount,
      pool,
      remaining: pool.map((_, index) => index),
      draws: [],
    })
    setSummaryVisible(false)
    playFanSound()
  }

  function drawCard(card: { index: number; amount: number }) {
    if (!session) return
    const total = (session.draws.at(-1)?.total ?? 0) + card.amount
    setSession({
      ...session,
      remaining: session.remaining.filter((index) => index !== card.index),
      draws: [...session.draws, { index: card.index, amount: card.amount, total }],
    })
    return { amount: card.amount }
  }

  function resetSession() {
    removeStorage(STORAGE_KEY)
    setSession(null)
    setSummaryVisible(false)
  }

  const isSummary = Boolean(session && session.remaining.length === 0 && summaryVisible)
  const showForm = !session

  return (
    <main className="page-shell inner-page quick-page">
      <Link className="back-link" to="/">← Trang chủ</Link>
      <div className="page-heading">
        <span className="eyebrow"><i /> CHƠI CÙNG NHAU <i /></span>
        <h1>{showForm ? 'Lì xì nhanh' : isSummary ? 'Niềm vui đầu năm' : 'Chọn một bao nhé!'}</h1>
        <p>
          {showForm
            ? 'Thiết lập ngân sách và cùng nhau khám phá những chiếc bao may mắn.'
            : isSummary
              ? 'Tổng kết các bao lì xì đã mở.'
              : 'Chạm vào chiếc bao bạn thích để nhận lộc đầu năm.'}
        </p>
      </div>

      {showForm ? (
        <SetupForm onStart={startSession} />
      ) : session && isSummary ? (
        <section className="summary-card">
          <div className="summary-illustration"><Blossom /><span>✦</span></div>
          <p className="eyebrow">XUÂN ĐÃ GÕ CỬA</p>
          <h2>Chúc mừng năm mới!</h2>
          <p className="summary-lede">Mọi người đã mở hết {session.draws.length} bao lì xì. Chúc cả nhà một năm thật nhiều niềm vui.</p>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Lượt #</th><th>Mệnh giá</th><th>Tổng đã phát</th></tr></thead>
              <tbody>
                {session.draws.map((draw, index) => (
                  <tr key={draw.index}><td>{index + 1}</td><td>{draw.amount === 0 ? 'Bao rỗng' : formatMoney(draw.amount)}</td><td>{formatMoney(draw.total)}</td></tr>
                ))}
              </tbody>
              <tfoot><tr><th colSpan={2}>Tổng lì xì</th><th>{formatMoney(session.draws.at(-1)?.total ?? 0)}</th></tr></tfoot>
            </table>
          </div>
          <div className="summary-actions">
            <button className="button button-primary" onClick={() => startSession(session)} type="button">Chơi lại</button>
            <button className="button button-outline" onClick={resetSession} type="button">Thiết lập mới</button>
          </div>
        </section>
      ) : session && (
        <section className="quick-draw-panel">
          <div className="quick-draw-toolbar">
            <div className="draw-count"><span className="count-icon">✿</span> Còn <strong>{session.remaining.length}</strong> bao</div>
            <button
              className="button button-outline quick-reset"
              type="button"
              onClick={() => {
                if (window.confirm('Kết thúc lượt lì xì này và thiết lập lại?')) resetSession()
              }}
            >
              ↺ Thiết lập lại
            </button>
          </div>
          <EnvelopeFan
            cards={remainingCards}
            onPick={drawCard}
            onContinue={() => {
              if (session.remaining.length === 0) setSummaryVisible(true)
            }}
            continueLabel={session.remaining.length ? 'Lượt tiếp theo' : 'Xem tổng kết'}
          />
          <p className="draw-hint">Chọn chiếc bao đang gọi tên bạn</p>
        </section>
      )}

      {!showForm && session && !isSummary && (
        <div className="quick-bottom-note">
          <span aria-hidden="true">✦</span> Bao lì xì đã được xáo ngẫu nhiên và chỉ mở một lần.
        </div>
      )}
    </main>
  )
}
