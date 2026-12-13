"""
해온 HAEON 연결 프로그램 (노트북에서 실행)

조명(아두이노, USB 시리얼) <-> Supabase 를 이어줘요.
  - 조명에서 도장을 누르면  : STAMP n  -> stamps 표에 한 줄, lamp_state.level = n
  - 1.5초 꾹 눌러 비우면     : RESET    -> lamp_state.level = 0
  - 앱에서 해 띄우기/밝기 등 : commands 표 -> 조명에 S / R / B40 전송

필요한 것: pyserial 하나 (Supabase 는 파이썬 기본 기능으로 직접 불러요)
실행:  python bridge.py      (끝낼 때 Ctrl+C)
설정:  haeon/.env 에 VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY
"""

import json
import os
import ssl
import sys
import threading
import time
import urllib.error
import urllib.request
from collections import deque
from datetime import datetime, timezone
from pathlib import Path

try:
    from serial import Serial
    from serial.tools import list_ports
except ImportError:
    sys.exit("pyserial 이 없어요. 설명서의 'pip install pyserial' 을 먼저 해주세요.")

BAUD = 9600
POLL_SEC = 0.25          # 앱 명령 확인 간격
HEARTBEAT_SEC = 3        # 연결 표시 갱신 간격
PENDING_TTL = 4          # 앱에서 보낸 칭찬이 조명 응답을 기다리는 시간(초)


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def log(msg: str) -> None:
    print(f"[{datetime.now().strftime('%H:%M:%S')}] {msg}", flush=True)


def load_env():
    here = Path(__file__).resolve().parent
    for p in (here / ".env", here.parent / ".env"):
        if p.exists():
            for line in p.read_text(encoding="utf-8").splitlines():
                line = line.strip()
                if line and not line.startswith("#") and "=" in line:
                    k, v = line.split("=", 1)
                    os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))
    url = (os.getenv("VITE_SUPABASE_URL") or "").strip().rstrip("/")
    key = (os.getenv("VITE_SUPABASE_ANON_KEY") or "").strip()
    if not url or not key:
        sys.exit("haeon/.env 에 VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY 를 넣어주세요.")
    return url, key


def ssl_context():
    try:
        import certifi  # 있으면 이걸로 인증서를 확인해요
        return ssl.create_default_context(cafile=certifi.where())
    except ImportError:
        return ssl.create_default_context()


class Rest:
    """Supabase REST 를 파이썬 기본 기능으로 부르는 작은 도우미"""

    def __init__(self, url, key):
        self.base = url + "/rest/v1/"
        self.headers = {
            "apikey": key,
            "Authorization": f"Bearer {key}",
            "Content-Type": "application/json",
        }
        self.ctx = ssl_context()

    def call(self, method, path, body=None, want=False):
        data = json.dumps(body).encode() if body is not None else None
        headers = dict(self.headers)
        headers["Prefer"] = "return=representation" if want else "return=minimal"
        req = urllib.request.Request(self.base + path, data=data, method=method, headers=headers)
        with urllib.request.urlopen(req, timeout=6, context=self.ctx) as r:
            raw = r.read()
        return json.loads(raw) if raw else None

    def get(self, path):
        return self.call("GET", path, want=True) or []

    def patch(self, path, body):
        self.call("PATCH", path, body)

    def post(self, path, body):
        self.call("POST", path, body)


def find_port() -> str:
    ports = [p.device for p in list_ports.comports()
             if p.device and ("usbmodem" in p.device or "usbserial" in p.device or "ttyACM" in p.device)]
    if not ports:
        sys.exit("아두이노를 찾지 못했어요. USB를 꽂고, VS Code 시리얼 모니터는 꺼주세요.")
    return ports[0]


