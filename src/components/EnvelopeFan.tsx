import { useMemo, useState, type CSSProperties } from 'react'
import { playPullSound, playRevealSound } from '../lib/audio'
import { formatMoney } from '../lib/envelopes'
import { EnvelopeBack } from './TetArt'

export type FanCard = {
  index: number
  amount: number
}

type PickResult = { amount: number; index?: number }

type EnvelopeFanProps = {
  cards: FanCard[]
  onPick: (card: FanCard) => PickResult | void | Promise<PickResult | void>
  emptyLabel?: string
  playRevealEffect?: boolean
  onContinue?: () => void
  continueLabel?: string
}

export function EnvelopeFan({
  cards,
  onPick,
  emptyLabel = 'Bao rỗng – Chúc may mắn lần sau!',
  playRevealEffect = true,
  onContinue,
  continueLabel = 'Đóng',
}: EnvelopeFanProps) {
  const [pickedCard, setPickedCard] = useState<FanCard | null>(null)
  const [flipped, setFlipped] = useState(false)
  const [revealed, setRevealed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const prefersReducedMotion = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  )

  function dismiss() {
    setPickedCard(null)
    setFlipped(false)
    setRevealed(false)
    onContinue?.()
  }

  async function pick(card: FanCard) {
    if (busy || pickedCard) return
    setBusy(true)
    setMessage('')
    setFlipped(false)
    setRevealed(false)
    setPickedCard(card)
    playPullSound()

    try {
      const result = await onPick(card)
      if (!result) {
        setPickedCard(null)
        return
      }

      setPickedCard({ ...card, ...result })
      window.setTimeout(() => {
        setFlipped(true)
        if (playRevealEffect) playRevealSound(result.amount > 0)
        window.setTimeout(() => setRevealed(true), prefersReducedMotion ? 0 : 700)
      }, prefersReducedMotion ? 0 : 480)
    } catch (error) {
      setPickedCard(null)
      setRevealed(false)
      setMessage(error instanceof Error ? error.message : 'Không thể rút bao lì xì lúc này.')
    } finally {
      setBusy(false)
    }
  }

  const availableFanWidth = typeof window === 'undefined' ? 310 : Math.min(310, window.innerWidth * 0.75)
  const fanStep = cards.length > 1 ? Math.min(27, availableFanWidth / (cards.length - 1)) : 0
  const fanAngles = cards.length > 1 ? Math.min(78, 30 + cards.length * 1.25) : 0

  return (
    <div className="fan-wrap">
      <div className="fan-stage" aria-label={`${cards.length} bao lì xì còn lại`}>
        {cards.map((card, index) => (
          <button
            className={`envelope-card${pickedCard?.index === card.index ? ' is-picked' : ''}`}
            key={card.index}
            type="button"
            disabled={busy || Boolean(pickedCard)}
            aria-label={`Rút bao lì xì số ${index + 1}`}
            onClick={() => void pick(card)}
            style={{
              '--fan-shift': `${(index - (cards.length - 1) / 2) * fanStep}px`,
              '--fan-angle': `${cards.length > 1 ? ((index / (cards.length - 1)) - 0.5) * fanAngles : 0}deg`,
              zIndex: index + 1,
            } as CSSProperties}
          >
            <EnvelopeBack />
          </button>
        ))}
      </div>
      {cards.length > 1 && <div className="fan-table-edge" aria-hidden="true" />}
      {message && <p className="form-error fan-error" role="alert">{message}</p>}
      {pickedCard && (
        <div className="reveal-overlay" role="dialog" aria-modal="true" aria-label="Kết quả lì xì">
          <button className="reveal-dismiss" type="button" onClick={dismiss} aria-label="Đóng kết quả" />
          <div className={`reveal-card${flipped ? ' is-flipped' : ' is-pulling'}`}>
            <div className="reveal-face reveal-back"><EnvelopeBack /></div>
            <div className="reveal-face reveal-front">
              <div className="reveal-ornament" aria-hidden="true">✿</div>
              <span className="reveal-eyebrow">{pickedCard.amount > 0 ? 'LỘC ĐẦU NĂM' : 'LỜI CHÚC ĐẦU NĂM'}</span>
              {pickedCard.amount > 0 ? (
                <>
                  <strong className="revealed-amount">{formatMoney(pickedCard.amount)}</strong>
                  <p>Chúc bạn năm mới an khang, vạn sự như ý!</p>
                </>
              ) : (
                <p className="empty-message">{emptyLabel}</p>
              )}
            </div>
          </div>
          {revealed && pickedCard.amount > 0 && (
            <div className="confetti" aria-hidden="true">
              {Array.from({ length: 18 }, (_, index) => (
                <i key={index} style={{ '--piece': index } as CSSProperties} />
              ))}
            </div>
          )}
          {revealed && (
            <button className="button button-primary reveal-continue" type="button" onClick={dismiss}>
              {continueLabel}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
