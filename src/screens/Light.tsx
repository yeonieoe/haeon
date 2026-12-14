import { useState } from "react"
import { Btn, Glow, Horizon, INK, LINE, MUTED, Orb, Rect, SKY, Stage, T, THEMES, sunStops, swatchStops, themeOf, type ThemeKey } from "../components"
import type { Lamp } from "../lib/types"

const MODES = [
  ["은은하게", 160, "판이 은은하게 밝아져요"],
  ["차례로", 223, "아래 판부터 차례로 켜져요"],
  ["반짝이게", 275, "다 켜지면 반짝여요"],
] as const
const SW_X = [22, 96.8, 166, 235.2, 304.4]

type Props = {
  lamp: Lamp
  streak: number
  theme: ThemeKey
  setTheme: (t: ThemeKey) => void
  onApply: (brightness: number) => Promise<void>
  onClear: () => Promise<void>
}

/** v15-08 빛 (조명 제어) */
export function Light({ lamp, streak, theme, setTheme, onApply, onClear }: Props) {
  const [pct, setPct] = useState(Math.min(100, Math.round((lamp.brightness / 150) * 100)))
  const [mode, setMode] = useState<(typeof MODES)[number][0]>("차례로")
  const [busy, setBusy] = useState(false)
  const t = themeOf(theme)
  const fillW = (346 * pct) / 100

  const apply = async () => {
    setBusy(true)
    // USB 전원이라 조명 밝기는 150 까지만 써요 (100% = 150)
    await onApply(Math.max(5, Math.round((pct / 100) * 150)))
    setBusy(false)
  }

  const onTrack = (clientX: number, el: HTMLElement) => {
    const r = el.getBoundingClientRect()
    setPct(Math.round(Math.max(5, Math.min(100, ((clientX - r.left) / r.width) * 100))))
  }

  return (
    <Stage height={760} tabs bands={[{ top: 0, height: 311, bg: SKY }]}>
      <Rect x={0} y={0} w={390} h={311} bg={SKY} />
      <Glow w={390} h={310} cx={195} cy={182} r={130} blur={7} stops={sunStops(theme)} style={{ opacity: 0.45 + (pct / 100) * 0.55 }} />
      <Horizon y={310} />
      <button onClick={() => void onClear()} style={{ position: "absolute", right: 22, top: 50, fontSize: 13, fontWeight: 600, color: INK, padding: 4 }}>
        조명 비우기
      </button>

      <T x={22} y={336} size={40} weight={700} lh={48}>
        {t.name}
      </T>
      <T r={22} y={342} size={12} color={MUTED}>
        {theme === "sunrise" ? "지금 조명에 켜진 빛" : "앱 화면에 먼저 입혀지는 빛"}
      </T>
      <T r={22} y={360} size={13} weight={500}>
        {MODES.find((m) => m[0] === mode)![2]}
      </T>
      <Rect x={22} y={401} w={346} h={1} bg={LINE} />

      <T x={22} y={434} size={13} weight={600} color={MUTED}>
        빛 고르기
      </T>
      {THEMES.map((th, i) => {
        const locked = streak < th.need
        const on = theme === th.key
        const x = SW_X[i]
        return (
          <button key={th.key} disabled={locked} onClick={() => setTheme(th.key)} aria-pressed={on} aria-label={th.name} style={{ position: "absolute", left: x - 3, top: 454, width: 64, height: 104 }}>
            <Orb cx={32} cy={32} r={29} stops={swatchStops(th.stops)} blur={1.5} noise={0.18} />
            {on && <span style={{ position: "absolute", left: 0, top: 0, width: 64, height: 64, borderRadius: 32, border: `1.2px solid ${INK}` }} />}
            <T cx={32} y={72} size={12} weight={on ? 700 : 400} color={locked ? MUTED : INK}>
              {th.name}
            </T>
            {th.need > 0 && (
              <T cx={32} y={88} size={11} color={MUTED}>
                {th.need}일 연속
              </T>
            )}
          </button>
        )
      })}

      <T x={22} y={588} size={13} weight={600} color={MUTED}>
        밝기
      </T>
      <T r={22} y={588} size={13} weight={700}>
        {pct}%
      </T>
      <div
        role="slider"
        aria-label="밝기"
        aria-valuemin={5}
        aria-valuemax={100}
        aria-valuenow={pct}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") setPct((p) => Math.min(100, p + 5))
          if (e.key === "ArrowLeft") setPct((p) => Math.max(5, p - 5))
        }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          onTrack(e.clientX, e.currentTarget)
        }}
        onPointerMove={(e) => e.buttons && onTrack(e.clientX, e.currentTarget)}
        style={{ position: "absolute", left: 22, top: 604, width: 346, height: 32, touchAction: "none", cursor: "pointer" }}
      >
        <Rect x={0} y={14} w={346} h={4} bg="#DDE4EC" style={{ borderRadius: 2 }} />
        <Rect x={0} y={14} w={fillW} h={4} bg="linear-gradient(90deg, #A7B2E4 0%, #F6D6C4 50%, #EF8A4A 100%)" style={{ borderRadius: 2 }} />
        <span style={{ position: "absolute", left: fillW - 9, top: 7, width: 18, height: 18, borderRadius: 9, background: INK }} />
      </div>

      <T x={22} y={650} size={13} weight={600} color={MUTED}>
        켜지는 방식
      </T>
      {MODES.map(([m, x]) => (
        <button key={m} onClick={() => setMode(m)} style={{ position: "absolute", left: x, top: 646, padding: "4px 0", fontSize: 13, fontWeight: mode === m ? 700 : 400, color: mode === m ? INK : MUTED }}>
          {m}
        </button>
      ))}

      <Btn y={689} disabled={busy} onClick={apply}>
        {busy ? "조명에 보내는 중" : "설정하기"}
      </Btn>
    </Stage>
  )
}
