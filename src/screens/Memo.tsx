import { useState } from "react"
import { Btn, Chip, Glow, Horizon, INK, MUTED, Rect, SKY, Stage, SUN_RISE, T } from "../components"
import type { PraiseInput, Stamp } from "../lib/types"
import { ORDINAL } from "../lib/time"

const ROUTINES = ["공부", "운동", "생활", "관계"]
const MOODS = ["뿌듯", "홀가분", "신남", "보통"]
const MAX = 40
const CHIP_X = [22, 94, 166, 238, 310]

type Props = {
  nextLevel: number
  editing: Stamp | null
  busy: boolean
  onSubmit: (p: PraiseInput) => void
  onClose: () => void
}

/** v15-03 칭찬 메모 */
export function Memo({ nextLevel, editing, busy, onSubmit, onClose }: Props) {
  const [text, setText] = useState(editing?.text ?? "")
  const [routine, setRoutine] = useState<string | null>(editing?.routine ?? null)
  const [mood, setMood] = useState<string | null>(editing?.mood ?? null)
  const [routines, setRoutines] = useState(ROUTINES)
  const [moods, setMoods] = useState(MOODS)
  const n = editing ? editing.level : nextLevel

  const addTo = (list: string[], set: (v: string[]) => void, pick: (v: string) => void) => {
    const v = window.prompt("새로 추가할 이름을 적어 주세요")?.trim().slice(0, 4)
    if (!v) return
    if (!list.includes(v)) set([...list.slice(0, 3), v])
    pick(v)
  }

  return (
    <div className="overlay">
      <Stage height={844} bands={[{ top: 0, height: 220, bg: SKY }]}>
        <Rect x={0} y={0} w={390} h={220} bg={SKY} />
        <Glow w={390} h={220} cx={288} cy={240} r={110} blur={8} stops={SUN_RISE} />
        <Horizon y={219} />
        <T x={22} y={54} size={14} weight={600}>
          {ORDINAL[n] ?? n} 번째 칭찬
        </T>
        <button onClick={onClose} style={{ position: "absolute", right: 22, top: 50, fontSize: 14, fontWeight: 600, color: INK, padding: 4 }}>
          닫기
        </button>

        <div style={{ position: "absolute", left: 22, top: 249, fontSize: 30, fontWeight: 700, color: "#808DCC", lineHeight: "normal" }}>
          오늘 해낸 일 중에
          <br />
          가장 뿌듯한 건
          <br />
          뭐였나요?
        </div>

        <input
          value={text}
          maxLength={MAX}
          placeholder="미뤄뒀던 방청소를 했다."
          onChange={(e) => setText(e.target.value)}
          aria-label="칭찬 한 줄"
          style={{ position: "absolute", left: 26, top: 412, width: 338, height: 34, padding: "0 5px", border: "none", background: "transparent", outline: "none", fontSize: 15, fontWeight: 500, color: INK }}
        />
        <Rect x={26} y={448} w={338} h={1.2} bg={INK} />
        <T r={22} y={462} size={12} color={MUTED}>
          {text.length} / {MAX}
        </T>

        <T x={22} y={562} size={13} weight={600} color={MUTED}>
          루틴
        </T>
        {routines.map((r, i) => (
          <Chip key={r} x={CHIP_X[i]} y={584} on={routine === r} onClick={() => setRoutine(routine === r ? null : r)}>
            {r}
          </Chip>
        ))}
        <Chip x={CHIP_X[4]} y={584} on={false} onClick={() => addTo(routines, setRoutines, setRoutine)}>
          + 추가
        </Chip>

        <T x={22} y={640} size={13} weight={600} color={MUTED}>
          기분
        </T>
        {moods.map((m, i) => (
          <Chip key={m} x={CHIP_X[i]} y={662} on={mood === m} onClick={() => setMood(mood === m ? null : m)}>
            {m}
          </Chip>
        ))}
        <Chip x={CHIP_X[4]} y={662} on={false} onClick={() => addTo(moods, setMoods, setMood)}>
          + 추가
        </Chip>

        <Btn y={741} disabled={busy} onClick={() => onSubmit({ text: text.trim(), routine, mood })}>
          {editing ? "칭찬 남기기" : busy ? "조명에 보내는 중" : "해 띄우기"}
        </Btn>
      </Stage>
    </div>
  )
}
