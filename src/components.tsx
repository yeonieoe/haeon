import { createContext, useContext, type CSSProperties, type ReactNode } from "react"

/** 화면(폰 틀) 높이: 작은 화면에서는 하늘과 해를 줄여 한 화면에 맞춰요 */
export const ScreenH = createContext(844)
export const useScreenH = () => useContext(ScreenH)
export const TABBAR = 72
export const clamp = (v: number, lo: number, hi: number) => Math.round(Math.max(lo, Math.min(hi, v)))

export const STAGE = ["", "--stage-1", "--stage-2", "--stage-3", "--stage-4", "--stage-5", "--stage-6", "--stage-7", "--stage-8", "--stage-9"]
export const stageColor = (n: number) => `var(${STAGE[Math.max(1, Math.min(9, n))]})`

/* 빛 테마 (앱의 빛 탭, 디자인 시스템 light/* 그라데이션) */
export const THEMES = [
  { key: "sunrise", name: "해돋이", stops: ["#FFF0C2", "#F07F2A", "#F2A08A"], need: 0 },
  { key: "dawn", name: "벚꽃 새벽", stops: ["#FFF1F4", "#F2A3C0", "#B7B4E8"], need: 0 },
  { key: "noon", name: "맑은 한낮", stops: ["#FFF6C9", "#FFC84E", "#7FC4F0"], need: 0 },
  { key: "aurora", name: "오로라 밤", stops: ["#DFFBF3", "#3BB7A6", "#7A5CD6"], need: 7 },
  { key: "sunset", name: "노을", stops: ["#FFD7B0", "#E8603A", "#8E5BC8"], need: 14 },
] as const
export type ThemeKey = (typeof THEMES)[number]["key"]
export const themeOf = (k: ThemeKey) => THEMES.find((t) => t.key === k) ?? THEMES[0]
export const orbGradient = (stops: readonly string[], fade = true) =>
  `radial-gradient(circle, ${stops[0]} 0%, ${stops[1]} 45%, ${stops[2]} 80%, ${fade ? "transparent" : stops[2]} 100%)`

export function Sky({ children, style, className = "" }: { children?: ReactNode; style?: CSSProperties; className?: string }) {
  return (
    <div className={`sky grain ${className}`} style={style}>
      {children}
    </div>
  )
}

/** 해: level 0~9 에 따라 수평선 위로 떠올라요 */
export function Sun({ size, cx, horizon, level, theme = "sunrise" }: { size: number; cx: string; horizon: number; level: number; theme?: ThemeKey }) {
  const rise = Math.max(0, Math.min(9, level)) / 9
  const top = horizon - size * (0.18 + 0.72 * rise)
  const t = themeOf(theme)
  const bg = theme === "sunrise" ? undefined : orbGradient(t.stops)
  return <div className="sun" style={{ width: size, height: size, left: `calc(${cx} - ${size / 2}px)`, top, background: bg }} />
}

/** 수면 빛 줄: 칭찬 한 번에 한 줄 */
export function Reflection({ top, level, width = 300, gap = 5 }: { top: number; level: number; width?: number; gap?: number }) {
  return (
    <div className="reflection" style={{ top, gap }}>
      {Array.from({ length: 9 }, (_, i) => {
        const n = 9 - i
        const on = n <= level
        return (
          <i
            key={i}
            style={{
              width: width - i * (width / 14),
              background: `linear-gradient(90deg, transparent, ${stageColor(n)} 20%, var(--sun-orange) 50%, ${stageColor(n)} 80%, transparent)`,
              opacity: on ? 0.9 : 0.12,
            }}
          />
        )
      })}
    </div>
  )
}

export function Gauge({ value }: { value: number }) {
  const v = Math.max(0, Math.min(1, value))
  return (
    <span className="gauge" aria-hidden>
      <i style={{ bottom: `calc(${v * 100}% - 1px)` }} />
    </span>
  )
}

export function Metric({ label, value, ratio }: { label: string; value: string; ratio: number }) {
  return (
    <div className="metric">
      <div>
        <p className="t-caption muted">{label}</p>
        <p className="t-headline" style={{ fontSize: 22, lineHeight: "30px", marginTop: 6 }}>
          {value}
        </p>
      </div>
      <Gauge value={ratio} />
    </div>
  )
}

export function Logo({ size = 56, color = "var(--white)" }: { size?: number; color?: string }) {
  return (
    <span className="logo" style={{ fontSize: size, color }}>
      hae<span className="dot">o</span>n
    </span>
  )
}

/* ---------- 아이콘 (탭바) ---------- */
const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const }
export const Icon = {
  today: (
    <svg width="22" height="22" viewBox="0 0 24 24" {...stroke}>
      <path d="M4 20h4L19 9l-4-4L4 16v4Z" />
      <path d="M13.5 6.5l4 4" />
    </svg>
  ),
  record: (
    <svg width="22" height="22" viewBox="0 0 24 24" {...stroke}>
      <rect x="4" y="5" width="16" height="15" rx="3" />
      <path d="M4 10h16M9 3v4M15 3v4M8.5 14h1M11.5 14h1M14.5 14h1M8.5 17h1M11.5 17h1" />
    </svg>
  ),
  light: (
    <svg width="22" height="22" viewBox="0 0 24 24" {...stroke}>
      <path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9L12 3.5Z" />
    </svg>
  ),
  together: (
    <svg width="22" height="22" viewBox="0 0 24 24" {...stroke}>
      <circle cx="8" cy="9" r="3" />
      <circle cx="16" cy="9" r="3" />
      <path d="M3 19c.6-3 2.6-4.5 5-4.5s4.4 1.5 5 4.5M11 19c.6-3 2.6-4.5 5-4.5s4.4 1.5 5 4.5" />
    </svg>
  ),
}
