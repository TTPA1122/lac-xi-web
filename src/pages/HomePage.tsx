import { Link } from 'react-router-dom'
import { Blossom, RedEnvelope } from '../components/TetArt'

export function HomePage({ firebaseReady }: { firebaseReady: boolean }) {
  return (
    <main className="home-page page-shell">
      <section className="hero-card">
        <div className="hero-copy">
          <span className="eyebrow"><i /> TẾT BÍNH NGỌ 2026 <i /></span>
          <h1>Trao lộc đầu năm,<br /><em>gửi trọn niềm vui.</em></h1>
          <p>Một chút may mắn, thật nhiều tiếng cười. Cùng nhau mở bao lì xì và đón một năm mới thật rực rỡ nhé!</p>
          <div className="hero-actions">
            <Link className="button button-primary" to="/host">
              Phát lì xì <span aria-hidden="true">↗</span>
            </Link>
            <Link className="button button-outline" to="/quick">
              <span aria-hidden="true">✦</span> Lì xì nhanh
            </Link>
          </div>
          <div className="hero-footnote">
            <span className="sparkle">✧</span>
            <span>Mở bao may mắn, nhận lộc vui xuân</span>
          </div>
        </div>
        <div className="hero-visual">
          <div className="sun-disc" />
          <div className="hero-blossom blossom-one"><Blossom /></div>
          <div className="hero-blossom blossom-two"><Blossom /></div>
          <div className="hero-blossom blossom-three"><Blossom /></div>
          <div className="hero-orbit" />
          <RedEnvelope className="hero-envelope" />
          <div className="hero-year">BÍNH<br />NGỌ</div>
          <div className="gold-dot dot-one" />
          <div className="gold-dot dot-two" />
          <div className="gold-dot dot-three" />
        </div>
      </section>

      {!firebaseReady && (
        <div className="firebase-note">
          <span aria-hidden="true">✧</span>
          Chế độ phát lì xì trực tuyến chưa được thiết lập Firebase. Bạn vẫn có thể chơi Lì xì nhanh!
        </div>
      )}

      <section className="home-features" aria-label="Cách chơi">
        <div><span>01</span><h2>Thiết lập dễ dàng</h2><p>Tự chọn ngân sách và cơ cấu mệnh giá theo ý bạn.</p></div>
        <div><span>02</span><h2>Mở bao bất ngờ</h2><p>Mỗi chiếc bao là một niềm vui, có thể có lộc hoặc lời chúc.</p></div>
        <div><span>03</span><h2>Chia sẻ cùng nhau</h2><p>Gửi đường dẫn để cả nhà cùng tham gia nhận lì xì.</p></div>
      </section>
    </main>
  )
}
