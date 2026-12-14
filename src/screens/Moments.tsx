import { Btn, Glow, Horizon, MUTED, Rect, Reflections, SKY, Stage, SUN_GOLDEN, SUN_RISE, T } from "../components"
import type { Stamp } from "../lib/types"
import { ORDINAL, countByDay, fullStreak, keyOf, objParticle } from "../lib/time"

/** v15-02 도장 순간 */
export function Moment({ stamp, onWrite, onClose }: { stamp: Stamp; onWrite: () => void; onClose: () => void }) {
  const n = stamp.level
  return (
    <div className="overlay">
      <Stage height={844} bg={SKY}>
        <Rect x={0} y={0} w={390} h={844} bg={SKY} />
        <Glow w={390} h={844} cx={195} cy={309} r={230} blur={12} stops={SUN_RISE} />
        {/* 조명 판 아홉 장: 켜진 판은 흰 실선, 남은 판은 점선 */}
        <svg width={390} height={844} style={{ position: "absolute", left: 0, top: 0 }} aria-hidden>
          {Array.from({ length: 9 }, (_, i) => {
            const on = i < n
            return (
              <circle
                key={i}
                cx={195}
                cy={259 - 15 * i + 115}
                r={on ? 114.4 : 114.6}
                fill="none"
                stroke="#FFFFFF"
                strokeOpacity={on ? 0.95 : 0.45}
                strokeWidth={on ? 1.2 : 0.8}
                strokeDasharray={on ? undefined : "3 4"}
              />
            )
          })}
        </svg>
        <T cx={195} y={254} size={120} weight={700} lh={140} color="#FFFFFF">
          {n}
        </T>
        <T cx={195} y={380} size={18} weight={500} color="rgba(255,255,255,0.9)">
          / 9
        </T>

        <T x={22} y={552} size={14} weight={600}>
          도장이 찍혔어요
        </T>
        <div style={{ position: "absolute", left: 22, top: 578, fontSize: 30, fontWeight: 700, lineHeight: "38px", whiteSpace: "nowrap" }}>
          {ORDINAL[n]} 번째 칭찬에
          <br />
          해가 더 떠올랐어요
        </div>
        <T x={22} y={665} size={13} color="rgba(27,42,58,0.7)" maxW={346}>
          {stamp.text ? `${stamp.text.replace(/[.!?~\s]+$/, "")}${objParticle(stamp.text.replace(/[.!?~\s]+$/, ""))} 칭찬했어요` : stamp.source === "lamp" ? "조명에서 도장을 찍었어요" : "앱에서 해를 띄웠어요"}
        </T>

        {stamp.text ? (
          <Btn y={741} onClick={onClose}>
            확인
          </Btn>
        ) : (
          <>
            <Btn y={741} onClick={onWrite}>
              칭찬 한 줄 남기기
            </Btn>
            <button onClick={onClose} style={{ position: "absolute", left: 0, width: 390, top: 806, fontSize: 13, color: MUTED, padding: 6 }}>
              나중에 남길게요
            </button>
          </>
        )}
      </Stage>
    </div>
  )
}

/** v15-04 해 뜬 순간 */
export function Sunrise({ stamps, onSave, onClose }: { stamps: Stamp[]; onSave: () => void; onClose: () => void }) {
  const streak = fullStreak(stamps)
  const now = new Date()
  const ym = keyOf(now.toISOString()).slice(0, 7)
  const monthFull = [...countByDay(stamps).entries()].filter(([k, c]) => c >= 9 && k.startsWith(ym)).length
  const total = stamps.filter((s) => keyOf(s.created_at).startsWith(ym)).length
  const toNext = streak < 7 ? 7 - streak : streak < 14 ? 14 - streak : 0
  const nextName = streak < 7 ? "오로라 밤" : "노을"

  return (
    <div className="overlay">
      <Stage height={844} bands={[{ top: 0, height: 590, bg: SKY }]}>
        <Rect x={0} y={0} w={390} h={520} bg={SKY} />
        <Rect x={0} y={500} w={390} h={90} bg="linear-gradient(180deg, #F1DCCF 0%, #DCE6F1 100%)" />
        <Glow w={390} h={499} cx={196.5} cy={350.5} r={136.5} blur={5.3} stops={SUN_GOLDEN} />
        <Horizon y={499} a={0.7} />
        <Reflections top={506} gap={9} level={9} />

        <T x={22} y={54} size={14} weight={600}>
          오늘의 해가 떴어요
        </T>
        <div style={{ position: "absolute", left: 22, top: 91, fontSize: 30, fontWeight: 700, lineHeight: "normal", whiteSpace: "nowrap" }}>
          아홉 번의 칭찬으로
          <br />
          해가 다 떴어요
        </div>

        <div style={{ position: "absolute", left: 0, width: 390, top: 610, display: "flex", justifyContent: "center", gap: 80 }}>
          {[
            [`${streak}일`, "이어서 채운 날"],
            [`${monthFull}일`, "이번 달에 뜬 해"],
            [`${total}`, "쌓은 칭찬"],
          ].map(([v, l]) => (
            <div key={l} style={{ position: "relative", height: 55 }}>
              <p style={{ fontSize: 30, fontWeight: 700, lineHeight: "normal", whiteSpace: "nowrap" }}>{v}</p>
              <p style={{ position: "absolute", top: 40, fontSize: 12, color: MUTED, whiteSpace: "nowrap" }}>{l}</p>
            </div>
          ))}
        </div>
        <Rect x={22} y={685} w={346} h={1} bg="#C9D6E2" />
        <T x={22} y={702} size={13}>
          {toNext > 0 ? `${toNext}일 이어 채우면 ${nextName} 빛이 열려요` : "모든 빛이 열렸어요"}
        </T>
        <Btn x={22} y={741} w={161} kind="line" onClick={onSave}>
          해 저장
        </Btn>
        <Btn x={207} y={741} w={161} kind="ink" onClick={onClose}>
          확인
        </Btn>
      </Stage>
    </div>
  )
}
