import { Reflection, Sky, Sun, clamp, useScreenH } from "../components"
import type { Stamp } from "../lib/types"
import { ORDINAL, countByDay, fullStreak, keyOf, objParticle } from "../lib/time"

/** 도장 순간: 도장이 찍힐 때마다 */
export function Moment({ stamp, onWrite, onClose }: { stamp: Stamp; onWrite: () => void; onClose: () => void }) {
  const n = stamp.level
  const H = useScreenH()
  const sc = Math.min(1, (H - 300) / 544)
  const RING_TOP = 150
  return (
    <div className="overlay">
      <Sky style={{ flex: 1, display: "flex", flexDirection: "column", background: "linear-gradient(180deg, var(--sky-top) 0%, var(--sky-mid) 55%, var(--sky-horizon) 100%)" }}>
        <div style={{ position: "relative", height: 560 * sc, flex: "none" }}>
        <div style={{ position: "absolute", left: "50%", top: 0, width: 390, height: 560, marginLeft: -195, transform: `scale(${sc})`, transformOrigin: "top center" }}>
        <div className="sun" style={{ width: 340, height: 340, left: "calc(50% - 170px)", top: 90, filter: "blur(28px)" }} />
        {/* 조명 판 아홉 장을 겹친 링 */}
        <div className="rings" style={{ top: RING_TOP, width: 230, height: 300 }}>
          {Array.from({ length: 9 }, (_, i) => (
            <span key={i} className={i < 9 - n ? "dim" : ""} style={{ top: i * 26, height: 90 }} />
          ))}
        </div>
        <div style={{ position: "absolute", top: RING_TOP + 70, left: 0, right: 0, textAlign: "center", color: "var(--white)" }}>
          <p className="t-display" style={{ fontSize: 110, lineHeight: "116px" }}>
            {n}
          </p>
          <p className="t-body">/ 9</p>
        </div>
        </div>
        </div>

        <div style={{ marginTop: "auto", padding: "0 22px 22px", position: "relative" }}>
          <p className="t-label">도장이 찍혔어요</p>
          <h1 className="t-headline" style={{ marginTop: 8 }}>
            {ORDINAL[n]} 번째 칭찬에
            <br />
            해가 더 떠올랐어요
          </h1>
          <p className="t-caption muted" style={{ marginTop: 10 }}>
            {stamp.text ? `${stamp.text}${objParticle(stamp.text)} 칭찬했어요` : stamp.source === "lamp" ? "조명에서 도장을 찍었어요" : "앱에서 해를 띄웠어요"}
          </p>
          <div style={{ marginTop: 40, display: "grid", gap: 10 }}>
            {stamp.text ? (
              <button className="btn btn-primary" onClick={onClose}>
                확인
              </button>
            ) : (
              <>
                <button className="btn btn-primary" onClick={onWrite}>
                  칭찬 한 줄 남기기
                </button>
                <button className="btn btn-text" style={{ margin: "4px auto 0" }} onClick={onClose}>
                  나중에 남길게요
                </button>
              </>
            )}
          </div>
        </div>
      </Sky>
    </div>
  )
}

/** 해 뜬 순간: 아홉 번째 칭찬 */
export function Sunrise({ stamps, onRecord, onClose }: { stamps: Stamp[]; onRecord: () => void; onClose: () => void }) {
  const streak = fullStreak(stamps)
  const now = new Date()
  const monthFull = [...countByDay(stamps).entries()].filter(([k, c]) => {
    const d = new Date(k + "T00:00:00")
    return c >= 9 && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
  }).length
  const total = stamps.filter((s) => keyOf(s.created_at).slice(0, 7) === keyOf(now.toISOString()).slice(0, 7)).length
  const toNext = streak < 7 ? 7 - streak : streak < 14 ? 14 - streak : 0
  const nextName = streak < 7 ? "오로라 밤" : "노을"
  const H = useScreenH()
  const SKY = clamp(H - 250, 330, 590)
  const HORIZON = Math.round(SKY * 0.85)
  const SUN = Math.round(SKY * 0.44)

  return (
    <div className="overlay" style={{ background: "var(--paper)", overflowY: "auto" }}>
      <Sky style={{ height: SKY, flex: "none" }}>
        <div style={{ position: "absolute", top: 22, left: 22, right: 22 }}>
          <p className="t-label">오늘의 해가 떴어요</p>
          <h1 className="t-headline" style={{ marginTop: 10 }}>
            아홉 번의 칭찬으로
            <br />
            해가 다 떴어요
          </h1>
        </div>
        <Sun size={SUN} cx="50%" horizon={HORIZON} level={9} />
        <div style={{ position: "absolute", left: 0, right: 0, top: HORIZON, bottom: 0, background: "linear-gradient(180deg, var(--sky-haze) 0%, var(--sky-horizon) 100%)" }} />
        <div className="horizon" style={{ top: HORIZON }} />
        <Reflection top={HORIZON + 8} level={9} width={330} gap={Math.max(1, Math.min(5, Math.round((SKY - HORIZON - 14) / 9 - 7)))} />
      </Sky>
      <div className="panel" style={{ flex: 1 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr auto", gap: 12 }}>
          <div>
            <p className="t-headline">{streak}일</p>
            <p className="t-caption muted">이어서 채운 날</p>
          </div>
          <div>
            <p className="t-headline">{monthFull}일</p>
            <p className="t-caption muted">이번 달에 뜬 해</p>
          </div>
          <div style={{ textAlign: "right" }}>
            <p className="t-headline">{total}</p>
            <p className="t-caption muted">이번 달 칭찬</p>
          </div>
        </div>
        <div className="rule" style={{ margin: "16px 0 14px" }} />
        <p className="t-caption">{toNext > 0 ? `${toNext}일 더 이어 채우면 ${nextName} 빛이 열려요` : "모든 빛이 열렸어요"}</p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 20 }}>
          <button className="btn btn-outline" onClick={onRecord}>
            기록 보기
          </button>
          <button className="btn btn-ink" onClick={onClose}>
            확인
          </button>
        </div>
      </div>
    </div>
  )
}
