import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import type { User } from 'firebase/auth'
import { EnvelopeFan } from '../components/EnvelopeFan'
import { Blossom } from '../components/TetArt'
import { claimEnvelope, watchClaims, watchEvent, type EventClaim, type LuckyEvent } from '../lib/events'
import { hasFirebaseConfig } from '../lib/firebase'
import { formatMoney } from '../lib/envelopes'
import { playFanSound } from '../lib/audio'
import { readStorage, writeStorage } from '../lib/storage'

function savedClaim(eventId: string): EventClaim | null {
  try {
    const value = readStorage(`lacxi:claim:${eventId}`)
    return value ? (JSON.parse(value) as EventClaim) : null
  } catch {
    return null
  }
}

function saveClaim(eventId: string, claim: EventClaim) {
  writeStorage(`lacxi:claim:${eventId}`, JSON.stringify(claim))
}

export function DrawPage({ user, authReady }: { user: User | null; authReady: boolean }) {
  const { eventId = '' } = useParams()
  const [event, setEvent] = useState<LuckyEvent | null>(null)
  const [claims, setClaims] = useState<EventClaim[]>([])
  const [drawnClaim, setDrawnClaim] = useState<{ eventId: string; claim: EventClaim } | null>(null)
  const [showingReveal, setShowingReveal] = useState(false)
  const [loadedEventId, setLoadedEventId] = useState('')
  const loading = loadedEventId !== eventId
  const [name, setName] = useState('')
  const [readyToDraw, setReadyToDraw] = useState(false)
  const [error, setError] = useState('')
  const fanSoundPlayed = useRef('')

  useEffect(() => {
    let cancelled = false
    let unsubscribeEvent: (() => void) | undefined
    let unsubscribeClaims: (() => void) | undefined
    let firstSnapshotReceived = false
    if (!hasFirebaseConfig()) return

    const handleError = (cause: unknown) => {
      if (cancelled) return
      setError(cause instanceof Error ? cause.message : 'Không thể tải lượt lì xì.')
      setLoadedEventId(eventId)
    }

    void watchEvent(
      eventId,
      (record) => {
        if (cancelled) return
        setEvent(record)
        setLoadedEventId(eventId)
        if (firstSnapshotReceived) return
        firstSnapshotReceived = true
        setClaims([])
        setError('')
        setReadyToDraw(false)
        if (record) {
          void watchClaims(eventId, (currentClaims) => setClaims(currentClaims))
            .then((stop) => {
              if (cancelled) stop()
              else unsubscribeClaims = stop
            })
            .catch((cause) => {
              if (!cancelled) setError(cause instanceof Error ? cause.message : 'Không thể tải kết quả.')
            })
        }
      },
      handleError,
    )
      .then((stop) => {
        if (cancelled) stop()
        else unsubscribeEvent = stop
      })
      .catch(handleError)
    return () => {
      cancelled = true
      unsubscribeEvent?.()
      unsubscribeClaims?.()
    }
  }, [eventId])

  const drawnClaimForEvent =
    drawnClaim && event && drawnClaim.eventId === event.id ? drawnClaim.claim : null
  const myClaim = user
    ? claims.find((claim) => claim.uid === user.uid)
      ?? (drawnClaimForEvent?.uid === user.uid ? drawnClaimForEvent : null)
    : drawnClaimForEvent?.uid === null
      ? drawnClaimForEvent
      : event ? savedClaim(event.id) : null

  useEffect(() => {
    if (user && event && !myClaim && fanSoundPlayed.current !== event.id) {
      playFanSound()
      fanSoundPlayed.current = event.id
    }
  }, [event, myClaim, user])

  const claimedIndexes = useMemo(() => new Set(claims.map((claim) => claim.index)), [claims])
  const remainingCards = useMemo(
    () => event?.envelopes
      .map((amount, index) => ({ amount, index }))
      .filter((card) => !claimedIndexes.has(card.index)) ?? [],
    [event, claimedIndexes],
  )

  function beginDrawing(eventSubmit: FormEvent<HTMLFormElement>) {
    eventSubmit.preventDefault()
    if (name.trim().length < 1 || name.trim().length > 40) {
      setError('Tên cần có từ 1 đến 40 ký tự.')
      return
    }
    setError('')
    setReadyToDraw(true)
    playFanSound()
  }

  async function draw(card: { index: number; amount: number }) {
    if (!event) return
    setShowingReveal(true)
    try {
      const result = await claimEnvelope({
        eventId: event.id,
        event,
        preferredIndex: card.index,
        name: (user ? user.displayName ?? user.email ?? 'Bạn' : name.trim()).trim().slice(0, 40),
        user,
      })
      setDrawnClaim({ eventId: event.id, claim: result })
      if (!user) saveClaim(event.id, result)
      return { amount: result.amount, index: result.index }
    } catch (cause) {
      setShowingReveal(false)
      throw cause
    }
  }

  if (!hasFirebaseConfig()) {
    return (
      <main className="page-shell inner-page centered-page">
        <div className="empty-state">
          <span className="empty-icon">✧</span>
          <h1>Chưa cấu hình Firebase</h1>
          <p>Lượt lì xì trực tuyến chưa sẵn sàng. Người tổ chức cần thiết lập Firebase trước nhé!</p>
          <Link className="button button-outline" to="/">Về trang chủ</Link>
        </div>
      </main>
    )
  }

  if (loading || !authReady) return <main className="page-shell loading-state">Đang tìm bao lì xì của bạn...</main>
  if (!event) {
    return <main className="page-shell inner-page centered-page"><div className="empty-state"><h1>Không tìm thấy lượt lì xì</h1><p>Đường dẫn này có thể không còn hoạt động.</p><Link className="button button-outline" to="/">Về trang chủ</Link></div></main>
  }

  if (myClaim && !showingReveal) {
    return (
      <main className="page-shell inner-page centered-page recipient-page">
        <Link className="back-link" to="/">Lì Xì · Tết Bính Ngọ</Link>
        <div className="recipient-result">
          <div className="summary-illustration"><Blossom /><span>✦</span></div>
          <span className="eyebrow">LỘC CỦA BẠN</span>
          <h1>{myClaim.amount > 0 ? formatMoney(myClaim.amount) : 'Bao rỗng'}</h1>
          <p>{myClaim.amount > 0 ? 'Chúc bạn năm mới an khang, vạn sự như ý!' : 'Bao rỗng – Chúc may mắn lần sau!'}</p>
          <div className="claim-name">Bao lì xì của <strong>{myClaim.name}</strong></div>
        </div>
      </main>
    )
  }

  if (event.status === 'closed' && !showingReveal) {
    return <main className="page-shell inner-page centered-page"><div className="empty-state"><span className="empty-icon">✧</span><h1>Lượt lì xì đã khép lại</h1><p>Người tổ chức đã tạm đóng lượt lì xì này. Hẹn bạn vào mùa xuân sau nhé!</p></div></main>
  }

  if (!remainingCards.length && !showingReveal) {
    return <main className="page-shell inner-page centered-page"><div className="empty-state"><span className="empty-icon">✿</span><h1>Tất cả bao đã có chủ</h1><p>Những chiếc bao may mắn đã được rút hết rồi.</p></div></main>
  }

  const displayName = user?.displayName ?? user?.email ?? ''

  return (
    <main className="page-shell inner-page draw-link-page">
      <Link className="back-link" to="/">Lì Xì · Tết Bính Ngọ</Link>
      <div className="page-heading compact-heading">
        <span className="eyebrow"><i /> MỘT CHÚT LỘC XUÂN <i /></span>
        <h1>{event.title}</h1>
        <p>Chọn một chiếc bao và nhận lời chúc đầu năm từ người thân nhé.</p>
      </div>
      <div className="draw-count"><span className="count-icon">✿</span> Còn <strong>{remainingCards.length}</strong> bao</div>

      {!user && !readyToDraw ? (
        <form className="name-card" onSubmit={beginDrawing}>
          <span className="name-card-icon">✧</span>
          <h2>Chào bạn, người nhận lộc!</h2>
          <p>Nhập tên để cả nhà biết ai vừa mở bao nhé.</p>
          <label className="field-label">Tên của bạn
            <input autoComplete="name" maxLength={40} required value={name} onChange={(input) => setName(input.target.value)} placeholder="Ví dụ: Bé Na" />
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button-primary" type="submit">Bắt đầu rút <span aria-hidden="true">↗</span></button>
        </form>
      ) : (
        <>
          {user && <p className="greeting-note">Xin chào, <strong>{displayName}</strong>! Chọn một bao lì xì nhé.</p>}
          <EnvelopeFan
            cards={remainingCards}
            onPick={draw}
            onContinue={() => setShowingReveal(false)}
            continueLabel="Đóng"
          />
          <p className="draw-hint">Chạm vào chiếc bao bạn yêu thích</p>
        </>
      )}

      {error && (user || readyToDraw) && <p className="form-error page-error" role="alert">{error}</p>}
      <p className="quick-bottom-note"><span aria-hidden="true">✦</span> Còn {remainingCards.length} chiếc bao đang chờ chủ nhân.</p>
    </main>
  )
}
