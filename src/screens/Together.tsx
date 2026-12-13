import { Sky, TABBAR, clamp, orbGradient, useScreenH } from "../components"

/** 함께: 친구 순위는 시연용 예시, '나'의 기록만 실제 값 */
export function Together({ myDays, onInvite }: { myDays: number; onInvite: () => void }) {
  const H = useScreenH()
  const SKY = clamp(H - TABBAR - 340, 200, 340)
  const k = SKY / 340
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
  const view = all.slice(Math.max(0, myRank - 2), Math.max(0, myRank - 2) + 3)
  const bubbles = [
    { p: all[0], x: 42, y: 38, s: 104, c: ["#FFF0C2", "#F07F2A", "#F2A08A"] },
    { p: all[1], x: 18, y: 62, s: 78, c: ["#FFF0C2", "#F5A05A", "#F6D6C4"] },
    { p: all[2], x: 72, y: 66, s: 74, c: ["#FFF1F4", "#F2A3C0", "#B7B4E8"] },
    { p: all[3], x: 30, y: 84, s: 64, c: ["#FFF1F4", "#B7B4E8", "#A9C0EE"] },
    { p: all[4], x: 64, y: 88, s: 52, c: ["#FFD7A0", "#F8B98C", "#F4D7C6"] },
  ]

  return (
    <div className="screen with-tabs">
      <Sky style={{ height: SKY, flex: "none" }}>
        <div style={{ position: "absolute", top: 22, left: 22 }}>
          <p className="t-label">같이 띄운 해</p>
          <p className="t-caption muted">이번 주, 이어서 채운 날</p>
        </div>
        {bubbles.map((b) => (
          <div key={b.p.name} className="friend" style={{ width: b.s * k, height: b.s * k, left: `calc(${b.x}% - ${(b.s * k) / 2}px)`, top: `calc(${b.y}% - ${(b.s * k) / 2}px)`, background: orbGradient(b.c), fontSize: k < 0.8 ? 11 : 13 }}>
            <span>
              {b.p.name}
              <small>{b.p.days}일</small>
            </span>
          </div>
        ))}
      </Sky>

      <div className="panel" style={{ flex: 1, display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 8 }}>
          <p className="t-display">{myRank}</p>
          <p className="t-title muted" style={{ fontWeight: 400, marginBottom: 18 }}>
            위
          </p>
          <div style={{ marginLeft: "auto", marginBottom: 20, textAlign: "right" }}>
            <p className="t-title">{above ? `${myRank - 1}위까지 ${Math.max(1, above.days - myDays)}일 남았어요` : "지금 1위예요"}</p>
            <p className="t-caption muted">원이 클수록 오래 이어 쌓은 친구예요</p>
          </div>
        </div>
        <div style={{ borderTop: "var(--stroke-line)" }}>
          {view.map((p) => {
            const r = all.indexOf(p) + 1
            const me = "me" in p
            return (
              <div key={p.name} className="row">
                <span className="t-body muted" style={{ width: 18 }}>
                  {r}
                </span>
                <span className="t-title" style={{ flex: 1 }}>
                  {p.name}
                  {me ? " (나)" : ""}
                </span>
                <span className={`t-title ${me ? "orange" : ""}`}>{p.days}일</span>
              </div>
            )
          })}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: "auto", paddingTop: 20 }}>
          <div style={{ flex: 1 }}>
            <p className="t-title">친구와 함께 띄우기</p>
            <p className="t-caption muted">
              링크를 보내면 매주 월요일에
              <br />새 순위가 시작돼요
            </p>
          </div>
          <button className="btn btn-ink" style={{ width: 96, height: 44 }} onClick={onInvite}>
            초대
          </button>
        </div>
      </div>
    </div>
  )
}
