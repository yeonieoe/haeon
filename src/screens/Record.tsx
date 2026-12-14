import { useMemo, useState, type ReactNode } from "react"
import { Gauge, Glow, Horizon, LINE, MUTED, ORANGE, Orb, Rect, SKY, STAGE_COLORS, Segmented, Stage, SUN_RISE, T, type Stop } from "../components"
import type { Stamp } from "../lib/types"
import { ORDINAL, WEEK, bestStreak, clock, countByDay, dayKey, fullStreak, keyOf, startOfWeek } from "../lib/time"

type View = "cal" | "stats" | "cards"
const SEG: [View, string][] = [
  ["cal", "달력"],
  ["stats", "통계"],
  ["cards", "모음"],
]

export function Record({ stamps }: { stamps: Stamp[] }) {
  const [view, setView] = useState<View>("cal")
  const seg = <Segmented items={SEG} value={view} onChange={setView} />
  if (view === "stats") return <Stats stamps={stamps} seg={seg} />
  if (view === "cards") return <Cards stamps={stamps} seg={seg} />
  return <Calendar stamps={stamps} seg={seg} />
}

/* 큰 숫자 + 단위 (숫자 길이에 따라 단위가 따라붙어요) */
function BigNumber({ x, y, size, lh, value, unit, unitSize, unitColor, unitTop }: { x: number; y: number; size: number; lh: number; value: number; unit: string; unitSize: number; unitColor: string; unitTop: number }) {
  return (
    <div style={{ position: "absolute", left: x, top: y, display: "flex", alignItems: "flex-start", whiteSpace: "nowrap" }}>
      <span style={{ fontSize: size, fontWeight: 700, lineHeight: `${lh}px` }}>{value}</span>
      <span style={{ fontSize: unitSize, fontWeight: 500, color: unitColor, marginTop: unitTop, marginLeft: 8 }}>{unit}</span>
    </div>
  )
}

/* ---------------- v15-05 기록 달력 ---------------- */
const COL = (c: number) => 43 + 49.35 * c // 칸 가운데 x
const ROW = (r: number) => 296 + 66 * r // 칸 위 y

function dayOrb(count: number): { r: number; stops: Stop[] } {
  if (count >= 9) return { r: 21, stops: [[0, "#FFC04A"], [0.55, "#EF8A4A", 0.85], [1, "#EF8A4A", 0]] }
  const c = STAGE_COLORS[count]
  return { r: (18 + 2.4 * count) / 2, stops: [[0, c], [0.55, c, 0.85], [1, c, 0]] }
}

