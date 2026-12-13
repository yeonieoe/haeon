import { useMemo, useState, type ReactNode } from "react"
import { Metric, Sky, stageColor } from "../components"
import type { Stamp } from "../lib/types"
import { ORDINAL, WEEK, bestStreak, clock, countByDay, dayKey, fullStreak, keyOf, startOfWeek } from "../lib/time"

type View = "cal" | "stats" | "cards"

function Segment({ view, setView }: { view: View; setView: (v: View) => void }) {
  const items: [View, string][] = [
    ["cal", "달력"],
    ["stats", "통계"],
    ["cards", "모음"],
  ]
  return (
    <div className="segment" role="tablist">
      {items.map(([k, l]) => (
        <button key={k} role="tab" aria-selected={view === k} className={view === k ? "on" : ""} onClick={() => setView(k)}>
          {l}
        </button>
      ))}
    </div>
  )
}

export function Record({ stamps }: { stamps: Stamp[] }) {
  const [view, setView] = useState<View>("cal")
  return (
    <div className="screen with-tabs">
      {view === "cal" && <Calendar stamps={stamps} seg={<Segment view={view} setView={setView} />} />}
      {view === "stats" && <Stats stamps={stamps} seg={<Segment view={view} setView={setView} />} />}
      {view === "cards" && <Cards stamps={stamps} seg={<Segment view={view} setView={setView} />} />}
    </div>
  )
}

function Header({ label, value, unit, side, seg, sky = true }: { label: string; value: number; unit: string; side: ReactNode; seg: ReactNode; sky?: boolean }) {
  const body = (
    <div style={{ padding: "22px 22px 20px", position: "relative" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <p className="t-label">{label}</p>
        {seg}
      </div>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 8, marginTop: 10 }}>
        <p className="t-display">{value}</p>
        <p className="t-title muted" style={{ fontWeight: 400, marginBottom: 18 }}>
          {unit}
        </p>
        <div style={{ marginLeft: "auto", marginBottom: 20, textAlign: "right" }}>{side}</div>
      </div>
    </div>
  )
  if (!sky) return body
  return (
    <Sky style={{ flex: "none" }}>
      <div className="sun" style={{ width: 180, height: 180, right: -50, bottom: -60 }} />
      {body}
    </Sky>
  )
}

/* ---------- 달력 ---------- */
function Calendar({ stamps, seg }: { stamps: Stamp[]; seg: ReactNode }) {
  const now = new Date()
  const [picked, setPicked] = useState(dayKey(now))
  const counts = useMemo(() => countByDay(stamps), [stamps])
  const y = now.getFullYear()
  const m = now.getMonth()
  const first = new Date(y, m, 1).getDay()
  const days = new Date(y, m + 1, 0).getDate()
  const fullDays = [...counts.entries()].filter(([k, c]) => c >= 9 && k.startsWith(`${y}-${String(m + 1).padStart(2, "0")}`)).length
  const list = stamps.filter((s) => keyOf(s.created_at) === picked).sort((a, b) => a.created_at.localeCompare(b.created_at))
  const pd = new Date(picked + "T00:00:00")

  return (
    <>
      <Header
        label={`${m + 1}월의 해`}
        value={fullDays}
        unit="일"
        seg={seg}
        side={
          <>
            <p className="t-title">해가 다 뜬 날</p>
            <p className="t-caption muted">
              연속 {fullStreak(stamps)}일, 최고 {bestStreak(stamps)}일
            </p>
          </>
        }
      />
      <div className="panel">
        <div className="cal">
          {WEEK.map((w) => (
            <p key={w} className="t-caption muted-2">
              {w}
            </p>
          ))}
          {Array.from({ length: first }, (_, i) => (
            <span key={`b${i}`} />
          ))}
          {Array.from({ length: days }, (_, i) => {
            const d = i + 1
            const k = `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`
            const c = counts.get(k) ?? 0
            const future = d > now.getDate()
            return (
              <button
                key={k}
                className={`cal-day ${k === dayKey(now) ? "today" : ""}`}
                disabled={future}
                onClick={() => setPicked(k)}
                style={{
                  background: c ? `radial-gradient(circle, var(--white) 0%, ${stageColor(c)} 55%, transparent 100%)` : undefined,
                  color: future ? "var(--muted-2)" : "var(--ink)",
                  outline: k === picked ? "1.5px solid var(--sun-orange)" : undefined,
                  outlineOffset: 2,
                }}
                aria-label={`${m + 1}월 ${d}일 칭찬 ${c}번`}
              >
                {d}
              </button>
            )
          })}
        </div>

        <div style={{ borderTop: "var(--stroke-rule)", marginTop: 22, paddingTop: 16, display: "flex", justifyContent: "space-between" }}>
          <p className="t-title">
            {pd.getMonth() + 1}월 {pd.getDate()}일 {WEEK[pd.getDay()]}요일
          </p>
          {list.length >= 9 && <p className="t-label orange">해가 다 떴어요</p>}
        </div>
        {list.length === 0 && <p className="t-body muted" style={{ padding: "16px 0" }}>이날은 도장이 없어요</p>}
        {list.map((s, i) => (
          <div key={s.id} className="row">
            <span className="orb" style={{ background: `radial-gradient(circle, var(--white), ${stageColor(i + 1)})` }}>
              {i + 1}
            </span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <p className="t-title" style={{ fontSize: 15 }}>
                {s.text || "칭찬 한 줄이 아직 없어요"}
              </p>
              <p className="t-caption muted">
                {clock(s.created_at)}
                {s.mood ? `, ${s.mood}` : ""}
              </p>
            </div>
            {s.routine && <span className="chip-sm">{s.routine}</span>}
          </div>
        ))}
      </div>
    </>
  )
}

