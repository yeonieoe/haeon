import { createContext, useContext, useId, type CSSProperties, type ReactNode } from "react"

/* ------------------------------------------------------------------
   Figma 앱 화면(390 × 844)을 그대로 옮기는 기본 부품
   - 모든 위치·크기 값은 Figma 프레임 좌표 그대로예요
   - Stage 가 화면 크기에 맞춰 통째로 확대·축소해요
------------------------------------------------------------------- */

export const INK = "#1B2A3A"
export const MUTED = "#5E7488"
export const MUTED2 = "#8A9BAE"
export const LINE = "#C9D6E2"
export const PAPER = "#F4F3F0"
export const ORANGE = "#EF8A4A"
export const BUTTON = "#FF8334"
export const SKY = "linear-gradient(180deg, #A7B2E4 0%, #BCD3EE 50%, #E9DCD6 85%, #F4D7C6 100%)"
export const STAGE_COLORS = ["", "#B7B4E8", "#A9C0EE", "#9FCBEF", "#C9D9EE", "#F6D6C4", "#F8C08E", "#F5A05A", "#F08A3A", "#EF8A4A"]
export const REFLECT = ["#EF8A4A", "#EC7A20", "#EF8A4A", "#F38F32", "#F59A3C", "#F7A648", "#F9B256", "#FBBE66", "#FDCB78"]

/* 폰 틀 크기 (App 에서 재서 내려줘요) */
export const Screen = createContext({ w: 390, h: 844, top: 0 })
export const useScreen = () => useContext(Screen)
export const TAB_H = 84

/* ---------- 빛 테마 (디자인 시스템 light/*) ---------- */
export const THEMES = [
  { key: "sunrise", name: "해돋이", stops: ["#FFF0C2", "#F07F2A", "#F2A08A"], need: 0 },
  { key: "dawn", name: "벚꽃 새벽", stops: ["#FFF1F4", "#F2A3C0", "#B7B4E8"], need: 0 },
  { key: "noon", name: "맑은 한낮", stops: ["#FFF6C9", "#FFC84E", "#7FC4F0"], need: 0 },
  { key: "aurora", name: "오로라 밤", stops: ["#DFFBF3", "#3BB7A6", "#7A5CD6"], need: 7 },
  { key: "sunset", name: "노을", stops: ["#FFD7B0", "#E8603A", "#8E5BC8"], need: 14 },
] as const
export type ThemeKey = (typeof THEMES)[number]["key"]
export const themeOf = (k: ThemeKey) => THEMES.find((t) => t.key === k) ?? THEMES[0]

/* 해 그라데이션 (sun/rise) 과 테마별 해 */
export type Stop = [number, string, number?]
export const SUN_RISE: Stop[] = [[0, "#FFF0C2"], [0.28, "#FFC04A"], [0.55, "#F07F2A", 0.95], [0.8, "#F2A08A", 0.4], [1, "#F2A08A", 0]]
export const SUN_GOLDEN: Stop[] = [[0, "#FFF7DC"], [0.3, "#FFC84E"], [0.6, "#F08A2E", 0.9], [0.82, "#F2A08A", 0.35], [1, "#F2A08A", 0]]
export const sunStops = (k: ThemeKey): Stop[] => {
  if (k === "sunrise") return SUN_RISE
  const s = themeOf(k).stops
  return [[0, s[0]], [0.3, s[0]], [0.55, s[1], 0.95], [0.8, s[2], 0.4], [1, s[2], 0]]
}
export const swatchStops = (s: readonly string[]): Stop[] => [[0, s[0]], [0.45, s[1], 0.9], [0.8, s[2], 0.35], [1, s[2], 0]]

/* ---------- 노이즈 + 블러 (Figma 의 Layer blur + Noise 효과) ---------- */
const NOISE_TABLE = Array.from({ length: 100 }, (_, i) => (i >= 7 && i <= 42 ? 1 : 0)).join(" ")
const useSafeId = () => useId().replace(/[^a-zA-Z0-9]/g, "")