function Calendar({ stamps, seg }: { stamps: Stamp[]; seg: ReactNode }) {
  const now = new Date()
  const [picked, setPicked] = useState(dayKey(now))
  const counts = useMemo(() => countByDay(stamps), [stamps])
  const y = now.getFullYear()
  const m = now.getMonth()
  const first = new Date(y, m, 1).getDay()
  const days = new Date(y, m + 1, 0).getDate()
  const ym = `${y}-${String(m + 1).padStart(2, "0")}`
  const fullDays = [...counts.entries()].filter(([k, c]) => c >= 9 && k.startsWith(ym)).length
  const rows = Math.ceil((first + days) / 7)
  const divider = ROW(rows - 1) + 80
  const list = stamps.filter((s) => keyOf(s.created_at) === picked).sort((a, b) => a.created_at.localeCompare(b.created_at))
  const pd = new Date(picked + "T00:00:00")
  const cardsTop = divider + 61
  const height = Math.max(760, cardsTop + Math.max(1, list.length) * 86 + 30)

  return (
    <Stage height={height} tabs scroll bands={[{ top: 0, height: 240, bg: SKY }]}>
      <Rect x={0} y={0} w={390} h={240} bg={SKY} />
      <Glow w={390} h={240} cx={350} cy={240} r={100} blur={8} stops={SUN_RISE} />
      <Horizon y={239} />
      <T x={22} y={54} size={14} weight={600}>
        {m + 1}월의 해
      </T>
      {seg}
      <BigNumber x={18} y={96} size={96} lh={110} value={fullDays} unit="일" unitSize={24} unitColor="rgba(27,42,58,0.7)" unitTop={74} />
      <T r={22} y={150} size={15} weight={600}>
        해가 다 뜬 날
      </T>
      <T r={22} y={174} size={13} color="rgba(27,42,58,0.7)">
        연속 {fullStreak(stamps)}일, 최고 {bestStreak(stamps)}일
      </T>

      {WEEK.map((w, c) => (
        <T key={w} cx={COL(c)} y={273} size={11} weight={500} color={MUTED}>
          {w}
        </T>
      ))}
      {Array.from({ length: days }, (_, i) => {
        const d = i + 1
        const pos = first + i
        const c = pos % 7
        const r = Math.floor(pos / 7)
        const k = `${ym}-${String(d).padStart(2, "0")}`
        const n = counts.get(k) ?? 0
        const cx = COL(c)
        const cy = ROW(r) + 21
        const future = d > now.getDate()
        const o = n > 0 ? dayOrb(n) : null
        return (
          <button
            key={k}
            disabled={future}
            onClick={() => setPicked(k)}
            aria-label={`${m + 1}월 ${d}일 칭찬 ${n}번`}
            style={{ position: "absolute", left: cx - 24, top: cy - 24, width: 48, height: 48, borderRadius: 24 }}
          >
            {o && <Orb cx={24} cy={24} r={o.r} stops={o.stops} blur={1.25} noise={0.15} />}
            {k === picked && <span style={{ position: "absolute", inset: 0, borderRadius: 24, border: "1.2px solid #1B2A3A" }} />}
            <span style={{ position: "relative", fontSize: 11, fontWeight: n >= 9 ? 700 : 400, color: future ? "#8A9BAE" : n >= 6 ? "#FFFFFF" : "#1B2A3A" }}>{d}</span>
          </button>
        )
      })}

      <Rect x={22} y={divider} w={346} h={1} bg={LINE} />
      <T x={22} y={divider + 23} size={17} weight={700}>
        {pd.getMonth() + 1}월 {pd.getDate()}일 {WEEK[pd.getDay()]}요일
      </T>
      {list.length >= 9 && (
        <T r={22} y={divider + 26} size={13} weight={600} color={ORANGE}>
          해가 다 떴어요
        </T>
      )}
      {list.length === 0 && (
        <T x={22} y={cardsTop + 8} size={14} color={MUTED}>
          이날은 도장이 없어요
        </T>
      )}
      {list.map((s, i) => {
        const top = cardsTop + i * 86
        const c = STAGE_COLORS[Math.min(9, i + 1)]
        return (
          <div key={s.id} style={{ position: "absolute", left: 22, top, width: 346, height: 76, borderRadius: 16, background: "rgba(255,255,255,0.75)", border: `1px solid ${LINE}`, overflow: "hidden" }}>
            <Orb cx={33} cy={37} r={18} stops={[[0, c], [0.6, c, 0.9], [1, c, 0]]} blur={0.75} />
            <T cx={33} y={30} size={11} weight={700} color={i >= 5 ? "#FFFFFF" : "#1B2A3A"}>
              {i + 1}
            </T>
            <T x={65} y={17} size={15} weight={600} maxW={210}>
              {s.text || "칭찬 한 줄이 아직 없어요"}
            </T>
            <T x={65} y={41} size={12} color={MUTED}>
              {clock(s.created_at)}
              {s.mood ? `, ${s.mood}` : ""}
            </T>
            {s.routine && (
              <span style={{ position: "absolute", right: 15, top: 25, padding: "4px 10px", borderRadius: 12, border: `1px solid ${LINE}`, fontSize: 12, fontWeight: 500 }}>{s.routine}</span>
            )}
          </div>
        )
      })}
    </Stage>
  )
}

/* ---------------- v15-06 기록 통계 ---------------- */
const BAR_FILL = (full: boolean) => `linear-gradient(180deg, ${full ? "#EF8A4A" : "#F08A3A"} 0%, #F6C7A6 45%, #A9C0EE 75%, #E7EBF1 100%)`

