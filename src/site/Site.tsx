import { useEffect, useRef, useState, type CSSProperties } from "react"
import { Glow, Logo, type Stop } from "../components"

/** 해온 웹사이트
 *  Figma 웹사이트 프레임(1440 × 16753)을 구역별 이미지로 쌓고,
 *  첫 화면(해 떠오르기)과 메뉴·앱 QR·맨 위로는 코드로 올렸어요. */

const W = 1440
const H = 16753
// 구역 높이 (Figma 좌표에서 자른 위치 그대로, 합 = 16753)
const SECTIONS = [886, 380, 1444, 1052, 1520, 772, 1438, 483, 1203, 393, 729, 740, 750, 710, 555, 1358, 494, 390, 556, 520, 380]
const BASE = import.meta.env.BASE_URL
// 이미지를 바꾸면 이 숫자를 올려요 (브라우저가 예전 이미지를 기억하지 않게)
const IMG_V = "v2-1216"
const ANCHOR = { about: 2587, service: 8091, system: 13055 }

/** Figma 좌표 → 페이지 비율 */
const at = (x: number, y: number, w: number, h: number): CSSProperties => ({
  position: "absolute",
  left: `${(x / W) * 100}%`,
  top: `${(y / H) * 100}%`,
  width: `${(w / W) * 100}%`,
  height: `${(h / H) * 100}%`,
})

export default function Site({ onOpenApp }: { onOpenApp: () => void }) {
  const page = useRef<HTMLDivElement>(null)

  const go = (y: number) => {
    const el = page.current
    if (!el) return
    const top = el.getBoundingClientRect().top + window.scrollY + (y / H) * el.clientHeight - 24
    window.scrollTo({ top, behavior: "smooth" })
  }

  // 스크롤하면 구역이 아래에서 살짝 올라오며 나타나요
  useEffect(() => {
    const els = page.current?.querySelectorAll<HTMLElement>(".reveal") ?? []
    if (!("IntersectionObserver" in window)) {
      els.forEach((e) => e.classList.add("in"))
      return
    }
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in")
            io.unobserve(e.target)
          }
        }),
      { rootMargin: "0px 0px -12% 0px", threshold: 0.08 },
    )
    els.forEach((e) => io.observe(e))
    return () => io.disconnect()
  }, [])

  return (
    <div className="site">
      <div ref={page} className="site-page" style={{ aspectRatio: `${W} / ${H}` }}>
        {SECTIONS.map((h, i) => (
          <img
            key={i}
            src={`${BASE}web/s${String(i + 1).padStart(2, "0")}.jpg?${IMG_V}`}
            alt=""
            width={W}
            height={h}
            loading={i < 3 ? "eager" : "lazy"}
            decoding="async"
            className={i < 2 ? "site-slice" : "site-slice reveal"}
          />
        ))}

        <Hero onNav={go} />

        {/* 오늘의 해 띄우기: 문장이나 QR 을 누르면 앱으로 */}
        <button className="hit" style={at(60, 15853 + 76, 460, 204)} onClick={onOpenApp} aria-label="앱 열기" />
        <a
          className="hit"
          style={at(1101, 15853 + 82, 239, 239)}
          href={`${BASE}?view=app`}
          aria-label="해온 앱 QR 코드, 눌러서 앱 열기"
          onClick={(e) => {
            e.preventDefault()
            onOpenApp()
          }}
        />

        {/* 푸터: 맨 위로 */}
        <button className="hit" style={at(1316, 16373 + 318, 84, 28)} onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} aria-label="Back to top" />
      </div>
    </div>
  )
}

