import { useState } from "react"
import { Sky, clamp, useScreenH } from "../components"
import type { PraiseInput, Stamp } from "../lib/types"
import { ORDINAL } from "../lib/time"

const ROUTINES = ["공부", "운동", "생활", "관계"]
const MOODS = ["뿌듯", "홀가분", "신남", "보통"]
const MAX = 40

type Props = {
  /** 새로 해 띄우기면 다음 칸 번호, 이미 찍힌 도장에 남기면 그 도장 */
  nextLevel: number
  editing: Stamp | null
  busy: boolean
  onSubmit: (p: PraiseInput) => void
  onClose: () => void
}

export function Memo({ nextLevel, editing, busy, onSubmit, onClose }: Props) {
  const [text, setText] = useState(editing?.text ?? "")
  const [routine, setRoutine] = useState<string | null>(editing?.routine ?? null)
  const [mood, setMood] = useState<string | null>(editing?.mood ?? null)
  const n = editing ? editing.level : nextLevel
  const H = useScreenH()
  const SKY = clamp(H * 0.22, 110, 190)

  return (
    <div className="overlay" style={{ background: "var(--paper)", overflowY: "auto" }}>
      <Sky style={{ height: SKY, flex: "none" }}>
        <div style={{ position: "absolute", top: 22, left: 22, right: 22, display: "flex", justifyContent: "space-between" }}>
          <p className="t-label">{ORDINAL[n] ?? n} 번째 칭찬</p>
          <button className="t-label" onClick={onClose}>
            닫기
          </button>
        </div>
        <div className="sun" style={{ width: 150, height: 150, right: 40, top: SKY - 70 }} />
      </Sky>

      <div className="panel" style={{ flex: 1, display: "flex", flexDirection: "column" }}>
        <h1 className="t-headline lavender" style={{ marginTop: 0 }}>
          오늘 해낸 일 중에
          <br />
          가장 뿌듯한 건
          <br />
          뭐였나요?
        </h1>

        <label style={{ marginTop: H < 760 ? 18 : 32 }}>
          <span className="t-label" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden" }}>
            칭찬 한 줄
          </span>
          <input
            className="underline"
            value={text}
            maxLength={MAX}
            placeholder="예) 미뤄뒀던 방청소를 했다"
            onChange={(e) => setText(e.target.value)}
          />
        </label>
        <p className="t-caption muted-2" style={{ textAlign: "right", marginTop: 8 }}>
          {text.length} / {MAX}
        </p>

        <p className="t-label muted" style={{ marginTop: H < 760 ? 16 : 28, marginBottom: 8 }}>
          루틴
        </p>
        <div className="chips">
          {ROUTINES.map((r) => (
            <button key={r} className={`chip ${routine === r ? "on" : ""}`} onClick={() => setRoutine(routine === r ? null : r)}>
              {r}
            </button>
          ))}
        </div>

        <p className="t-label muted" style={{ marginTop: 18, marginBottom: 8 }}>
          기분
        </p>
        <div className="chips">
          {MOODS.map((m) => (
            <button key={m} className={`chip ${mood === m ? "on" : ""}`} onClick={() => setMood(mood === m ? null : m)}>
              {m}
            </button>
          ))}
        </div>

        <div style={{ marginTop: "auto", paddingTop: 28 }}>
          <button className="btn btn-primary" disabled={busy} onClick={() => onSubmit({ text: text.trim(), routine, mood })}>
            {editing ? "칭찬 남기기" : busy ? "조명에 보내는 중" : "해 띄우기"}
          </button>
        </div>
      </div>
    </div>
  )
}