function Stats({ stamps, seg }: { stamps: Stamp[]; seg: ReactNode }) {
  const ws = startOfWeek()
  const prev = new Date(ws)
  prev.setDate(prev.getDate() - 7)
  const thisWeek = stamps.filter((s) => new Date(s.created_at) >= ws)
  const lastWeek = stamps.filter((s) => new Date(s.created_at) >= prev && new Date(s.created_at) < ws)
  const diff = thisWeek.length - lastWeek.length
  const perDay = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(ws)
    d.setDate(d.getDate() + i)
    return thisWeek.filter((s) => keyOf(s.created_at) === dayKey(d)).length
  })
  const fullDays = perDay.filter((c) => c >= 9).length
  const routineCount = new Map<string, number>()
  thisWeek.forEach((s) => s.routine && routineCount.set(s.routine, (routineCount.get(s.routine) ?? 0) + 1))
  const top = [...routineCount.entries()].sort((a, b) => b[1] - a[1])[0]
  const activeDays = perDay.filter((c) => c > 0).length || 1
  const avg = Math.round(thisWeek.length / activeDays)
  const latest = thisWeek.reduce<Date | null>((acc, s) => {
    const d = new Date(s.created_at)
    return !acc || d.getHours() * 60 + d.getMinutes() > acc.getHours() * 60 + acc.getMinutes() ? d : acc
  }, null)
  const latestLabel = latest ? `${latest.getHours() < 12 ? "오전" : "오후"} ${latest.getHours() % 12 || 12}시` : "없음"
  const metrics: [string, string, number][] = [
    ["해가 다 뜬 날", `${fullDays}일`, fullDays / 7],
    ["가장 많이 칭찬한 루틴", top ? top[0] : "없음", top ? top[1] / Math.max(1, thisWeek.length) : 0],
    ["하루 평균 칭찬", `${avg}번`, avg / 9],
    ["가장 늦은 칭찬", latestLabel, latest ? latest.getHours() / 24 : 0],
  ]

  return (
    <Stage height={760} tabs bands={[{ top: 0, height: 240, bg: SKY }]}>
      <Rect x={0} y={0} w={390} h={240} bg={SKY} />
      <Glow w={390} h={239} cx={60} cy={240} r={110} blur={8} stops={SUN_RISE} />
      <Horizon y={239} />
      <T x={22} y={54} size={14} weight={600}>
        이번 주의 해
      </T>
      {seg}
      <BigNumber x={22} y={116} size={96} lh={110} value={thisWeek.length} unit="번" unitSize={24} unitColor="rgba(27,42,58,0.7)" unitTop={66} />
      <T r={22} y={165} size={15} weight={600}>
        이번 주에 쌓은 칭찬
      </T>
      <T r={22} y={189} size={13} color="rgba(27,42,58,0.7)">
        {diff === 0 ? "지난주와 같아요" : `지난주보다 ${Math.abs(diff)}번 ${diff > 0 ? "더" : "덜"}`}
      </T>

      {perDay.map((c, i) => {
        const x = 22 + 51.4 * i
        const h = (196 * Math.min(9, c)) / 9
        const full = c >= 9
        return (
          <div key={i}>
            <Rect x={x} y={280} w={45.4} h={196} bg="#E7EBF1" />
            {c > 0 && <Rect x={x} y={476 - h} w={45.4} h={h} bg={BAR_FILL(full)} />}
            <T cx={x + 22.7} y={484} size={12} weight={full ? 700 : 400} color={full ? "#1B2A3A" : MUTED}>
              {["월", "화", "수", "목", "금", "토", "일"][i]}
            </T>
          </div>
        )
      })}
      <Rect x={22} y={528} w={346} h={1} bg={LINE} />

      {metrics.map(([label, value, ratio], i) => {
        const x = i % 2 === 0 ? 31 : 209
        const gx = i % 2 === 0 ? 167 : 345
        const y = i < 2 ? 569 : 663
        return (
          <div key={label}>
            <T x={x} y={y} size={12} color={MUTED}>
              {label}
            </T>
            <T x={x} y={y + 20} size={22} weight={700}>
              {value}
            </T>
            <Gauge x={gx} y={y} ratio={ratio} />
          </div>
        )
      })}
    </Stage>
  )
}

