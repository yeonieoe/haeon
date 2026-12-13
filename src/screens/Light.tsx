import { useState } from "react"
import { Sky, TABBAR, THEMES, clamp, orbGradient, themeOf, useScreenH, type ThemeKey } from "../components"
import type { Lamp } from "../lib/types"

const MODES = ["은은하게", "차례로", "반짝이게"] as const

type Props = {
  lamp: Lamp
  streak: number
  theme: ThemeKey
  setTheme: (t: ThemeKey) => void
  onApply: (brightness: number) => Promise<void>
  onClear: () => Promise<void>
}

export function Light({ lamp, streak, theme, setTheme, onApply, onClear }: Props) {
  const [pct, setPct] = useState(Math.round((lamp.brightness / 255) * 100))
  const [mode, setMode] = useState<(typeof MODES)[number]>("차례로")
  const [busy, setBusy] = useState(false)
  const t = themeOf(theme)
  const H = useScreenH()
  const SKY = clamp(H - TABBAR - 470, 110, 300)
  const SUN = Math.round(SKY * 0.75)

  const apply = async () => {
    setBusy(true)
    await onApply(Math.max(5, Math.round((pct / 100) * 255)))
    setBusy(false)
  }

  return (
    <div className="screen with-tabs">
      <Sky style={{ height: SKY, flex: "none" }}>
        <div className="sun" style={{ width: SUN, height: SUN, left: `calc(50% - ${SUN / 2}px)`, top: SKY - SUN * 0.85, background: orbGradient(t.stops), opacity: 0.35 + (pct / 100) * 0.65 }} />
      </Sky>

      <div className="panel" style={{ flex: 1, display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
          <h1 className="t-headline" style={{ fontSize: 40, lineHeight: "48px" }}>
            {t.name}
          </h1>
          <div style={{ textAlign: "right" }}>
            <p className="t-caption muted">{theme === "sunrise" ? "지금 조명에 켜진 빛" : "앱 화면에 먼저 입혀지는 빛"}</p>
            <p className="t-label">{mode === "차례로" ? "아래 판부터 차례로 켜져요" : mode === "은은하게" ? "판이 은은하게 밝아져요" : "다 켜지면 반짝여요"}</p>
          </div>
        </div>
        <div className="rule" style={{ margin: "16px 0 18px" }} />

        <p className="t-label" style={{ marginBottom: 12 }}>
          빛 고르기
        </p>
        <div className="lights">
          {THEMES.map((th) => {
            const locked = streak < th.need
            return (
              <button key={th.key} disabled={locked} onClick={() => setTheme(th.key)} aria-pressed={theme === th.key}>
                <span className={`light-orb ${theme === th.key ? "on" : ""} ${locked ? "locked" : ""}`} style={{ display: "block", background: orbGradient(th.stops) }} />
                <span className="t-caption" style={{ display: "block", fontWeight: theme === th.key ? 700 : 400, color: theme === th.key ? "var(--ink)" : "var(--muted)" }}>
                  {th.name}
                </span>
                {th.need > 0 && <span className="t-caption muted-2" style={{ display: "block" }}>{th.need}일 연속</span>}
              </button>
            )
          })}
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 24, marginBottom: 12 }}>
          <p className="t-label">밝기</p>
          <p className="t-label">{pct}%</p>
        </div>
        <input className="range" type="range" min={5} max={100} value={pct} onChange={(e) => setPct(Number(e.target.value))} aria-label="밝기" />

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 22 }}>
          <p className="t-label">켜지는 방식</p>
          <div className="textseg">
            {MODES.map((m) => (
              <button key={m} className={mode === m ? "on" : ""} onClick={() => setMode(m)}>
                {m}
              </button>
            ))}
          </div>
        </div>

        <div style={{ marginTop: "auto", paddingTop: 22 }}>
          <button className="btn btn-primary" disabled={busy} onClick={apply}>
            {busy ? "조명에 보내는 중" : "설정하기"}
          </button>
          <button className="btn btn-text" style={{ margin: "14px auto 0", display: "block" }} onClick={() => void onClear()}>
            조명 비우고 새로 시작하기
          </button>
        </div>
      </div>
    </div>
  )
}
