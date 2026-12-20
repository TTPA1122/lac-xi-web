import { useEffect, useState } from 'react'
import { HashRouter, Link, Route, Routes, useLocation } from 'react-router-dom'
import type { User } from 'firebase/auth'
import { EventDetailPage } from './pages/EventDetailPage'
import { DrawPage } from './pages/DrawPage'
import { HomePage } from './pages/HomePage'
import { HostPage } from './pages/HostPage'
import { QuickPage } from './pages/QuickPage'
import { hasFirebaseConfig, signInWithGoogle, signOutUser, watchAuth } from './lib/firebase'
import { isMusicEnabled, setMusicEnabled } from './lib/audio'
import './App.css'

type AuthState = {
  user: User | null
  ready: boolean
}

function Header({ user, ready }: AuthState) {
  const [musicOn, setMusicOn] = useState(() => isMusicEnabled())
  const configured = hasFirebaseConfig()

  useEffect(() => {
    if (!isMusicEnabled()) return
    const resumeMusic = () => {
      window.removeEventListener('pointerdown', resumeMusic)
      window.removeEventListener('keydown', resumeMusic)
      if (isMusicEnabled()) setMusicEnabled(true)
    }
    window.addEventListener('pointerdown', resumeMusic)
    window.addEventListener('keydown', resumeMusic)
    return () => {
      window.removeEventListener('pointerdown', resumeMusic)
      window.removeEventListener('keydown', resumeMusic)
    }
  }, [])

  function toggleMusic() {
    const next = !musicOn
    setMusicOn(next)
    setMusicEnabled(next)
  }

  return (
    <header className="site-header">
      <div className="header-inner">
        <Link className="brand" to="/" aria-label="Lắc Xì - Trang chủ">
          <span className="brand-mark"><span>Lộc</span></span>
          <span>Lắc Xì<small>Tết Bính Ngọ 2026</small></span>
        </Link>
        <div className="header-tools">
          <button className={`music-toggle${musicOn ? ' is-on' : ''}`} onClick={toggleMusic} type="button" aria-label={musicOn ? 'Tắt nhạc' : 'Bật nhạc'}>
            <span className="music-icon" aria-hidden="true">{musicOn ? '♫' : '♪'}</span>
            <span className="music-label">{musicOn ? 'Nhạc đang bật' : 'Bật nhạc'}</span>
          </button>
          <span className="header-divider" />
          {user ? (
            <div className="account-state">
              {user.photoURL ? <img src={user.photoURL} alt="" /> : <span className="user-initial">{(user.displayName ?? user.email ?? 'B').charAt(0).toUpperCase()}</span>}
              <span className="account-name">{user.displayName ?? user.email}</span>
              <button className="logout-button" type="button" onClick={() => void signOutUser()}>Đăng xuất</button>
            </div>
          ) : (
            <button
              className="login-button"
              type="button"
              disabled={!configured || (!ready && !window.location.hash.includes('/quick'))}
              onClick={() => void signInWithGoogle()}
              title={configured ? 'Đăng nhập bằng Google' : 'Chưa cấu hình Firebase'}
            >
              <span aria-hidden="true">↗</span> {configured ? 'Đăng nhập' : 'Chưa đăng nhập'}
            </button>
          )}
        </div>
      </div>
    </header>
  )
}

function RoutedApp() {
  const location = useLocation()
  const configured = hasFirebaseConfig()
  const [auth, setAuth] = useState<AuthState>({ user: null, ready: false })

  useEffect(() => {
    if (!configured || location.pathname === '/quick') return
    let active = true
    let unsubscribe: (() => void) | undefined
    void watchAuth((user) => {
      if (active) setAuth({ user, ready: true })
    })
      .then((stop) => {
        if (active) unsubscribe = stop
        else stop()
      })
      .catch(() => {
        if (active) setAuth({ user: null, ready: true })
      })
    return () => {
      active = false
      unsubscribe?.()
    }
  }, [configured, location.pathname])

  const routeAuth = !configured || location.pathname === '/quick'
    ? { user: null, ready: true }
    : auth

  return (
    <div className="app-shell">
      <Header {...routeAuth} />
      <Routes>
        <Route path="/" element={<HomePage firebaseReady={configured} />} />
        <Route path="/quick" element={<QuickPage />} />
        <Route path="/host" element={<HostPage user={routeAuth.user} authReady={routeAuth.ready} />} />
        <Route path="/host/:eventId" element={<EventDetailPage user={routeAuth.user} />} />
        <Route path="/draw/:eventId" element={<DrawPage user={routeAuth.user} authReady={routeAuth.ready} />} />
        <Route path="*" element={<HomePage firebaseReady={configured} />} />
      </Routes>
      <footer className="site-footer"><span>✿</span> Chúc mừng năm mới, vạn sự như ý <span>✿</span></footer>
    </div>
  )
}

export default function App() {
  return (
    <HashRouter>
      <RoutedApp />
    </HashRouter>
  )
}