/* ---------------- v15-07 기록 칭찬 모음 ---------------- */
const CARD_STYLES: { bg: string; ox: number; oy: number; stops: Stop[] }[] = [
  { bg: "#B7B4E8", ox: 60, oy: 70, stops: [[0, "#F5A05A"], [0.5, "#F8C08E", 0.8], [1, "#F8C08E", 0]] },
  { bg: "#A9C0EE", ox: 74, oy: 106, stops: [[0, "#F5A05A"], [0.5, "#F8C08E", 0.8], [1, "#F8C08E", 0]] },
  { bg: "#F2A08A", ox: 111, oy: 89, stops: [[0, "#FFC04A"], [0.5, "#F5A05A", 0.8], [1, "#F5A05A", 0]] },
  { bg: "#F6D6C4", ox: 88, oy: 72, stops: [[0, "#B7B4E8"], [0.5, "#C9D9EE", 0.8], [1, "#C9D9EE", 0]] },
  { bg: "#A9C0EE", ox: 65, oy: 125, stops: [[0, "#F08A3A"], [0.5, "#F5A05A", 0.8], [1, "#F5A05A", 0]] },
]

function Cards({ stamps, seg }: { stamps: Stamp[]; seg: ReactNode }) {
  const now = new Date()
  const month = stamps.filter((s) => {
    const d = new Date(s.created_at)
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
  })
  const praised = month.filter((s) => s.text)
  // 두 번째 칸은 디자인처럼 질문 카드
  const slots: (Stamp | "question")[] = [...praised.slice(0, 1), "question", ...praised.slice(1)]
  const rows = Math.ceil(slots.length / 2)
  const height = Math.max(760, 169 + rows * 194 + 20)

  return (
    <Stage height={height} tabs scroll>
      <T x={22} y={54} size={14} weight={600}>
        {now.getMonth() + 1}월의 칭찬
      </T>
      {seg}
      <div style={{ position: "absolute", left: 22, top: 82, display: "flex", alignItems: "flex-start", whiteSpace: "nowrap" }}>
        <span style={{ fontSize: 64, fontWeight: 700, lineHeight: "74px" }}>{month.length}</span>
        <span style={{ fontSize: 15, fontWeight: 500, color: MUTED, marginTop: 42, marginLeft: 16 }}>개의 칭찬이 해가 됐어요</span>
      </div>

      {slots.map((s, i) => {
        const x = i % 2 === 0 ? 22 : 201
        const y = 169 + Math.floor(i / 2) * 194
        if (s === "question")
          return (
            <div key="q" style={{ position: "absolute", left: x, top: y, width: 167, height: 184, borderRadius: 6, background: "#FFFFFF", overflow: "hidden" }}>
              <div style={{ position: "absolute", left: 14, top: 16, fontSize: 18, fontWeight: 700, lineHeight: "24px", color: "#8E9BDA", whiteSpace: "nowrap" }}>
                이번 주에
                <br />
                가장 뿌듯했던 일은
                <br />
                뭐였나요?
              </div>
              <div style={{ position: "absolute", left: 0, top: 148, width: 167, height: 36, background: "linear-gradient(90deg, #F5A05A 0%, #F6D6C4 60%, #FFFFFF 100%)" }} />
            </div>
          )
        const st = CARD_STYLES[s.id % CARD_STYLES.length]
        const d = new Date(s.created_at)
        return (
          <div key={s.id} style={{ position: "absolute", left: x, top: y, width: 167, height: 184, borderRadius: 6, background: st.bg, overflow: "hidden" }}>
            <Glow w={167} h={184} cx={st.ox} cy={st.oy} r={100} blur={9} noise={0} stops={st.stops} />
            <T cx={83.5} y={78} size={17} weight={700} color="#FFFFFF" maxW={150}>
              {s.text}
            </T>
            <T cx={83.5} y={158} size={11} color="rgba(255,255,255,0.85)">
              {d.getMonth() + 1}월 {d.getDate()}일, {ORDINAL[s.level]} 번째
            </T>
          </div>
        )
      })}
    </Stage>
  )
}
