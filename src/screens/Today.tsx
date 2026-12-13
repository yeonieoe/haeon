import { Metric, Reflection, Sky, Sun, TABBAR, clamp, useScreenH, type ThemeKey } from "../components"
import type { Lamp, Stamp } from "../lib/types"
import { clock, fullStreak, keyOf, dayKey, longDate, partOfDay } from "../lib/time"

type Props = {
  lamp: Lamp
  stamps: Stamp[]
  connected: boolean
  live: boolean
  theme: ThemeKey
  onRaise: () => void
  onSunrise: () => void
}

export function Today({ lamp, stamps, connected, live, theme, onRaise, onSunrise }: Props) {
  const today = dayKey(new Date())
  const todays = stamps.filter((s) => keyOf(s.created_at) === today)
  const last = todays[0]
  const level = lamp.level
  const streak = fullStreak(stamps)
  const left = Math.max(0, 9 - level)
  const H = useScreenH()
  const compact = H < 760
  const SKY = clamp(H - TABBAR - (compact ? 360 : 400), 170, 340)
  const HORIZON = Math.round(SKY * 0.7)
  const SUN = Math.round(SKY * 0.65)

  return (
    <div className="screen with-tabs">
      <Sky style={{ height: SKY, flex: "none" }}>
        <div style={{ position: "absolute", top: 22, left: 22, right: 22, display: "flex", justifyContent: "space-between", zIndex: 2 }}>
          <p className="t-label">{longDate(new Date())}</p>
          <p className={`t-caption status ${connected ? "on" : ""}`} style={{ color: "var(--ink)" }}>
            {!live ? "미리보기" : connected ? "조명과 이어져 있어요" : "조명을 기다리고 있어요"}
          </p>
        </div>
        <Sun size={SUN} cx="50%" horizon={HORIZON} level={level} theme={theme} />
        <div style={{ position: "absolute", left: 0, right: 0, top: HORIZON, bottom: 0, background: "linear-gradient(180deg, var(--sky-haze) 0%, var(--sky-horizon) 100%)" }} />
        <div className="horizon" style={{ top: HORIZON }} />
        <Reflection top={HORIZON + 8} level={level} width={300} gap={Math.max(2, Math.min(5, Math.round((SKY - HORIZON - 14) / 9 - 7)))} />
      </Sky>

      <div className="panel" style={{ flex: 1, display: "flex", flexDirection: "column", paddingTop: compact ? 16 : 24, paddingBottom: compact ? 16 : 24 }}>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <p className="t-label">오늘의 해</p>
          <p className="t-label orange">{partOfDay()}</p>
        </div>

        <div style={{ display: "flex", alignItems: "flex-end", gap: 12, marginTop: 4 }}>
          <p className="t-display" style={compact ? { fontSize: 72, lineHeight: "80px" } : undefined} aria-label={`${level}칸`}>
            {level}
          </p>
          <p className="t-headline muted" style={{ fontWeight: 400, fontSize: 22, marginBottom: 18 }}>
            / 9
          </p>
          <div style={{ marginLeft: "auto", marginBottom: 20, textAlign: "left", maxWidth: 170 }}>
            <p className="t-title">{last?.text || (last ? "칭찬 한 줄을 남겨 주세요" : "첫 도장을 기다려요")}</p>
            <p className="t-caption muted">{last ? `${clock(last.created_at)}에 쌓았어요` : "조명 위 도장을 꾹 눌러요"}</p>
          </div>
        </div>

        <div className="rule" style={{ margin: compact ? "4px 0 12px" : "8px 0 18px" }} />

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 32 }}>
          <Metric label="해가 다 뜨기까지" value={left === 0 ? "다 떴어요" : `칭찬 ${left}번`} ratio={level / 9} />
          <Metric label="이어서 채운 날" value={streak > 0 ? `${streak}일째` : "오늘 첫날"} ratio={Math.min(1, streak / 7)} />
        </div>

        <div style={{ marginTop: "auto", paddingTop: compact ? 16 : 24 }}>
          {level >= 9 ? (
            <button className="btn btn-primary" onClick={onSunrise}>
              오늘 뜬 해 보기
            </button>
          ) : (
            <button className="btn btn-primary" onClick={onRaise}>
              해 띄우기
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
