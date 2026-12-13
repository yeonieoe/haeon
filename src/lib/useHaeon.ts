import { useCallback, useEffect, useRef, useState } from "react"
import { supabase } from "./supabase"
import type { Lamp, PraiseInput, Stamp } from "./types"

const EMPTY_LAMP: Lamp = { level: 0, brightness: 40, seen_at: "1970-01-01T00:00:00Z", updated_at: "1970-01-01T00:00:00Z" }
const ONLINE_MS = 12000

/** Supabase 값이 없을 때(로컬 미리보기)만 쓰는 예시 기록 */
function previewStamps(): Stamp[] {
  const out: Stamp[] = []
  const texts = ["아침 운동 30분", "물 2리터 마시기", "과제 제출 완료", "발표 대본 3분으로 줄이기", "책 20쪽 읽기", "방 정리"]
  const routines = ["운동", "생활", "공부", "공부", "공부", "생활"]
  const moods = ["뿌듯", "보통", "홀가분", "뿌듯", "신남", "뿌듯"]
  let id = 1
  for (let back = 20; back >= 1; back--) {
    const n = back % 5 === 0 ? 0 : back % 3 === 0 ? 9 : (back * 7) % 9 + 1
    for (let i = 0; i < n; i++) {
      const d = new Date()
      d.setDate(d.getDate() - back)
      d.setHours(8 + i, (i * 13) % 60, 0, 0)
      out.push({ id: id++, created_at: d.toISOString(), level: i + 1, text: i < 6 ? texts[i] : null, routine: routines[i % 6], mood: moods[i % 6], source: "lamp" })
    }
  }
  for (let i = 0; i < 5; i++) {
    const d = new Date()
    d.setHours(Math.min(d.getHours(), 7 + i), (i * 11) % 60, 0, 0)
    out.push({ id: id++, created_at: d.toISOString(), level: i + 1, text: texts[i], routine: routines[i], mood: moods[i], source: "lamp" })
  }
  return out.reverse()
}

export function useHaeon(onNewStamp: (s: Stamp) => void) {
  const live = !!supabase
  const [lamp, setLamp] = useState<Lamp>(live ? EMPTY_LAMP : { ...EMPTY_LAMP, level: 5, seen_at: new Date().toISOString() })
  const [stamps, setStamps] = useState<Stamp[]>(live ? [] : previewStamps)
  const [now, setNow] = useState(Date.now())
  const [ready, setReady] = useState(!live)
  const known = useRef<Set<number>>(new Set())
  const cb = useRef(onNewStamp)
  cb.current = onNewStamp

  const addStamp = useCallback((s: Stamp, announce: boolean) => {
    if (known.current.has(s.id)) return
    known.current.add(s.id)
    setStamps((prev) => [s, ...prev].sort((a, b) => b.created_at.localeCompare(a.created_at)))
    if (announce) cb.current(s)
  }, [])

  // 처음 불러오기 + 실시간 + 안전용 주기 확인
  useEffect(() => {
    const sb = supabase
    if (!sb) return
    let alive = true
    const since = new Date()
    since.setDate(since.getDate() - 120)

    const loadLamp = async () => {
      const { data } = await sb.from("lamp_state").select("*").eq("id", 1).maybeSingle()
      if (alive && data) setLamp(data as Lamp)
    }
    const loadStamps = async (announce: boolean) => {
      const { data } = await sb.from("stamps").select("*").gte("created_at", since.toISOString()).order("created_at", { ascending: false }).limit(1500)
      if (!alive || !data) return
      const rows = data as Stamp[]
      if (!announce) {
        rows.forEach((r) => known.current.add(r.id))
        setStamps(rows)
      } else {
        rows.filter((r) => !known.current.has(r.id)).reverse().forEach((r) => addStamp(r, true))
        setStamps((prev) => prev.map((p) => rows.find((r) => r.id === p.id) ?? p))
      }
    }

    void Promise.all([loadLamp(), loadStamps(false)]).then(() => alive && setReady(true))

    const ch = sb
      .channel("haeon-live")
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "lamp_state" }, (p) => setLamp(p.new as Lamp))
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "stamps" }, (p) => addStamp(p.new as Stamp, true))
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "stamps" }, (p) =>
        setStamps((prev) => prev.map((s) => (s.id === (p.new as Stamp).id ? (p.new as Stamp) : s))),
      )
      .subscribe()

    const poll = window.setInterval(() => {
      void loadLamp()
      void loadStamps(true)
    }, 3000)

    return () => {
      alive = false
      window.clearInterval(poll)
      void sb.removeChannel(ch)
    }
  }, [addStamp])

  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 2000)
    return () => window.clearInterval(t)
  }, [])

  const connected = live ? now - new Date(lamp.seen_at).getTime() < ONLINE_MS : true

  const send = useCallback(async (cmd: string, payload?: unknown) => {
    if (!supabase) return true
    const { error } = await supabase.from("commands").insert({ cmd, payload: payload ?? null })
    return !error
  }, [])

  const raiseSun = useCallback(
    async (praise: PraiseInput | null) => {
      if (!supabase) {
        setLamp((l) => {
          if (l.level >= 9) return l
          const s: Stamp = { id: Date.now(), created_at: new Date().toISOString(), level: l.level + 1, text: praise?.text || null, routine: praise?.routine ?? null, mood: praise?.mood ?? null, source: "app" }
          window.setTimeout(() => addStamp(s, true), 450)
          return { ...l, level: l.level + 1 }
        })
        return true
      }
      return send("S", praise)
    },
    [addStamp, send],
  )

  const setBrightness = useCallback(
    async (value: number) => {
      if (!supabase) {
        setLamp((l) => ({ ...l, brightness: value }))
        return true
      }
      return send(`B${value}`)
    },
    [send],
  )

  const clearLamp = useCallback(async () => {
    if (!supabase) {
      setLamp((l) => ({ ...l, level: 0 }))
      return true
    }
    return send("R")
  }, [send])

  const savePraise = useCallback(async (id: number, praise: PraiseInput) => {
    setStamps((prev) => prev.map((s) => (s.id === id ? { ...s, ...praise } : s)))
    if (!supabase) return true
    const { error } = await supabase.from("stamps").update(praise).eq("id", id)
    return !error
  }, [])

  return { live, ready, lamp, stamps, connected, raiseSun, setBrightness, clearLamp, savePraise }
}
