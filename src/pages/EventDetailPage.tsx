import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import type { User } from 'firebase/auth'
import { Blossom } from '../components/TetArt'
import {
  deleteEvent,
  loadEvent,
  setEventStatus,
  watchClaims,
  type EventClaim,
  type LuckyEvent,
} from '../lib/events'
import { hasFirebaseConfig } from '../lib/firebase'
import { formatMoney } from '../lib/envelopes'

function dateTime(value: unknown) {
  if (value && typeof value === 'object' && 'toDate' in value) {
    return (value as { toDate: () => Date }).toDate().toLocaleString('vi-VN')
  }
  return 'Đang cập nhật'
}

export function EventDetailPage({ user }: { user: User | null }) {
  const { eventId = '' } = useParams()
  const navigate = useNavigate()
  const [event, setEvent] = useState<LuckyEvent | null>(null)
  const [claims, setClaims] = useState<EventClaim[]>([])
  const [loadedEventId, setLoadedEventId] = useState('')
  const loading = loadedEventId !== eventId
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const [working, setWorking] = useState(false)

  useEffect(() => {
    let cancelled = false
    let unsubscribe: (() => void) | undefined
    if (!hasFirebaseConfig()) return
    void loadEvent(eventId)
      .then((record) => {
        if (cancelled) return
        setEvent(record)
        if (record) {
          void watchClaims(eventId, setClaims)
            .then((stop) => {
              if (cancelled) stop()
              else unsubscribe = stop
            })
            .catch((cause) => setError(cause instanceof Error ? cause.message : 'Không thể tải kết quả.'))
        }
        setLoadedEventId(eventId)
      })
      .catch((cause) => {
        setError(cause instanceof Error ? cause.message : 'Không thể tải lượt lì xì.')
        setLoadedEventId(eventId)
      })
    return () => {
      cancelled = true
      unsubscribe?.()
    }
  }, [eventId])

  const totalPaid = useMemo(() => claims.reduce((sum, claim) => sum + claim.amount, 0), [claims])
  const shareLink = `${window.location.origin}${window.location.pathname}#/draw/${eventId}`

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(shareLink)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2200)
    } catch {
      setError('Không thể sao chép đường dẫn. Hãy sao chép thủ công nhé.')
    }
  }

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ title: event?.title ?? 'Lì xì đầu năm', url: shareLink })
      } catch {
      }
    } else {
      await copyLink()
    }
  }

  async function changeStatus(status: 'open' | 'closed') {
    setWorking(true)
    try {
      await setEventStatus(eventId, status)
      setEvent((current) => current ? { ...current, status } : current)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không thể cập nhật trạng thái.')
    } finally {
      setWorking(false)
    }
  }

  async function removeEvent() {
    if (!window.confirm('Bạn có chắc muốn xóa lượt lì xì này không?')) return
    setWorking(true)
    try {
      await deleteEvent(eventId)
      navigate('/host')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không thể xóa lượt lì xì.')
      setWorking(false)
    }
  }

  if (!hasFirebaseConfig()) {
    return <main className="page-shell centered-page"><h1>Chưa cấu hình Firebase</h1><p>Hãy thêm cấu hình Firebase để xem lượt lì xì.</p></main>
  }
  if (loading) return <main className="page-shell loading-state">Đang mở sổ lộc...</main>
  if (!event) return <main className="page-shell inner-page"><Link className="back-link" to="/host">← Danh sách lượt lì xì</Link><div className="empty-state"><h1>Không tìm thấy lượt lì xì</h1>{error && <p>{error}</p>}</div></main>
  if (user?.uid !== event.ownerId) {
    return <main className="page-shell inner-page centered-page"><Link className="back-link" to="/host">← Trang chủ</Link><div className="empty-state"><h1>Đây không phải lượt lì xì của bạn</h1><p>Chỉ người tạo mới có thể quản lý lượt này.</p></div></main>
  }

  const claimedCount = claims.length
  const rows = [...claims].sort((a, b) => {
    const left = a.createdAt && typeof a.createdAt === 'object' && 'toMillis' in a.createdAt ? (a.createdAt as { toMillis: () => number }).toMillis() : 0
    const right = b.createdAt && typeof b.createdAt === 'object' && 'toMillis' in b.createdAt ? (b.createdAt as { toMillis: () => number }).toMillis() : 0
    return left - right
  })

  return (
    <main className="page-shell inner-page detail-page">
      <Link className="back-link" to="/host">← Danh sách lượt lì xì</Link>
      {error && <p className="form-error page-error" role="alert">{error}</p>}
      <section className="event-detail-hero">
        <div className="detail-ornament"><Blossom /></div>
        <div>
          <span className="eyebrow"><i /> LƯỢT LÌ XÌ <i /></span>
          <h1>{event.title}</h1>
          <p>Tạo ngày {dateTime(event.createdAt)}</p>
        </div>
        <span className={`status-pill ${event.status}`}>{event.status === 'open' ? 'Đang nhận lì xì' : 'Đã đóng'}</span>
      </section>

      <section className="share-card">
        <div className="share-heading"><span>✦</span><div><h2>Mời mọi người cùng nhận lộc</h2><p>Chia sẻ đường dẫn này để mọi người chọn bao lì xì.</p></div></div>
        <div className="share-link-row"><input readOnly value={shareLink} aria-label="Đường dẫn lượt lì xì" /><button className="button button-primary" type="button" onClick={() => void copyLink()}>{copied ? 'Đã sao chép!' : 'Sao chép'}</button></div>
        {typeof navigator.share === 'function' && <button className="text-button share-action" type="button" onClick={() => void share()}>Chia sẻ nhanh ↗</button>}
      </section>

      <section className="event-stats">
        <div><span>Đã rút</span><strong>{claimedCount}<small> / {event.envelopes.length}</small></strong></div>
        <div><span>Tổng đã phát</span><strong>{formatMoney(totalPaid)}</strong></div>
        <div><span>Ngân sách</span><strong>{formatMoney(event.budget)}</strong></div>
      </section>

      <section className="results-section">
        <div className="section-heading"><div><h2>Kết quả nhận lộc</h2><p>Danh sách được cập nhật trực tiếp.</p></div><span>{claimedCount} người đã rút</span></div>
        {rows.length ? (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Tên người rút</th><th>Mệnh giá</th><th>Thời gian</th></tr></thead>
              <tbody>{rows.map((claim) => <tr key={claim.index}><td>{claim.name}</td><td>{claim.amount ? formatMoney(claim.amount) : 'Bao rỗng'}</td><td>{dateTime(claim.createdAt)}</td></tr>)}</tbody>
            </table>
          </div>
        ) : <div className="no-results"><span>✿</span><p>Chưa có ai mở bao. Chia sẻ đường dẫn để bắt đầu nhé!</p></div>}
      </section>

      <section className="event-actions">
        <div>
          <button className="button button-outline" type="button" disabled={working} onClick={() => void changeStatus(event.status === 'open' ? 'closed' : 'open')}>
            {event.status === 'open' ? 'Đóng nhận lì xì' : 'Mở lại nhận'}
          </button>
          <span>{event.status === 'open' ? 'Tạm dừng người mới rút bao' : 'Cho phép mọi người tiếp tục rút'}</span>
        </div>
        <button className="button button-danger" type="button" disabled={working} onClick={() => void removeEvent()}>Xóa lượt lì xì</button>
      </section>
    </main>
  )
}