function GlowDefs({ id, stops, cx, cy, r, blur, noise }: { id: string; stops: Stop[]; cx: number; cy: number; r: number; blur: number; noise: number }) {
  return (
    <defs>
      <radialGradient id={`g${id}`} cx={cx} cy={cy} r={r} gradientUnits="userSpaceOnUse">
        {stops.map(([o, c, a], i) => (
          <stop key={i} offset={o} stopColor={c} stopOpacity={a ?? 1} />
        ))}
      </radialGradient>
      <filter id={`f${id}`} x={cx - r - blur * 3} y={cy - r - blur * 3} width={2 * r + blur * 6} height={2 * r + blur * 6} filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
        <feGaussianBlur in="SourceGraphic" stdDeviation={blur} result="b" />
        {noise > 0 && (
          <>
            <feTurbulence type="fractalNoise" baseFrequency="1.6667" numOctaves={3} seed={0} stitchTiles="stitch" result="n" />
            <feColorMatrix in="n" type="luminanceToAlpha" result="na" />
            <feComponentTransfer in="na" result="nc">
              <feFuncA type="discrete" tableValues={NOISE_TABLE} />
            </feComponentTransfer>
            <feComposite operator="in" in="nc" in2="b" result="nb" />
            <feFlood floodColor={`rgba(0,0,0,${noise})`} result="fl" />
            <feComposite operator="in" in="fl" in2="nb" result="col" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="col" />
            </feMerge>
          </>
        )}
      </filter>
    </defs>
  )
}

/** 하나의 빛 덩어리. (cx, cy) 는 svg 영역 안 좌표 */
export function Glow({ x = 0, y = 0, w, h, cx, cy, r, stops, blur, noise = 0.14, style }: { x?: number; y?: number; w: number; h: number; cx: number; cy: number; r: number; stops: Stop[]; blur: number; noise?: number; style?: CSSProperties }) {
  const id = useSafeId()
  const b = useContext(Bleed)
  const e = full(x, w) ? b : 0
  return (
    <svg width={w + 2 * e} height={h} viewBox={`${-e} 0 ${w + 2 * e} ${h}`} style={{ position: "absolute", left: x - e, top: y, overflow: "hidden", pointerEvents: "none", ...style }} aria-hidden>
      <GlowDefs id={id} stops={stops} cx={cx} cy={cy} r={r} blur={blur} noise={noise} />
      <circle cx={cx} cy={cy} r={r} fill={`url(#g${id})`} filter={`url(#f${id})`} />
    </svg>
  )
}

/** 작은 빛 방울 (달력, 목록, 빛 고르기) */
export function Orb({ cx, cy, r, stops, blur, noise = 0, style }: { cx: number; cy: number; r: number; stops: Stop[]; blur: number; noise?: number; style?: CSSProperties }) {
  const pad = blur * 3 + 2
  const s = 2 * (r + pad)
  return <Glow x={cx - s / 2} y={cy - s / 2} w={s} h={s} cx={s / 2} cy={s / 2} r={r} stops={stops} blur={blur} noise={noise} style={{ overflow: "visible", ...style }} />
}

/* ---------- 글자 ---------- */
const W = { 400: 400, 500: 500, 600: 600, 700: 700, 900: 900 } as const
type TextProps = {
  x?: number
  y: number
  r?: number // 오른쪽 기준 (아트보드 오른쪽에서 떨어진 거리)
  cx?: number // 가운데 기준
  size: number
  weight?: keyof typeof W
  color?: string
  lh?: number | string
  maxW?: number
  children: ReactNode
  style?: CSSProperties
}
export function T({ x, y, r, cx, size, weight = 400, color = INK, lh = "normal", maxW, children, style }: TextProps) {
  const base: CSSProperties = {
    position: "absolute",
    top: y,
    fontSize: size,
    fontWeight: W[weight],
    color,
    lineHeight: typeof lh === "number" ? `${lh}px` : lh,
    whiteSpace: "nowrap",
    letterSpacing: 0,
    ...style,
  }
  const half = (maxW ?? 400) / 2
  if (cx !== undefined) Object.assign(base, { left: cx - half, width: half * 2, textAlign: "center" })
  else if (r !== undefined) Object.assign(base, { right: r, textAlign: "right" })
  else Object.assign(base, { left: x })
  if (maxW) Object.assign(base, { maxWidth: maxW, overflow: "hidden", textOverflow: "ellipsis" })
  return <p style={base}>{children}</p>
}

/** 화면이 디자인보다 납작해서 옆이 남을 때, 가로 전체 요소를 양옆으로 늘리는 폭 (아트보드 단위) */
export const Bleed = createContext(0)
const full = (x: number, w: number) => x <= 0 && x + w >= 390

