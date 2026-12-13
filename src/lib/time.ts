import type { Stamp } from "./types"

export const WEEK = ["일", "월", "화", "수", "목", "금", "토"]
export const ORDINAL = ["", "첫", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉"]

export const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`

export const keyOf = (iso: string) => dayKey(new Date(iso))

export function clock(iso: string) {
  const d = new Date(iso)
  const h = d.getHours()
  const m = d.getMinutes()
  const ap = h < 12 ? "오전" : "오후"
  const hh = h % 12 === 0 ? 12 : h % 12
  return `${ap} ${hh}시 ${m}분`
}

export function partOfDay(d = new Date()) {
  const h = d.getHours()
  if (h < 6) return "새벽"
  if (h < 11) return "아침"
  if (h < 17) return "한낮"
  if (h < 21) return "저녁"
  return "밤"
}

export function longDate(d: Date) {
  return `${d.getMonth() + 1}월 ${d.getDate()}일 ${WEEK[d.getDay()]}요일`
}

/** 날짜별 도장 수 */
export function countByDay(stamps: Stamp[]) {
  const m = new Map<string, number>()
  for (const s of stamps) m.set(keyOf(s.created_at), (m.get(keyOf(s.created_at)) ?? 0) + 1)
  return m
}

/** 아홉 칸을 다 채운 날이 며칠 이어졌는지 (오늘 또는 어제까지) */
export function fullStreak(stamps: Stamp[]) {
  const full = new Set<string>()
  for (const s of stamps) if (s.level >= 9) full.add(keyOf(s.created_at))
  const d = new Date()
  if (!full.has(dayKey(d))) d.setDate(d.getDate() - 1)
  let n = 0
  while (full.has(dayKey(d))) {
    n++
    d.setDate(d.getDate() - 1)
  }
  return n
}

export function bestStreak(stamps: Stamp[]) {
  const days = [...new Set(stamps.filter((s) => s.level >= 9).map((s) => keyOf(s.created_at)))].sort()
  let best = 0
  let run = 0
  let prev: Date | null = null
  for (const k of days) {
    const d = new Date(k + "T00:00:00")
    run = prev && (d.getTime() - prev.getTime()) / 86400000 === 1 ? run + 1 : 1
    best = Math.max(best, run)
    prev = d
  }
  return best
}

export function startOfWeek(d = new Date()) {
  const s = new Date(d)
  const diff = (s.getDay() + 6) % 7 // 월요일 시작
  s.setHours(0, 0, 0, 0)
  s.setDate(s.getDate() - diff)
  return s
}

/** 받침에 맞는 목적격 조사 (을/를) */
export function objParticle(word: string) {
  const c = word.trim().charCodeAt(word.trim().length - 1)
  if (c >= 0xac00 && c <= 0xd7a3) return (c - 0xac00) % 28 ? "을" : "를"
  return "를"
}