/* ---------- 첫 화면: 해가 수평선 위로 떠오르고, 물 위 빛 줄이 하나씩 차올라요 ---------- */
const HERO_H = 886
const SUN: Stop[] = [[0, "#FFF0C2"], [0.28, "#FFC04A"], [0.55, "#F07F2A", 0.7], [0.8, "#F2A08A", 0.4], [1, "#F2A08A", 0]]
// 수면 빛 줄 9개 (Figma 947:87 ~ 947:95)
const LINES: [number, number, string][] = [
  [339, 760, "239,138,74"],
  [374, 690, "236,122,32"],
  [409, 620, "239,138,74"],
  [444, 550, "243,143,50"],
  [479, 480, "245,154,60"],
  [514, 410, "247,166,72"],
  [549, 340, "249,178,86"],
  [584, 270, "251,190,102"],
  [619, 200, "253,203,120"],
]
const NAV: [string, keyof typeof ANCHOR, number, number][] = [
  ["About", "about", 1157, 700],
  ["Service", "service", 1219, 500],
  ["Design System", "system", 1289, 500],
]

function Hero({ onNav }: { onNav: (y: number) => void }) {
  const box = useRef<HTMLDivElement>(null)
  const [s, setS] = useState(1)
  useEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(() => setS(el.clientWidth / W))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  return (
    <div ref={box} className="hero" style={{ position: "absolute", left: 0, top: 0, width: "100%", height: `${(HERO_H / H) * 100}%`, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: HERO_H, transform: `scale(${s})`, transformOrigin: "top left" }}>
        {/* 하늘 */}
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, #A7B2E4 0px, #BCD3EE 277px, #E9DCD6 514px, #F4D7C6 791px)" }} />
        <svg className="hero-grain" width={W} height={620} aria-hidden>
          <filter id="heroGrain">
            <feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves={2} seed={3} stitchTiles="stitch" />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <rect width={W} height={620} filter="url(#heroGrain)" opacity={0.12} />
        </svg>

        {/* 해 */}
        <div className="hero-sun" style={{ position: "absolute", left: 0, top: 0 }}>
          <Glow w={W} h={HERO_H} cx={719} cy={492} r={280} stops={SUN} blur={24} noise={0.18} />
        </div>

        {/* 물과 수평선 */}
        <div style={{ position: "absolute", left: 0, top: 566, width: W, height: 189, background: "linear-gradient(180deg, #EADCD6, #CFDDEE)" }} />
        <div style={{ position: "absolute", left: 0, top: 566, width: W, height: 1, background: "rgba(27,42,58,0.6)" }} />
        {LINES.map(([x, w, c], i) => (
          <div
            key={i}
            className="hero-line"
            style={{
              position: "absolute",
              left: x,
              top: 581 + 15 * i,
              width: w,
              height: 8,
              filter: "blur(2px)",
              background: `linear-gradient(90deg, rgba(${c},0) 0%, rgb(${c}) 50%, rgba(${c},0) 100%)`,
              animationDelay: `${1.5 + i * 0.14}s`,
            }}
          />
        ))}

        {/* 아래로 종이색 페이드 */}
        <div style={{ position: "absolute", left: 0, top: 565, width: W, height: 321, background: "linear-gradient(180deg, rgba(244,243,240,0) 0%, rgba(244,243,240,0.65) 45%, #F4F3F0 62%, #F4F3F0 100%)" }} />

        {/* 로고 */}
        <div className="hero-logo" style={{ position: "absolute", left: 557, top: 85 }}>
          <span style={{ position: "absolute", left: 212, top: 28, width: 52, height: 51, borderRadius: "50%", background: "#fff", filter: "blur(13px)" }} />
          <div style={{ position: "relative", filter: "drop-shadow(0 0 5px rgba(255,255,255,0.9))" }}>
            <Logo size={107.28} />
          </div>
        </div>

        {/* 메뉴 */}
        {NAV.map(([label, key, x, weight]) => (
          <button
            key={key}
            onClick={() => onNav(ANCHOR[key])}
            style={{ position: "absolute", left: x, top: 60, fontSize: 15, lineHeight: "18px", fontWeight: weight, color: weight === 700 ? "#1B2A3A" : "rgba(27,42,58,0.7)", padding: 0 }}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  )
}