export const Rect = ({ x, y, w, h, bg, style }: { x: number; y: number; w: number; h: number; bg: string; style?: CSSProperties }) => {
  const b = useContext(Bleed)
  const e = full(x, w) ? b : 0
  return <div style={{ position: "absolute", left: x - e, top: y, width: w + 2 * e, height: h, background: bg, ...style }} />
}
export const Horizon = ({ y, a = 0.6 }: { y: number; a?: number }) => <Rect x={0} y={y} w={390} h={1.2} bg={`rgba(27,42,58,${a})`} />

/* ---------- 버튼 · 칩 · 세그먼트 · 게이지 ---------- */
export function Btn({ x = 22, y, w = 346, kind = "primary", children, onClick, disabled }: { x?: number; y: number; w?: number; kind?: "primary" | "ink" | "line"; children: ReactNode; onClick?: () => void; disabled?: boolean }) {
  const bg = kind === "primary" ? BUTTON : kind === "ink" ? INK : "transparent"
  return (
    <button
      className="press"
      onClick={onClick}
      disabled={disabled}
      style={{
        position: "absolute", left: x, top: y, width: w, height: 56, borderRadius: 28, background: bg,
        border: kind === "line" ? `1.2px solid ${INK}` : "none",
        color: kind === "line" ? INK : "#FFFFFF", fontSize: 16, fontWeight: 600, opacity: disabled ? 0.5 : 1,
      }}
    >
      {children}
    </button>
  )
}

export function Chip({ x, y, on, children, onClick }: { x: number; y: number; on: boolean; children: ReactNode; onClick: () => void }) {
  return (
    <button
      className="press"
      onClick={onClick}
      style={{
        position: "absolute", left: x, top: y, minWidth: 60, height: 36, padding: "0 12px", borderRadius: 18,
        background: on ? INK : "transparent", border: on ? "none" : `1.2px solid ${LINE}`,
        color: on ? "#FFFFFF" : INK, fontSize: 14, fontWeight: on ? 600 : 400, whiteSpace: "nowrap",
      }}
    >
      {children}
    </button>
  )
}