/* ---------- 통계 ---------- */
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
  const todayIdx = (new Date().getDay() + 6) % 7
  const fullDays = perDay.filter((c) => c >= 9).length
  const routineCount = new Map<string, number>()
  thisWeek.forEach((s) => s.routine && routineCount.set(s.routine, (routineCount.get(s.routine) ?? 0) + 1))
  const topRoutine = [...routineCount.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "없음"
  const activeDays = perDay.filter((c) => c > 0).length || 1
  const avg = Math.round(thisWeek.length / activeDays)
  const latest = thisWeek.reduce<Date | null>((acc, s) => {
    const d = new Date(s.created_at)
    const mins = d.getHours() * 60 + d.getMinutes()
    return !acc || mins > acc.getHours() * 60 + acc.getMinutes() ? d : acc
  }, null)
  const latestLabel = latest ? `${latest.getHours() < 12 ? "오전" : "오후"} ${latest.getHours() % 12 || 12}시` : "없음"

  return (
    <>
      <Header
        label="이번 주의 해"
        value={thisWeek.length}
        unit="번"
        seg={seg}
        side={
          <>
            <p className="t-title">이번 주에 쌓은 칭찬</p>
            <p className="t-caption muted">{diff === 0 ? "지난주와 같아요" : `지난주보다 ${Math.abs(diff)}번 ${diff > 0 ? "더" : "덜"}`}</p>
          </>
        }
      />
      <div className="panel">
        <div className="bars">
          {perDay.map((c, i) => (
            <div key={i} className="bar" aria-label={`${["월", "화", "수", "목", "금", "토", "일"][i]} ${c}번`}>
              <i style={{ height: `${(Math.min(9, c) / 9) * 100}%` }} />
            </div>
          ))}
        </div>
        <div className="bars" style={{ height: "auto", marginTop: 8 }}>
          {["월", "화", "수", "목", "금", "토", "일"].map((d, i) => (
            <p key={d} className="t-caption" style={{ textAlign: "center", fontWeight: i === todayIdx ? 700 : 400, color: i === todayIdx ? "var(--ink)" : "var(--muted)" }}>
              {d}
            </p>
          ))}
        </div>
        <div className="rule" style={{ margin: "22px 0" }} />
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", rowGap: 28, columnGap: 32 }}>
          <Metric label="해가 다 뜬 날" value={`${fullDays}일`} ratio={fullDays / 7} />
          <Metric label="가장 많이 칭찬한 루틴" value={topRoutine} ratio={routineCount.size ? 1 : 0} />
          <Metric label="하루 평균 칭찬" value={`${avg}번`} ratio={avg / 9} />
          <Metric label="가장 늦은 칭찬" value={latestLabel} ratio={latest ? latest.getHours() / 24 : 0} />
        </div>
      </div>
    </>
  )
}

/* ---------- 모음 ---------- */
function Cards({ stamps, seg }: { stamps: Stamp[]; seg: ReactNode }) {
  const now = new Date()
  const month = stamps.filter((s) => {
    const d = new Date(s.created_at)
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
  })
  const withText = month.filter((s) => s.text)
  return (
    <>
      <Header
        sky={false}
        label={`${now.getMonth() + 1}월의 칭찬`}
        value={month.length}
        unit=""
        seg={seg}
        side={<p className="t-body muted">개의 칭찬이 해가 됐어요</p>}
      />
      <div className="panel" style={{ paddingTop: 0 }}>
        {withText.length === 0 && <p className="t-body muted">칭찬 한 줄을 남기면 여기에 모여요</p>}
        <div className="cards">
          {withText.map((s, i) => {
            const d = new Date(s.created_at)
            const a = stageColor(((s.level + 2) % 9) + 1)
            const b = stageColor(s.level)
            return (
              <div key={s.id} className="card" style={{ background: `radial-gradient(circle at ${i % 2 ? "70% 40%" : "40% 45%"}, ${b} 0%, ${a} 70%)` }}>
                <b>{s.text}</b>
                <small>
                  {d.getMonth() + 1}월 {d.getDate()}일, {ORDINAL[s.level]} 번째
                </small>
              </div>
            )
          })}
        </div>
      </div>
    </>
  )
}
