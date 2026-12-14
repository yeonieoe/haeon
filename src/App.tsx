import { useCallback, useEffect, useRef, useState } from "react"
import { INK, Logo, Screen, TabBar, type Tab, type ThemeKey } from "./components"
import { useHaeon } from "./lib/useHaeon"
import type { PraiseInput, Stamp } from "./lib/types"
import { fullStreak } from "./lib/time"
import { Today } from "./screens/Today"
import { Memo } from "./screens/Memo"
import { Moment, Sunrise } from "./screens/Moments"
import { Record } from "./screens/Record"
import { Light } from "./screens/Light"
import { Together } from "./screens/Together"

type Overlay = { kind: "memo"; editing: Stamp | null } | { kind: "moment"; stamp: Stamp } | { kind: "sunrise" } | null

/** 해온 앱 (폰 틀 안) */
export default function HaeonApp() {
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

  // 폰 틀 크기 재기
  const phone = useRef<HTMLElement>(null)
  const [size, setSize] = useState({ w: 390, h: 844, top: 0 })
  useEffect(() => {
    const el = phone.current
    if (!el) return
    // 상태바 높이(safe area) 재기
    const probe = document.createElement("div")
    probe.style.cssText = "position:fixed;top:0;left:0;width:0;height:env(safe-area-inset-top);visibility:hidden;pointer-events:none"
    document.body.appendChild(probe)
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight, top: probe.offsetHeight }))
    ro.observe(el)
    return () => {
      ro.disconnect()
      probe.remove()
    }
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
    <Screen.Provider value={size}>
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
              say(ok ? `밝기를 ${Math.round((b / 150) * 100)}%로 맞췄어요` : "조명에 보내지 못했어요")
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
              const url = window.location.origin + window.location.pathname + "?view=app"
              void navigator.clipboard?.writeText(url).then(
                () => say("초대 링크를 복사했어요"),
                () => say(url),
              )
            }}
          />
        )}
        <TabBar tab={tab} onTab={setTab} />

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
            onSave={() => {
              setOverlay(null)
              setTab("record")
              say("오늘의 해를 기록에 담았어요")
            }}
            onClose={() => setOverlay(null)}
          />
        )}

        {toast && (
          <div className="toast" role="status">
            {toast}
          </div>
        )}

        {(opening || !h.ready) && <Opening fading={!opening && h.ready} />}
      </main>
    </Screen.Provider>
  )
}

/** v15-00 오프닝 */
function Opening({ fading }: { fading: boolean }) {
  return (
    <div
      className="overlay"
      style={{
        zIndex: 50,
        background: "linear-gradient(180deg, #A7B2E4 0%, #BCD3EE 50%, #EED7CD 85%, #F0BD9F 100%)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        animation: fading ? "fade 400ms forwards" : undefined,
      }}
    >
      <Logo size={61.8} />
      <p style={{ marginTop: 12, fontSize: 17, fontWeight: 600, color: "#FFFFFF" }}>해 온 만큼, 해가 떠요</p>
      <p style={{ position: "absolute", bottom: 72, left: 0, right: 0, textAlign: "center", fontSize: 13, fontWeight: 500, color: INK, opacity: 0.7 }}>해온 조명에 연결하고 있어요</p>
    </div>
  )
}