class Bridge:
    def __init__(self, db: Rest, ser: Serial):
        self.db = db
        self.ser = ser
        self.lock = threading.Lock()
        self.pending = deque()      # (보낸 시각, payload)
        self.level = 0
        self.running = True

    # ---------- Supabase ----------
    def set_state(self, **fields):
        fields["updated_at"] = now_iso()
        fields["seen_at"] = now_iso()
        try:
            self.db.patch("lamp_state?id=eq.1", fields)
        except Exception as e:
            log(f"상태 저장 실패: {e}")

    def heartbeat(self):
        try:
            self.db.patch("lamp_state?id=eq.1", {"seen_at": now_iso()})
        except Exception as e:
            log(f"연결 표시 실패: {e}")

    # ---------- Serial ----------
    def send(self, text: str):
        with self.lock:
            self.ser.write((text + "\n").encode())
            self.ser.flush()
        log(f"조명으로 -> {text}")

    def restore(self):
        """아두이노는 USB 연결 때 처음부터 다시 켜지므로, 저장된 상태로 되돌려요."""
        try:
            rows = self.db.get("lamp_state?id=eq.1&select=*")
            row = rows[0] if rows else None
        except Exception as e:
            log(f"상태 불러오기 실패: {e}")
            row = None
        if row:
            self.level = int(row.get("level") or 0)
            bright = int(row.get("brightness") or 40)
            self.send(f"B{bright}")
            time.sleep(0.15)
            if self.level > 0:
                self.send(f"L{self.level}")
        self.set_state(level=self.level)

    def on_line(self, line: str):
        if not line:
            return
        log(f"조명에서 <- {line}")
        if line.startswith("READY"):
            self.restore()
        elif line.startswith("STAMP"):
            try:
                n = int(line.split()[1])
            except (IndexError, ValueError):
                return
            self.level = n
            payload, source = None, "lamp"
            cutoff = time.time() - PENDING_TTL
            while self.pending and self.pending[0][0] < cutoff:
                self.pending.popleft()
            if self.pending:
                _, payload = self.pending.popleft()
                source = "app"
            row = {"level": n, "source": source}
            if payload:
                for k in ("text", "routine", "mood"):
                    if payload.get(k):
                        row[k] = payload[k]
            try:
                self.db.post("stamps", row)
            except Exception as e:
                log(f"도장 저장 실패: {e}")
            self.set_state(level=n)
        elif line.startswith("RESET"):
            self.level = 0
            self.pending.clear()
            self.set_state(level=0)
        elif line.startswith("LEVEL"):
            try:
                self.level = int(line.split()[1])
                self.set_state(level=self.level)
            except (IndexError, ValueError):
                pass

    def reader(self):
        buf = b""
        while self.running:
            try:
                chunk = self.ser.read(64)
            except Exception as e:
                log(f"시리얼 읽기 오류: {e}")
                self.running = False
                break
            if not chunk:
                continue
            buf += chunk
            while b"\n" in buf:
                raw, buf = buf.split(b"\n", 1)
                self.on_line(raw.decode("utf-8", errors="ignore").strip())

    # ---------- commands ----------
    def clear_old_commands(self):
        """프로그램을 켜기 전에 쌓인 명령은 실행하지 않아요."""
        try:
            self.db.patch("commands?done=eq.false", {"done": True})
        except Exception as e:
            log(f"이전 명령 정리 실패: {e}")

    def poll_commands(self):
        try:
            rows = self.db.get("commands?done=eq.false&order=id.asc&limit=10&select=*")
        except Exception as e:
            log(f"명령 확인 실패: {e}")
            return
        for c in rows:
            cmd = (c.get("cmd") or "").strip().upper()
            try:
                self.db.patch(f"commands?id=eq.{c['id']}", {"done": True})
            except Exception as e:
                log(f"명령 완료 표시 실패: {e}")
            if cmd == "S":
                if self.level >= 9:
                    log("이미 아홉 칸이 다 켜져 있어요. 한 칸 켜기는 건너뛸게요.")
                    continue
                self.pending.append((time.time(), c.get("payload") or {}))
                self.send("S")
            elif cmd == "R":
                self.send("R")
            elif cmd.startswith("B"):
                try:
                    b = max(5, min(255, int(cmd[1:])))
                except ValueError:
                    continue
                self.send(f"B{b}")
                self.set_state(brightness=b)
            elif cmd.startswith("L"):
                self.send(cmd)

    def run(self):
        threading.Thread(target=self.reader, daemon=True).start()
        self.clear_old_commands()
        last_beat = 0.0
        while self.running:
            self.poll_commands()
            if time.time() - last_beat > HEARTBEAT_SEC:
                self.heartbeat()
                last_beat = time.time()
            time.sleep(POLL_SEC)


def main():
    url, key = load_env()
    db = Rest(url, key)
    try:
        db.get("lamp_state?id=eq.1&select=id")
    except urllib.error.HTTPError as e:
        sys.exit(f"Supabase 에 접속했지만 오류가 났어요 ({e.code}). setup.sql 을 실행했는지 확인해 주세요.")
    except Exception as e:
        sys.exit(f"Supabase 에 접속하지 못했어요: {e}")
    port = find_port()
    log(f"Supabase 연결, 조명 포트 {port}")
    with Serial(port, BAUD, timeout=0.1) as ser:
        bridge = Bridge(db, ser)
        try:
            bridge.run()
        except KeyboardInterrupt:
            log("연결 프로그램을 끝낼게요.")
            bridge.running = False


if __name__ == "__main__":
    main()
