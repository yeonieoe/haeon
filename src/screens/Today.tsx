import { Btn, Gauge, Glow, Horizon, MUTED, ORANGE, Rect, Reflections, SKY, Stage, T, sunStops, type ThemeKey } from "../components"
import type { Lamp, Stamp } from "../lib/types"
import { clock, dayKey, fullStreak, keyOf, partOfDay, WEEK } from "../lib/time"

type Props = {
  lamp: Lamp
  stamps: Stamp[]
  connected: boolean
  live: boolean
  theme: ThemeKey
  onRaise: () => void
  onSunrise: () => void
}

/** v15-01 오늘 */
export function Today({ lamp, stamps, connected, live, theme, onRaise, onSunrise }: Props) {
  const now = new Date()
  const today = dayKey(now)
  const last = stamps.find((s) => keyOf(s.created_at) === today)
  const level = lamp.level
  const streak = fullStreak(stamps)
  const left = Math.max(0, 9 - level)
  // 칭찬이 쌓일수록 해가 수평선(278) 위로 떠올라요. 6칸일 때 Figma 위치(260)
  const sunY = 330 - level * (70 / 6)

  return (
    <Stage height={760} tabs bands={[{ top: 0, height: 398, bg: SKY }]}>
      <Rect x={0} y={0} w={390} h={380} bg={SKY} />
      <Rect x={0} y={278} w={390} h={120} bg="linear-gradient(180deg, #E6DCDC 0%, #CFDDEE 100%)" />
      <Glow w={390} h={279} cx={195} cy={sunY} r={150} blur={6} stops={sunStops(theme)} style={{ transition: "none" }} />
      <Horizon y={278} a={0.7} />
      <Reflections top={287} gap={12} level={level} />

      <T x={22} y={54} size={14} weight={600}>
        {now.getMonth() + 1}월 {now.getDate()}일 {WEEK[now.getDay()]}요일
      </T>
      <T r={22} y={56} size={12} color={MUTED} style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <span style={{ width: 6, height: 6, borderRadius: 3, background: !live || connected ? ORANGE : "#8A9BAE" }} />
        {!live ? "미리보기" : connected ? "조명과 이어져 있어요" : "조명을 기다리고 있어요"}
      </T>

      <T x={22} y={421} size={14} weight={700}>
        오늘의 해
      </T>
      <T r={22} y={422} size={14} weight={600} color={ORANGE}>
        {partOfDay(now)}
      </T>
      <T x={18} y={439} size={96} weight={700} lh={108}>
        {level}
      </T>
      <T x={86} y={502} size={24} weight={500} color={MUTED}>
        / 9
      </T>
      <T x={200} y={491} size={17} weight={600} maxW={168}>
        {last ? last.text || "칭찬 한 줄을 남겨 주세요" : "첫 도장을 기다려요"}
      </T>
      <T x={200} y={517} size={12} color={MUTED}>
        {last ? `${clock(last.created_at)}에 쌓았어요` : "조명 위 도장을 꾹 눌러요"}
      </T>
      <Rect x={22} y={561} w={346} h={1} bg="#C9D6E2" />

      <T x={22} y={593} size={12} color={MUTED}>
        해가 다 뜨기까지
      </T>
      <T x={22} y={611} size={22} weight={700}>
        {left === 0 ? "다 떴어요" : `칭찬 ${left}번`}
      </T>
      <Gauge x={153.5} y={593} ratio={level / 9} />
      <T x={200} y={593} size={12} color={MUTED}>
        이어서 채운 날
      </T>
      <T x={200} y={611} size={22} weight={700}>
        {streak}일째
      </T>
      <Gauge x={346.5} y={593} ratio={Math.min(1, streak / 7)} />

      {level >= 9 ? (
        <Btn y={677} onClick={onSunrise}>
          오늘 뜬 해 보기
        </Btn>
      ) : (
        <Btn y={677} onClick={onRaise}>
          해 띄우기
        </Btn>
      )}
    </Stage>
  )
}
