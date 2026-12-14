import { Glow, Horizon, INK, LINE, MUTED, ORANGE, Rect, SKY, Stage, T, type Stop } from "../components"

/* 디자인의 다섯 원 (위치·크기·색 그대로) */
const BUBBLES: { cx: number; cy: number; r: number; stops: Stop[] }[] = [
  { cx: 195, cy: 170, r: 93, stops: [[0, "#FFF0C2"], [0.45, "#F07F2A", 0.9], [0.8, "#BCD3EE", 0.35], [1, "#BCD3EE", 0]] },
  { cx: 90, cy: 250, r: 72, stops: [[0, "#FFE7C2"], [0.45, "#F5A05A", 0.9], [0.8, "#BCD3EE", 0.35], [1, "#BCD3EE", 0]] },
  { cx: 300, cy: 260, r: 66, stops: [[0, "#FFE2D6"], [0.45, "#F08A9A", 0.9], [0.8, "#BCD3EE", 0.35], [1, "#BCD3EE", 0]] },
  { cx: 140, cy: 340, r: 57, stops: [[0, "#EDEBFF"], [0.45, "#A9A3E8", 0.9], [0.8, "#BCD3EE", 0.35], [1, "#BCD3EE", 0]] },
  { cx: 265, cy: 345, r: 42, stops: [[0, "#FFF2D8"], [0.45, "#F8C08E", 0.9], [0.8, "#BCD3EE", 0.35], [1, "#BCD3EE", 0]] },
]

/** v15-09 함께. 친구 순위는 시연용 예시, '나'의 기록만 실제 값 */
export function Together({ myDays, onInvite }: { myDays: number; onInvite: () => void }) {
  const others = [
    { name: "민지", days: 21 },
    { name: "도윤", days: 14 },
    { name: "지우", days: 12 },
    { name: "하린", days: 9 },
    { name: "준호", days: 3 },
  ]
  const all = [...others, { name: "서연", days: myDays, me: true }].sort((a, b) => b.days - a.days)
  const myRank = all.findIndex((p) => "me" in p) + 1
  const above = all[myRank - 2]
  const start = Math.max(0, Math.min(all.length - 3, myRank - 2))
  const rows = all.slice(start, start + 3)
  // 원은 순위 1~4위 + 나
  const inBubbles = [...all.filter((p) => !("me" in p)).slice(0, 4), all[myRank - 1]]

  return (
    <Stage height={760} tabs bands={[{ top: 0, height: 400, bg: SKY }]}>
      <Rect x={0} y={0} w={390} h={400} bg={SKY} />
      {BUBBLES.map((b, i) => (
        <Glow key={i} w={390} h={400} cx={b.cx} cy={b.cy} r={b.r} blur={5} stops={b.stops} />
      ))}
      {BUBBLES.map((b, i) => {
        const p = inBubbles[i]
        const me = "me" in p
        return (
          <div key={`t${i}`}>
            <T cx={b.cx} y={b.cy - 10} size={14} weight={me ? 700 : 600}>
              {p.name}
            </T>
            <T cx={b.cx} y={b.cy + 8} size={11} color="rgba(27,42,58,0.75)">
              {p.days}일
            </T>
          </div>
        )
      })}
      <T x={22} y={54} size={14} weight={600}>
        같이 띄운 해
      </T>
      <T x={22} y={74} size={13} color="rgba(27,42,58,0.7)">
        이번 주, 이어서 채운 날
      </T>
      <Horizon y={399} />

      <div style={{ position: "absolute", left: 18, top: 412, display: "flex", alignItems: "flex-start", whiteSpace: "nowrap" }}>
        <span style={{ fontSize: 80, fontWeight: 700, lineHeight: "92px" }}>{myRank}</span>
        <span style={{ fontSize: 22, fontWeight: 500, color: MUTED, marginTop: 54, marginLeft: 8 }}>위</span>
      </div>
      <T r={22} y={451} size={15} weight={600}>
        {above ? `${myRank - 1}위까지 ${Math.max(1, above.days - myDays)}일 남았어요` : "지금 1위예요"}
      </T>
      <T r={22} y={478} size={12} color={MUTED}>
        원이 클수록 오래 이어 쌓은 친구예요
      </T>

      {rows.map((p, i) => {
        const y = 522 + i * 46
        const me = "me" in p
        return (
          <div key={p.name}>
            <Rect x={22} y={y} w={346} h={1} bg={LINE} />
            <T x={22} y={y + 16} size={15} weight={700} color={MUTED}>
              {start + i + 1}
            </T>
            <T x={52} y={y + 16} size={16} weight={me ? 700 : 500}>
              {p.name}
              {me ? " (나)" : ""}
            </T>
            <T r={22} y={y + 16} size={16} weight={700} color={me ? ORANGE : INK}>
              {p.days}일
            </T>
          </div>
        )
      })}

      <T x={22} y={680} size={15} weight={700}>
        친구와 함께 띄우기
      </T>
      <div style={{ position: "absolute", left: 22, top: 702, fontSize: 12, lineHeight: "17px", color: MUTED, whiteSpace: "nowrap" }}>
        초대 코드를 보내면 매주 월요일에
        <br />새 순위가 시작돼요
      </div>
      <button className="press" onClick={onInvite} style={{ position: "absolute", left: 297, top: 696, width: 72, height: 40, borderRadius: 20, background: INK, color: "#FFFFFF", fontSize: 14, fontWeight: 600 }}>
        초대
      </button>
    </Stage>
  )
}