export function Segmented<K extends string>({ items, value, onChange }: { items: [K, string][]; value: K; onChange: (k: K) => void }) {
  return (
    <div role="tablist" style={{ position: "absolute", right: 22, top: 46, display: "flex", gap: 2, padding: 3, borderRadius: 20, background: "rgba(255,255,255,0.7)", border: `1px solid ${LINE}` }}>
      {items.map(([k, label]) => (
        <button
          key={k}
          role="tab"
          aria-selected={value === k}
          onClick={() => onChange(k)}
          style={{ padding: "7px 16px", borderRadius: 17, background: value === k ? INK : "transparent", color: value === k ? "#FFFFFF" : MUTED, fontSize: 13, fontWeight: value === k ? 700 : 500 }}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

/** Metric + Gauge 의 게이지 (14 × 44). ratio 1 이면 눈금이 맨 위 */
export function Gauge({ x, y, ratio }: { x: number; y: number; ratio: number }) {
  const v = Math.max(0, Math.min(1, ratio))
  return (
    <div style={{ position: "absolute", left: x, top: y, width: 14, height: 44 }} aria-hidden>
      <div style={{ position: "absolute", left: 4, top: 0, width: 6, height: 44, borderRadius: 3, background: "linear-gradient(180deg, #EF8A4A 0%, #F6D6C4 50%, #A7B2E4 100%)" }} />
      <div style={{ position: "absolute", left: 0, top: 44 * (1 - v) - 0.75, width: 14, height: 1.5, background: INK }} />
    </div>
  )
}

/* ---------- 수면 빛 줄 ---------- */
export function Reflections({ top, gap, level, emptyLines = true }: { top: number; gap: number; level: number; emptyLines?: boolean }) {
  return (
    <>
      {Array.from({ length: 9 }, (_, i) => {
        const w = 300 - 24 * i
        const x = (390 - w) / 2
        if (i < level)
          return <Rect key={i} x={x} y={top + gap * i} w={w} h={7} bg={`linear-gradient(90deg, ${REFLECT[i]}00 0%, ${REFLECT[i]} 50%, ${REFLECT[i]}00 100%)`} style={{ borderRadius: 3.5 }} />
        return emptyLines ? <Rect key={i} x={x + 12} y={top + gap * i + 3} w={w - 24} h={1.2} bg="rgba(255,255,255,0.7)" /> : null
      })}
    </>
  )
}

/* ---------- 화면 틀: 디자인 좌표 그대로, 화면에 맞춰 확대·축소 ---------- */
type StageProps = {
  /** 아트보드 높이 (탭바 위까지). 탭이 있으면 760, 없으면 844 */
  height: number
  tabs?: boolean
  /** 화면 폭을 넘는 긴 화면(달력, 모음)은 세로로 스크롤 */
  scroll?: boolean
  /** 아트보드 바깥(양옆·아래)으로 이어 칠할 배경 */
  bands?: { top: number; height: number; bg: string }[]
  bg?: string
  children: ReactNode
}
export function Stage({ height, tabs, scroll, bands = [], bg = PAPER, children }: StageProps) {
  const { w, h, top: safeTop } = useScreen()
  const sw = Math.min(w / 390, 1.25)
  const tabH = tabs ? TAB_H * sw : 0
  // 다이내믹 아일랜드 폰은 상태바가 디자인(44)보다 길어서 그만큼 내려요
  const top = Math.max(0, safeTop - 47)
  // 스크롤 화면은 가로 폭에, 나머지는 한 화면에 다 들어오게 맞춰요.
  // 폰이 디자인보다 납작해서 옆이 남으면 하늘·해·수평선을 양옆 끝까지 늘려요.
  const s = scroll ? sw : Math.min(sw, (h - tabH - top) / height)
  const fits = true
  const left = (w - 390 * s) / 2
  const bleed = Math.max(0, left / s)
  return (
    <div className="stage" style={{ position: "absolute", inset: 0, bottom: tabH, overflowY: scroll || !fits ? "auto" : "hidden", overflowX: "hidden", background: bg }}>
      <div style={{ position: "relative", height: height * s + top, minHeight: "100%" }}>
        {bands.map((b, i) => (
          <div key={i} style={{ position: "absolute", left: 0, right: 0, top: b.top === 0 ? 0 : top + b.top * s, height: b.height * s + (b.top === 0 ? top : 0), background: b.bg }} />
        ))}
        <div style={{ position: "absolute", left, top, width: 390, height, transform: `scale(${s})`, transformOrigin: "top left" }}>
          <Bleed.Provider value={bleed}>{children}</Bleed.Provider>
        </div>
      </div>
    </div>
  )
}

/* ---------- 탭바 (Figma Tab bar 컴포넌트) ---------- */
export type Tab = "today" | "record" | "light" | "together"
const TABS: [Tab, string][] = [
  ["today", "오늘"],
  ["record", "기록"],
  ["light", "빛"],
  ["together", "함께"],
]
export function TabBar({ tab, onTab }: { tab: Tab; onTab: (t: Tab) => void }) {
  const { w } = useScreen()
  const sw = Math.min(w / 390, 1.25)
  return (
    <nav aria-label="메뉴" style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: TAB_H * sw, background: PAPER, borderTop: `1px solid ${LINE}`, zIndex: 10 }}>
      <div style={{ display: "flex", width: 390, height: TAB_H, paddingTop: 8, paddingBottom: 30, transform: `scale(${sw})`, transformOrigin: "top left", marginLeft: (w - 390 * sw) / 2 }}>
        {TABS.map(([k, label]) => {
          const on = tab === k
          return (
            <button key={k} onClick={() => onTab(k)} aria-current={on ? "page" : undefined} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 4, color: on ? INK : MUTED2 }}>
              {ICONS[k]}
              <span style={{ fontSize: 11, fontWeight: on ? 700 : 400 }}>{label}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}

/* Iconex Broken 아이콘 (Figma 에서 그대로) */
const sp = { strokeWidth: 1.5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, stroke: "currentColor" }
const ICONS: Record<Tab, ReactNode> = {
  today: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path fill="currentColor" d="M13.5135 3.80627C14.587 2.73135 16.3277 2.72996 17.4011 3.80334L19.8943 6.29651C20.9583 7.36091 20.9681 9.08504 19.9168 10.1637L10.6853 19.6354C9.97926 20.3597 9.01053 20.7682 7.99978 20.7682H5.07009C3.8884 20.7681 2.94544 19.7837 2.9949 18.6022L3.05251 17.2164L3.11111 15.8317L3.1199 15.6149C3.15952 14.6756 3.55047 13.785 4.21462 13.1198L6.27322 11.0582C6.56601 10.7652 7.04104 10.7645 7.33376 11.0573C7.62607 11.3499 7.62592 11.8246 7.33376 12.1178L5.27517 14.1793C4.87653 14.5786 4.64263 15.1137 4.61892 15.6774L4.60915 15.8932L4.55056 17.278L4.49294 18.6637C4.47931 18.9929 4.74185 19.267 5.07107 19.2672L8.00076 19.2682C8.60732 19.2682 9.18937 19.0222 9.61306 18.5875L16.1433 11.8854L14.3552 10.0983C14.0626 9.80552 14.0634 9.3307 14.3562 9.03772C14.6492 8.74475 15.124 8.74405 15.4168 9.03674L17.1912 10.8112L18.8435 9.11584C19.3212 8.6256 19.3172 7.84281 18.8338 7.35901L16.3406 4.86584C15.8527 4.37794 15.062 4.37832 14.574 4.86682L10.2176 9.22913C9.92482 9.52203 9.4507 9.52258 9.15798 9.2301C8.8652 8.93732 8.8652 8.46181 9.15798 8.16858L13.5135 3.80627ZM20.5144 19.1949C20.9285 19.1949 21.2644 19.5306 21.2644 19.9449C21.2644 20.3593 20.9285 20.6949 20.5144 20.6949H14.3933C13.9793 20.6949 13.6434 20.3593 13.6433 19.9449C13.6433 19.5306 13.9793 19.1949 14.3933 19.1949H20.5144Z" />
    </svg>
  ),
  record: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path fill="currentColor" d="M4.85865 5.63736C5.13775 5.33129 5.11589 4.85692 4.80983 4.57782C4.50376 4.29872 4.02939 4.32058 3.75029 4.62665L4.30447 5.132L4.85865 5.63736ZM8 3.5V4.25H16V3.5V2.75H8V3.5ZM21 8.5H20.25V16.5H21H21.75V8.5H21ZM16 21.5V20.75H8V21.5V22.25H16V21.5ZM3 16.5H3.75V8.5H3H2.25V16.5H3ZM8 21.5V20.75C5.65279 20.75 3.75 18.8472 3.75 16.5H3H2.25C2.25 19.6756 4.82436 22.25 8 22.25V21.5ZM21 16.5H20.25C20.25 18.8472 18.3472 20.75 16 20.75V21.5V22.25C19.1756 22.25 21.75 19.6756 21.75 16.5H21ZM16 3.5V4.25C18.3472 4.25 20.25 6.15279 20.25 8.5H21H21.75C21.75 5.32436 19.1756 2.75 16 2.75V3.5ZM4.30447 5.132L3.75029 4.62665C2.81891 5.64802 2.25 7.00844 2.25 8.5H3H3.75C3.75 7.39678 4.16936 6.39325 4.85865 5.63736L4.30447 5.132Z" />
      <path {...sp} d="M6 8.5H21M16.5 2L16.5 5M7.5 2L7.5 5M6.5 12.5H7.5M11.5 12.5H12.5M16.5 12.5H17.5M6.5 16.5H7.5M11.5 16.5H12.5M16.5 16.5H17.5" />
    </svg>
  ),
  light: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path {...sp} strokeLinejoin={undefined} d="M13.5001 3.5L13.0275 2.71236C12.5617 1.93617 11.4371 1.93543 10.9703 2.71101L8.6414 6.58087C8.47384 6.85928 8.20055 7.05784 7.88398 7.13116L3.48096 8.15091C2.59978 8.35499 2.25259 9.42356 2.84552 10.1066L5.80824 13.5196C6.02125 13.765 6.12564 14.0863 6.09755 14.41L5.98972 15.6525M15.1682 6.2644L15.3586 6.58087C15.5262 6.85928 15.7995 7.05784 16.116 7.13116L20.5191 8.15091C21.4002 8.35499 21.7474 9.42356 21.1545 10.1066L18.1918 13.5196C17.9788 13.765 17.8744 14.0863 17.9025 14.41L18.2932 18.9127C18.3714 19.8138 17.4625 20.4742 16.6296 20.1214L12.4681 18.3583C12.1689 18.2316 11.8311 18.2316 11.5319 18.3583L7.15078 20.2144C6.41756 20.525 5.61731 19.9436 5.68616 19.1503L5.7241 18.713" />
    </svg>
  ),
  together: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path {...sp} d="M8.80849 8.40426C8.80849 10.2844 10.3326 11.8085 12.2127 11.8085C14.0929 11.8085 15.617 10.2844 15.617 8.40426C15.617 6.52414 14.0929 5 12.2127 5" />
      <path {...sp} strokeLinecap={undefined} d="M15.9412 19.5753L16.2747 19.6229C17.2751 19.7659 18.1702 18.9896 18.1702 17.979V16.8594C18.1702 16.1272 17.7099 15.474 17.0203 15.2277C13.9114 14.1174 10.5141 14.1174 7.40517 15.2277C6.71561 15.474 6.25531 16.1272 6.25531 16.8594V17.979C6.25531 18.9896 7.15038 19.7659 8.15081 19.6229L8.48436 19.5753C10.9574 19.222 13.4681 19.222 15.9412 19.5753Z" />
      <path {...sp} d="M17.3192 11.9026C18.7964 11.9026 19.9939 10.7051 19.9939 9.22787C19.9939 7.75064 18.7964 6.5531 17.3192 6.5531M20.2486 18.0051L20.5107 18.0425C21.2967 18.1548 22 17.5448 22 16.7508V15.8711C22 15.2958 21.6383 14.7826 21.0965 14.5891C20.5561 14.3961 20.0045 14.2458 19.4468 14.1382M6.68085 11.9026C5.20361 11.9026 4.00607 10.7051 4.00607 9.22787C4.00607 7.75064 5.20361 6.5531 6.68085 6.5531M3.7514 18.0051L3.48932 18.0425C2.70327 18.1548 2 17.5448 2 16.7508V15.8711C2 15.2958 2.36167 14.7826 2.90347 14.5891C3.44392 14.3961 3.99546 14.2458 4.55319 14.1382" />
    </svg>
  ),
}

/* ---------- 로고 (Logo B · 해가 지나는 길) ---------- */
export function Logo({ size = 61.8, color = "#FFFFFF" }: { size?: number; color?: string }) {
  const k = size / 61.797
  return (
    <span style={{ position: "relative", display: "inline-block", width: 191 * k, height: 74 * k, color }} aria-label="haeon">
      <span style={{ position: "absolute", left: 0, top: 0, fontSize: size, fontWeight: 900, lineHeight: "normal", letterSpacing: 0 }}>hae</span>
      <svg width={33.68 * k} height={33.68 * k} viewBox="0 0 34 34" style={{ position: "absolute", left: 112.5 * k, top: 25.9 * k }} aria-hidden>
        <path fill={color} d="M32.9981 12.0986C34.0514 15.6883 33.8793 19.5265 32.5091 23.0075C31.1388 26.4886 28.6485 29.4142 25.431 31.3228C22.2134 33.2314 18.452 34.0143 14.7402 33.5479C11.0283 33.0815 7.57751 31.3924 4.93222 28.7471C2.28693 26.1018 0.597798 22.6509 0.131389 18.9391C-0.335021 15.2273 0.447844 11.4659 2.35645 8.24834C4.26505 5.03082 7.19071 2.54046 10.6717 1.17023C14.1528 -0.200002 17.991 -0.372072 21.5807 0.681169L19.0579 9.27926C17.3783 8.78646 15.5825 8.86697 13.9537 9.50808C12.325 10.1492 10.9561 11.3144 10.0631 12.8199C9.17009 14.3253 8.80379 16.0852 9.02202 17.822C9.24025 19.5587 10.0306 21.1733 11.2683 22.411C12.506 23.6487 14.1206 24.439 15.8573 24.6573C17.594 24.8755 19.354 24.5092 20.8594 23.6162C22.3649 22.7232 23.5301 21.3543 24.1712 19.7255C24.8123 18.0968 24.8928 16.3009 24.4 14.6214L32.9981 12.0986Z" />
      </svg>
      <span style={{ position: "absolute", left: 125.6 * k, top: 19.7 * k, width: 22.65 * k, height: 22.16 * k, borderRadius: "50%", background: BUTTON }} />
      <span style={{ position: "absolute", left: 148.3 * k, top: 0, fontSize: size, fontWeight: 900, lineHeight: "normal", letterSpacing: 0 }}>n</span>
    </span>
  )
}
