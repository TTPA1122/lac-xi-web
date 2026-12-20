import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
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

const CARD_HEIGHT_RATIO = 166 / 120
const FAN_PIVOT_SCALE = 2.5

export function EnvelopeFan({
  cards,
  onPick,
  emptyLabel = 'Bao rỗng – Chúc may mắn lần sau!',
  playRevealEffect = true,
  onContinue,
  continueLabel = 'Đóng',
}: EnvelopeFanProps) {
  const fanStageRef = useRef<HTMLDivElement>(null)
  const [stageWidth, setStageWidth] = useState(0)
  const [pickedCard, setPickedCard] = useState<FanCard | null>(null)
  const [flipped, setFlipped] = useState(false)
  const [revealed, setRevealed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const prefersReducedMotion = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  )

  useEffect(() => {
    const fanStage = fanStageRef.current
    if (!fanStage || typeof ResizeObserver === 'undefined') return

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (entry) setStageWidth(entry.contentRect.width)
    })
    observer.observe(fanStage)
    return () => observer.disconnect()
  }, [])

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

  const spreadAngle = cards.length <= 1
    ? 0
    : cards.length <= 3
      ? (cards.length - 1) * 10
      : Math.min(120, 20 + (cards.length - 3) * 3.2)
  const halfAngle = spreadAngle * Math.PI / 360
  const pivotScale = cards.length > 1 ? FAN_PIVOT_SCALE : 1
  const horizontalExtent =
    pivotScale * CARD_HEIGHT_RATIO * Math.sin(halfAngle) + 0.5 * Math.cos(halfAngle)
  const maxCardWidth = stageWidth > 0
    ? Math.max(32, (stageWidth - 20) / (2 * horizontalExtent))
    : 36
  const cardWidth = Math.min(92, maxCardWidth)
  const cardHeight = cardWidth * CARD_HEIGHT_RATIO
  const fanStageHeight = cardHeight * pivotScale + 20
  const fanPivotOffset = cardHeight * (pivotScale - 1)

  return (
    <div className="fan-wrap">
      <div
        className="fan-stage"
        ref={fanStageRef}
        style={{ height: `${fanStageHeight}px` }}
        aria-label={`${cards.length} bao lì xì còn lại`}
      >
        {cards.map((card, index) => (
          <button
            className={`envelope-card${pickedCard?.index === card.index ? ' is-picked' : ''}`}
            key={card.index}
            type="button"
            disabled={busy || Boolean(pickedCard)}
            aria-label={`Rút bao lì xì số ${index + 1}`}
            onClick={() => void pick(card)}
            style={{
              '--fan-angle': `${cards.length > 1 ? ((index / (cards.length - 1)) - 0.5) * spreadAngle : 0}deg`,
              '--fan-card-width': `${cardWidth}px`,
              '--fan-pivot-offset': `${fanPivotOffset}px`,
              '--fan-pivot-y': `${pivotScale * 100}%`,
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
