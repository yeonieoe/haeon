import { useCallback, useEffect, useRef, useState } from "react"
import { Icon, Logo, ScreenH, Sky, type ThemeKey } from "./components"
import { useHaeon } from "./lib/useHaeon"
import type { PraiseInput, Stamp } from "./lib/types"
import { fullStreak } from "./lib/time"
import { Today } from "./screens/Today"
import { Memo } from "./screens/Memo"
import { Moment, Sunrise } from "./screens/Moments"
import { Record } from "./screens/Record"
import { Light } from "./screens/Light"
import { Together } from "./screens/Together"

type Tab = "today" | "record" | "light" | "together"
type Overlay = { kind: "memo"; editing: Stamp | null } | { kind: "moment"; stamp: Stamp } | { kind: "sunrise" } | null

const TABS: [Tab, string][] = [
  ["today", "오늘"],
  ["record", "기록"],
  ["light", "빛"],
  ["together", "함께"],
]

export default function App() {
  const [tab, setTab] = useState<Tab>("today")
  const [overlay, setOverlay] = useState<Overlay>(null)
  const [opening, setOpening] = useState(true)
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [theme, setTheme] = useState<ThemeKey>(() => {
    try {
      return (localStorage.getItem("haeon-theme") as ThemeKey) || "sunrise"
    } catch {
      return "sunrise"
    }
  })

  const say = useCallback((msg: string) => {
    setToast(msg)
    window.setTimeout(() => setToast(null), 2600)
  }, [])

  const pendingId = useRef(0)
  const onNewStamp = useCallback((s: Stamp) => {
    pendingId.current++
    setBusy(false)
    setOverlay(s.level >= 9 ? { kind: "sunrise" } : { kind: "moment", stamp: s })
  }, [])

  const h = useHaeon(onNewStamp)
  const phone = useRef<HTMLElement>(null)
  const [screenH, setScreenH] = useState(844)
  useEffect(() => {
    const el = phone.current
    if (!el) return
    const ro = new ResizeObserver(() => setScreenH(el.clientHeight))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    const t = window.setTimeout(() => setOpening(false), 1600)
    return () => window.clearTimeout(t)
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem("haeon-theme", theme)
    } catch {
      /* 저장이 안 되는 브라우저는 그냥 넘어가요 */
    }
  }, [theme])

  const submitPraise = async (p: PraiseInput) => {
    if (overlay?.kind === "memo" && overlay.editing) {
      const ok = await h.savePraise(overlay.editing.id, p)
      setOverlay(null)
      say(ok ? "칭찬을 남겼어요" : "저장하지 못했어요. 다시 눌러 주세요")
      return
    }
    const myId = ++pendingId.current
    setBusy(true)
    const ok = await h.raiseSun(p.text || p.routine || p.mood ? p : null)
    if (!ok) {
      setBusy(false)
      say("조명에 보내지 못했어요. 인터넷 연결을 확인해 주세요")
      return
    }
    if (h.live && !h.connected) say("조명이 연결되면 바로 켜져요")
    window.setTimeout(() => {
      if (pendingId.current !== myId) return
      setBusy(false)
      setOverlay(null)
      say("조명이 아직 답하지 않았어요. 노트북 연결 프로그램을 확인해 주세요")
    }, 6000)
  }

  const streak = fullStreak(h.stamps)

  return (
    <div className="shell">
      <aside className="side">
        <Logo size={72} color="var(--ink)" />
        <p className="t-headline">해 온 만큼, 해가 떠요</p>
        <p className="t-body muted">
          조명 위 도장을 누르면 판이 한 장씩 켜지고, 이 화면의 해도 함께 떠올라요. 앱에서 해를 띄우면 조명이 같이 켜져요.
        </p>
        <p className="t-caption muted">휴대폰으로 열면 화면 전체로 볼 수 있어요</p>
      </aside>

      <ScreenH.Provider value={screenH}>
      <main className="phone" ref={phone}>
        {tab === "today" && (
          <Today
            lamp={h.lamp}
            stamps={h.stamps}
            connected={h.connected}
            live={h.live}
            theme={theme}
            onRaise={() => setOverlay({ kind: "memo", editing: null })}
            onSunrise={() => setOverlay({ kind: "sunrise" })}
          />
        )}
        {tab === "record" && <Record stamps={h.stamps} />}
        {tab === "light" && (
          <Light
            lamp={h.lamp}
            streak={streak}
            theme={theme}
            setTheme={setTheme}
            onApply={async (b) => {
              const ok = await h.setBrightness(b)
              say(ok ? `밝기를 ${Math.round((b / 255) * 100)}%로 맞췄어요` : "조명에 보내지 못했어요")
            }}
            onClear={async () => {
              const ok = await h.clearLamp()
              say(ok ? "조명을 비웠어요. 새 해를 띄워 볼까요?" : "조명에 보내지 못했어요")
            }}
          />
        )}
        {tab === "together" && (
          <Together
            myDays={streak}
            onInvite={() => {
              void navigator.clipboard?.writeText(window.location.href).then(
                () => say("초대 링크를 복사했어요"),
                () => say(window.location.href),
              )
            }}
          />
        )}

        <nav className="tabbar" aria-label="메뉴">
          {TABS.map(([k, label]) => (
            <button key={k} className={tab === k ? "on" : ""} aria-current={tab === k ? "page" : undefined} onClick={() => setTab(k)}>
              {Icon[k]}
              <span className="t-tab">{label}</span>
            </button>
          ))}
        </nav>

        {overlay?.kind === "memo" && (
          <Memo nextLevel={Math.min(9, h.lamp.level + 1)} editing={overlay.editing} busy={busy} onSubmit={submitPraise} onClose={() => setOverlay(null)} />
        )}
        {overlay?.kind === "moment" && (
          <Moment
            stamp={h.stamps.find((s) => s.id === overlay.stamp.id) ?? overlay.stamp}
            onWrite={() => setOverlay({ kind: "memo", editing: overlay.stamp })}
            onClose={() => setOverlay(null)}
          />
        )}
        {overlay?.kind === "sunrise" && (
          <Sunrise
            stamps={h.stamps}
            onRecord={() => {
              setOverlay(null)
              setTab("record")
            }}
            onClose={() => setOverlay(null)}
          />
        )}

        {toast && (
          <div className="toast" role="status">
            {toast}
          </div>
        )}

        {(opening || !h.ready) && (
          <Sky
            className="overlay"
            style={{
              zIndex: 50,
              alignItems: "center",
              justifyContent: "center",
              background: "linear-gradient(180deg, var(--sky-top) 0%, var(--sky-mid) 40%, var(--sky-haze) 75%, var(--sky-horizon) 100%)",
              animation: !opening && h.ready ? "fade 400ms forwards" : undefined,
            }}
          >
            <Logo size={64} />
            <p className="t-body white" style={{ marginTop: 14 }}>
              해 온 만큼, 해가 떠요
            </p>
            <p className="t-caption" style={{ position: "absolute", bottom: 48 }}>
              해온 조명에 연결하고 있어요
            </p>
          </Sky>
        )}
      </main>
      </ScreenH.Provider>
    </div>
  )
}
