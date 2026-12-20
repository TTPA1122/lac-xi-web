import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { User } from 'firebase/auth'
import { SetupForm } from '../components/SetupForm'
import { Blossom } from '../components/TetArt'
import { createEvent, EVENT_RETENTION_DAYS, loadEvents, watchClaims, type LuckyEvent } from '../lib/events'
import { hasFirebaseConfig, signInWithGoogle } from '../lib/firebase'
import { expandEnvelopePool, formatMoney, type EnvelopeRow } from '../lib/envelopes'

function createdDate(value: unknown) {
  if (value && typeof value === 'object' && 'toDate' in value) {
    return (value as { toDate: () => Date }).toDate().toLocaleDateString('vi-VN')
  }
  return 'Vừa tạo'
}

export function HostPage({ user, authReady }: { user: User | null; authReady: boolean }) {
  const navigate = useNavigate()
  const configured = hasFirebaseConfig()
  const [events, setEvents] = useState<LuckyEvent[]>([])
  const [claimCounts, setClaimCounts] = useState<Record<string, number>>({})
  const [loadedOwnerId, setLoadedOwnerId] = useState('')
  const loading = Boolean(user && configured && loadedOwnerId !== user.uid)
  const [creating, setCreating] = useState(false)
  const [title, setTitle] = useState('')
  const [error, setError] = useState('')
  const [working, setWorking] = useState(false)

  useEffect(() => {
    if (!user || !configured) return
    let cancelled = false
    const unsubscribes: Array<() => void> = []
    void loadEvents(user.uid)
      .then((records) => {
        if (cancelled) return
        setEvents(records)
        for (const event of records) {
          void watchClaims(event.id, (claims) => {
            setClaimCounts((current) => ({ ...current, [event.id]: claims.length }))
          })
            .then((unsubscribe) => {
              if (cancelled) unsubscribe()
              else unsubscribes.push(unsubscribe)
            })
            .catch((cause) => setError(cause instanceof Error ? cause.message : 'Không thể tải danh sách bao.'))
        }
      })
      .catch((cause) => setError(cause instanceof Error ? cause.message : 'Không thể tải lượt lì xì.'))
      .finally(() => {
        if (!cancelled) setLoadedOwnerId(user.uid)
      })
    return () => {
      cancelled = true
      unsubscribes.forEach((unsubscribe) => unsubscribe())
    }
  }, [user, configured])

  async function startEvent(setup: { budget: number; rows: EnvelopeRow[] }, eventTitle: string) {
    if (!user) return
    setWorking(true)
    setError('')
    try {
      const eventId = await createEvent({
        title: eventTitle,
        budget: setup.budget,
        rows: setup.rows,
        envelopes: expandEnvelopePool(setup.rows),
        user,
      })
      navigate(`/host/${eventId}`)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không thể tạo lượt lì xì.')
    } finally {
      setWorking(false)
    }
  }

  if (!configured) {
    return (
      <main className="page-shell inner-page centered-page">
        <Link className="back-link" to="/">← Trang chủ</Link>
        <div className="empty-state">
          <span className="empty-icon">✧</span>
          <h1>Chưa cấu hình Firebase</h1>
          <p>Hãy thêm thông tin Firebase vào tệp <code>.env</code> để tạo và chia sẻ lượt lì xì.</p>
          <Link className="button button-outline" to="/quick">Chơi Lì xì nhanh</Link>
        </div>
      </main>
    )
  }

  if (!authReady) return <main className="page-shell loading-state">Đang kết nối với mùa xuân...</main>

  if (!user) {
    return (
      <main className="page-shell inner-page centered-page">
        <Link className="back-link" to="/">← Trang chủ</Link>
        <div className="empty-state">
          <div className="google-mark">G</div>
          <h1>Đăng nhập để phát lì xì</h1>
          <p>Dùng tài khoản Google để tạo lượt mới và theo dõi những bao lì xì đã được rút.</p>
          <button className="button button-primary" type="button" onClick={() => void signInWithGoogle().catch((cause) => setError(String(cause)))}>
            <span className="google-letter">G</span> Đăng nhập bằng Google
          </button>
          {error && <p className="form-error" role="alert">{error}</p>}
        </div>
      </main>
    )
  }

  return (
    <main className="page-shell inner-page host-page">
      <Link className="back-link" to="/">← Trang chủ</Link>
      <div className="page-heading compact-heading">
        <span className="eyebrow"><i /> GÓC CỦA NGƯỜI TRAO LỘC <i /></span>
        <h1>{creating ? 'Tạo lượt lì xì mới' : 'Những lượt lì xì của bạn'}</h1>
        <p>{creating ? 'Tạo một mùa xuân nho nhỏ cho gia đình và bạn bè.' : 'Quản lý các lượt lì xì và cùng mọi người đón lộc đầu năm.'}</p>
        {!creating && <p><small>Lượt lì xì sẽ tự động xóa sau {EVENT_RETENTION_DAYS} ngày.</small></p>}
      </div>

      {error && <p className="form-error page-error" role="alert">{error}</p>}

      {creating ? (
        <div className="create-event-wrap">
          <button className="text-button back-to-events" type="button" onClick={() => setCreating(false)}>← Quay lại danh sách</button>
          <SetupForm titleValue={title} onTitleChange={setTitle} onStart={startEvent} buttonText={working ? 'Đang tạo...' : 'Tạo lượt lì xì'} />
        </div>
      ) : (
        <>
          <div className="host-toolbar">
            <span>{events.length} lượt lì xì</span>
            <button className="button button-primary" type="button" onClick={() => setCreating(true)}>
              <span aria-hidden="true">＋</span> Tạo lượt lì xì mới
            </button>
          </div>
          {loading ? <div className="loading-state">Đang tải danh sách...</div> : events.length ? (
            <div className="event-list">
              {events.map((event) => {
                const drawn = claimCounts[event.id] ?? 0
                return (
                  <Link className="event-card" key={event.id} to={`/host/${event.id}`}>
                    <div className="event-card-icon"><Blossom /></div>
                    <div className="event-card-copy">
                      <h2>{event.title}</h2>
                      <p>Tạo ngày {createdDate(event.createdAt)} · {formatMoney(event.budget)}</p>
                    </div>
                    <div className="event-card-status">
                      <span className={`status-pill ${event.status}`}>{event.status === 'open' ? 'Đang mở' : 'Đã đóng'}</span>
                      <span>Đã rút <strong>{drawn}/{event.envelopes.length}</strong></span>
                    </div>
                    <span className="event-chevron" aria-hidden="true">↗</span>
                  </Link>
                )
              })}
            </div>
          ) : (
            <div className="empty-state empty-events">
              <div className="empty-art"><Blossom /></div>
              <h2>Mùa xuân của bạn bắt đầu từ đây</h2>
              <p>Tạo lượt lì xì đầu tiên và gửi đường dẫn cho những người thân yêu.</p>
              <button className="button button-primary" type="button" onClick={() => setCreating(true)}>Tạo lượt lì xì mới</button>
            </div>
          )}
        </>
      )}
    </main>
  )
}
