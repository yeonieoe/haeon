# 해온 HAEON

해 온 만큼, 해가 떠요. 하루의 작은 성취를 아홉 번 쌓아 해를 띄우는 칭찬 조명과, 그 조명을 함께 보고 움직이는 앱이에요.

- 앱: https://yeonieoe.github.io/haeon/
- 디자인프로토타이핑 26-2 · Track B · 2023220033 이서연

## 어떻게 이어져 있나요

```
조명 (Arduino Uno, FSR402 + WS2812B)
   │  USB 시리얼 9600
노트북 · bridge/bridge.py (Python)
   │  Supabase (lamp_state · stamps · commands)
앱 (React + Vite, GitHub Pages)
```

- 조명 위 도장을 누르면 `STAMP n` → Supabase `stamps`, `lamp_state` → 앱 화면의 해가 1초 안에 떠올라요.
- 앱에서 **해 띄우기**를 누르면 `commands`에 `S`가 쌓이고 → 연결 프로그램이 조명에 보내 판이 한 장 켜져요.
- 빛 탭의 밝기(`B0~255`)와 조명 비우기(`R`)도 같은 길로 조명에 가요.

## 쓴 도구

GitHub (코드, 배포), Supabase (실시간 데이터), Python (조명 연결 프로그램), Arduino

## 폴더

| 경로 | 내용 |
|---|---|
| `src/` | 앱 화면 (오늘 · 기록 · 빛 · 함께) |
| `src/styles.css` | 디자인 시스템 토큰 (색, 글자, 간격, 모서리) |
| `bridge/bridge.py` | 조명 ↔ Supabase 연결 프로그램 |
| `supabase/setup.sql` | Supabase 표 만들기 |
| `.github/workflows/deploy.yml` | GitHub Pages 자동 배포 |
