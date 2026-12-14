import { StrictMode, useEffect, useState } from "react"
import { createRoot } from "react-dom/client"
import HaeonApp from "./App"
import Site from "./site/Site"
import "./styles.css"

type View = "site" | "app"
const SITE_READY = true

/** 주소 하나에 탭 두 개: 웹사이트 | 앱
 *  - 휴대폰(좁은 화면)·홈 화면 앱·QR 은 앱이 먼저
 *  - 노트북은 웹사이트가 먼저, 위쪽 탭으로 앱을 열어요 */
function Root() {
  const [view, setView] = useState<View>(() => {
    const v = new URLSearchParams(window.location.search).get("view")
    if (!SITE_READY) return "app"
    if (v === "app" || v === "site") return v
    return window.innerWidth < 900 ? "app" : "site"
  })
  const [wide, setWide] = useState(window.innerWidth >= 900)

  useEffect(() => {
    const on = () => setWide(window.innerWidth >= 900)
    window.addEventListener("resize", on)
    return () => window.removeEventListener("resize", on)
  }, [])

  const go = (v: View) => {
    setView(v)
    const u = new URL(window.location.href)
    u.searchParams.set("view", v)
    window.history.replaceState(null, "", u)
    window.scrollTo(0, 0)
  }

  useEffect(() => {
    document.documentElement.classList.toggle("app-mode", view === "app" && !wide)
  }, [view, wide])

  const tabs = (
    <nav className={`topnav${wide ? "" : " compact"}`} aria-label="보기 전환">
      <button className={view === "site" ? "on" : ""} onClick={() => go("site")}>
        웹사이트
      </button>
      <button className={view === "app" ? "on" : ""} onClick={() => go("app")}>
        앱
      </button>
    </nav>
  )

  if (view === "app" && !wide)
    return (
      <>
        <div className="app-only">
          <HaeonApp />
        </div>
        {SITE_READY && tabs}
      </>
    )

  return (
    <>
      {SITE_READY && tabs}
      {view === "site" ? (
        <Site onOpenApp={() => go("app")} />
      ) : (
        <div className="app-desk">
          <div className="app-frame">
            <HaeonApp />
          </div>
        </div>
      )}
    </>
  )
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
)
