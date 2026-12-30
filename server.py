"""
Aso'nun Boardgamesi — Zero-dependency Python 3.11 asyncio Multi-Game Server.
Hosts multiple tabletop games under one roof (Pati Mafyası, HavPoly, ...):
  - Static file serving for the web UI
  - REST JSON API for creating/joining multi-game rooms & game actions
  - Real-time Server-Sent Events (SSE) push stream per player
  - Automated AI bot runner + timers per game engine
"""

from __future__ import annotations

import asyncio
import gzip
import json
import mimetypes
import os
import random
import re
import socket
import subprocess
import sys
import threading
import time
import webbrowser
from pathlib import Path
from typing import Any
from urllib.parse import parse_qs, urlparse

from engine.hub import HubRoom
from engine.registry import DEFAULT_GAME_MODE, PLATFORM_NAME, list_games_public

IS_FROZEN = bool(getattr(sys, "frozen", False))
BASE_DIR = Path(getattr(sys, "_MEIPASS", Path(__file__).resolve().parent))
STATIC_DIR = BASE_DIR / "static"
ROOM_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
PUBLIC_URL_STATE: dict[str, str | None] = {"url": os.environ.get("PUBLIC_URL") or None}
APP_WINDOW_STATE: dict[str, Any] = {"proc": None, "shutdown": None, "kiosk": False}


class RoomManager:
    def __init__(self) -> None:
        self.rooms: dict[str, HubRoom] = {}
        # room_code -> list of (player_id, asyncio.Queue)
        self.subscribers: dict[str, list[tuple[str, asyncio.Queue[str]]]] = {}

    def generate_code(self) -> str:
        for _ in range(50):
            code = "".join(random.choices(ROOM_ALPHABET, k=4))
            if code not in self.rooms:
                return code
        return "".join(random.choices(ROOM_ALPHABET, k=6))

    def create_room(
        self,
        host_name: str,
        host_avatar: str | None = None,
        game_mode: str = DEFAULT_GAME_MODE,
        host_cosmetics: dict[str, Any] | None = None,
    ) -> tuple[HubRoom, str]:
        code = self.generate_code()
        room = HubRoom(code, host_name, host_avatar, game_mode=game_mode, host_cosmetics=host_cosmetics)
        self.rooms[code] = room
        self.subscribers[code] = []
        return room, room.host_id

    def get_room(self, code: str) -> HubRoom | None:
        return self.rooms.get(code.upper())

    def subscribe(self, code: str, player_id: str) -> asyncio.Queue[str]:
        q: asyncio.Queue[str] = asyncio.Queue(maxsize=32)
        self.subscribers.setdefault(code, []).append((player_id, q))
        room = self.get_room(code)
        if room:
            room.set_player_connected(player_id, True)
        return q

    def unsubscribe(self, code: str, player_id: str, q: asyncio.Queue[str]) -> None:
        subs = self.subscribers.get(code, [])
        self.subscribers[code] = [(pid, sq) for pid, sq in subs if sq is not q]
        still_here = any(pid == player_id for pid, _ in self.subscribers.get(code, []))
        room = self.get_room(code)
        if room and not still_here:
            room.set_player_connected(player_id, False)

    def broadcast(self, room: HubRoom) -> None:
        subs = self.subscribers.get(room.code, [])
        for player_id, q in list(subs):
            payload = json.dumps(room.get_state_for_player(player_id), ensure_ascii=False)
            if q.full():
                try:
                    q.get_nowait()
                except asyncio.QueueEmpty:
                    pass
            try:
                q.put_nowait(payload)
            except asyncio.QueueFull:
                pass

    def cleanup_old_rooms(self) -> None:
        now = time.time()
        stale = [code for code, r in self.rooms.items() if now - r.updated_at > 6 * 3600]
        for code in stale:
            self.rooms.pop(code, None)
            self.subscribers.pop(code, None)


def get_lan_ips() -> list[str]:
    ips: list[str] = []
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.settimeout(0.2)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        if ip and not ip.startswith("127."):
            ips.append(ip)
        s.close()
    except Exception:
        pass
    try:
        hostname = socket.gethostname()
        for info in socket.getaddrinfo(hostname, None, socket.AF_INET):
            ip = info[4][0]
            if ip and not ip.startswith("127.") and ip not in ips:
                ips.append(ip)
    except Exception:
        pass
    return ips


manager = RoomManager()


def handle_action(room: HubRoom, player_id: str, action: str, payload: dict[str, Any]) -> None:
    room.handle_action(player_id, action, payload)


async def bot_and_timer_loop() -> None:
    """Drives bot actions and phase timers across all active games."""
    cleanup_counter = 0
    while True:
        await asyncio.sleep(0.25)
        now = time.time()
        cleanup_counter += 1
        if cleanup_counter % 240 == 0:
            manager.cleanup_old_rooms()

        for code, room in list(manager.rooms.items()):
            try:
                acted = room.tick_bots_and_timers(now)
            except Exception as exc:
                print(f"[BOT ERROR in {code}] {exc}", file=sys.stderr)
                acted = False

            if acted:
                manager.broadcast(room)


# ----------------------------------------------------------------------
# Lightweight Async HTTP + SSE Protocol Handler
# ----------------------------------------------------------------------

HTTP_STATUS = {
    200: "OK",
    204: "No Content",
    400: "Bad Request",
    404: "Not Found",
    405: "Method Not Allowed",
    500: "Internal Server Error",
}


async def send_response(
    writer: asyncio.StreamWriter,
    status: int,
    body: bytes,
    content_type: str = "application/json; charset=utf-8",
    extra_headers: str = "",
) -> None:
    reason = HTTP_STATUS.get(status, "OK")
    headers = (
        f"HTTP/1.1 {status} {reason}\r\n"
        f"Content-Type: {content_type}\r\n"
        f"Content-Length: {len(body)}\r\n"
        f"Access-Control-Allow-Origin: *\r\n"
        f"{extra_headers}"
        f"Connection: close\r\n\r\n"
    )
    writer.write(headers.encode("utf-8"))
    await writer.drain()
    # Stream in 16KB chunks so reverse SSH tunnels on Windows never stall
    chunk_size = 16384
    for offset in range(0, len(body), chunk_size):
        writer.write(body[offset : offset + chunk_size])
        await writer.drain()


async def send_json(writer: asyncio.StreamWriter, status: int, data: Any) -> None:
    body = json.dumps(data, ensure_ascii=False).encode("utf-8")
    await send_response(writer, status, body, "application/json; charset=utf-8")


async def handle_sse(
    writer: asyncio.StreamWriter,
    room: HubRoom,
    player_id: str,
) -> None:
    headers = (
        "HTTP/1.1 200 OK\r\n"
        "Content-Type: text/event-stream; charset=utf-8\r\n"
        "Cache-Control: no-cache\r\n"
        "Connection: keep-alive\r\n"
        "Access-Control-Allow-Origin: *\r\n"
        "X-Accel-Buffering: no\r\n\r\n"
    )
    writer.write(headers.encode("utf-8"))
    await writer.drain()

    q = manager.subscribe(room.code, player_id)
    try:
        # Send immediate initial state snapshot
        initial = json.dumps(room.get_state_for_player(player_id), ensure_ascii=False)
        writer.write(f"data: {initial}\n\n".encode("utf-8"))
        await writer.drain()

        while True:
            try:
                payload = await asyncio.wait_for(q.get(), timeout=18.0)
                writer.write(f"data: {payload}\n\n".encode("utf-8"))
                await writer.drain()
            except asyncio.TimeoutError:
                # Keepalive comment so proxies/mobile browsers keep SSE open
                writer.write(b": keepalive\n\n")
                await writer.drain()
    except (ConnectionResetError, BrokenPipeError, asyncio.CancelledError, OSError):
        pass
    finally:
        manager.unsubscribe(room.code, player_id, q)
        if room.code in manager.rooms:
            manager.broadcast(room)


async def handle_client(reader: asyncio.StreamReader, writer: asyncio.StreamWriter, port: int) -> None:
    try:
        raw_head = await asyncio.wait_for(reader.readuntil(b"\r\n\r\n"), timeout=10.0)
    except Exception:
        writer.close()
        return

    try:
        head_text = raw_head.decode("utf-8", errors="replace")
        lines = head_text.split("\r\n")
        request_line = lines[0].split(" ")
        if len(request_line) < 2:
            writer.close()
            return
        method, raw_target = request_line[0].upper(), request_line[1]

        headers: dict[str, str] = {}
        for line in lines[1:]:
            if ":" in line:
                k, v = line.split(":", 1)
                headers[k.strip().lower()] = v.strip()

        content_length = int(headers.get("content-length", "0") or "0")
        body_bytes = b""
        if "chunked" in headers.get("transfer-encoding", "").lower():
            chunks = bytearray()
            while True:
                size_line = await asyncio.wait_for(reader.readuntil(b"\r\n"), timeout=10.0)
                chunk_size = int(size_line.strip().split(b";")[0], 16)
                if chunk_size == 0:
                    await asyncio.wait_for(reader.readuntil(b"\r\n"), timeout=10.0)
                    break
                if len(chunks) + chunk_size > 1_000_000:
                    await send_json(writer, 400, {"error": "İstek boyutu çok büyük."})
                    writer.close()
                    return
                chunks.extend(await asyncio.wait_for(reader.readexactly(chunk_size), timeout=10.0))
                await asyncio.wait_for(reader.readexactly(2), timeout=10.0)  # trailing CRLF
            body_bytes = bytes(chunks)
        elif content_length > 0:
            if content_length > 1_000_000:
                await send_json(writer, 400, {"error": "İstek boyutu çok büyük."})
                writer.close()
                return
            body_bytes = await asyncio.wait_for(reader.readexactly(content_length), timeout=10.0)

        parsed = urlparse(raw_target)
        path = parsed.path
        query = parse_qs(parsed.query)

        if method == "OPTIONS":
            writer.write(
                b"HTTP/1.1 204 No Content\r\n"
                b"Access-Control-Allow-Origin: *\r\n"
                b"Access-Control-Allow-Methods: GET, POST, OPTIONS\r\n"
                b"Access-Control-Allow-Headers: Content-Type\r\n\r\n"
            )
            await writer.drain()
            writer.close()
            return

        # --- API Routes ---
        if path == "/health" and method in ("GET", "HEAD"):
            body = b"" if method == "HEAD" else b'{"status":"ok"}'
            await send_response(writer, 200, body, "application/json; charset=utf-8")
            writer.close()
            return

        if path == "/api/info" and method == "GET":
            await send_json(writer, 200, {
                "game": PLATFORM_NAME,
                "platform_name": PLATFORM_NAME,
                "games": list_games_public(),
                "port": port,
                "lan_ips": get_lan_ips(),
                "public_url": PUBLIC_URL_STATE["url"],
                "active_rooms": len(manager.rooms),
                "native_app": bool(APP_WINDOW_STATE.get("proc") is not None or IS_FROZEN),
                "kiosk_mode": bool(APP_WINDOW_STATE.get("kiosk")),
            })
            writer.close()
            return

        if path == "/api/quit" and method == "POST":
            await send_json(writer, 200, {"ok": True})
            writer.close()
            # Cleanly close native desktop game window & shut down EXE server (only when launched as native app!)
            proc = APP_WINDOW_STATE.get("proc")
            if proc and proc.poll() is None:
                try:
                    proc.terminate()
                except Exception:
                    pass
            shutdown_fn = APP_WINDOW_STATE.get("shutdown")
            if shutdown_fn:
                try:
                    shutdown_fn()
                except Exception:
                    pass
            return

        if path == "/api/rooms" and method == "POST":
            data = json.loads(body_bytes.decode("utf-8") or "{}")
            name = str(data.get("name", "")).strip()
            avatar_id = data.get("avatar_id")
            game_mode = str(data.get("game_mode") or DEFAULT_GAME_MODE)
            cosmetics = data.get("cosmetics") if isinstance(data.get("cosmetics"), dict) else None
            room, player_id = manager.create_room(name, avatar_id, game_mode=game_mode, host_cosmetics=cosmetics)
            await send_json(writer, 200, {
                "code": room.code,
                "player_id": player_id,
                "state": room.get_state_for_player(player_id),
            })
            writer.close()
            return

        parts = [seg for seg in path.split("/") if seg]
        if len(parts) == 4 and parts[0] == "api" and parts[1] == "rooms":
            code = parts[2].upper()
            sub = parts[3]
            room = manager.get_room(code)
            if not room:
                await send_json(writer, 404, {"error": f"'{code}' kodlu oda bulunamadı."})
                writer.close()
                return

            if sub == "join" and method == "POST":
                data = json.loads(body_bytes.decode("utf-8") or "{}")
                name = str(data.get("name", "")).strip()
                avatar_id = data.get("avatar_id")
                cosmetics = data.get("cosmetics") if isinstance(data.get("cosmetics"), dict) else None
                player = room.add_player(name, avatar_id, cosmetics=cosmetics)
                manager.broadcast(room)
                await send_json(writer, 200, {
                    "code": room.code,
                    "player_id": player.id,
                    "state": room.get_state_for_player(player.id),
                })
                writer.close()
                return

            if sub == "state" and method == "GET":
                player_id = query.get("player_id", [None])[0]
                await send_json(writer, 200, room.get_state_for_player(player_id))
                writer.close()
                return

            if sub == "events" and method == "GET":
                player_id = query.get("player_id", [""])[0]
                await handle_sse(writer, room, player_id)
                writer.close()
                return

            if sub == "action" and method == "POST":
                data = json.loads(body_bytes.decode("utf-8") or "{}")
                player_id = str(data.get("player_id", ""))
                action = str(data.get("action", ""))
                payload = data.get("payload") or {}
                handle_action(room, player_id, action, payload)
                manager.broadcast(room)
                await send_json(writer, 200, {
                    "ok": True,
                    "state": room.get_state_for_player(player_id),
                })
                writer.close()
                return

        # --- Static Files ---
        if method in ("GET", "HEAD"):
            rel = "index.html" if path in ("", "/") else path.lstrip("/")
            target_file = (STATIC_DIR / rel).resolve()
            if not str(target_file).startswith(str(STATIC_DIR.resolve())) or not target_file.is_file():
                await send_json(writer, 404, {"error": "Dosya bulunamadı."})
                writer.close()
                return
            mime, _ = mimetypes.guess_type(str(target_file))
            content_type = mime or "application/octet-stream"
            if content_type.startswith("text/") or content_type in ("application/javascript", "application/json"):
                content_type += "; charset=utf-8"
            raw = target_file.read_bytes()
            extra = "Cache-Control: public, max-age=86400\r\n" if rel.startswith("vendor/") else "Cache-Control: no-cache\r\n"
            if "gzip" in headers.get("accept-encoding", "").lower() and len(raw) > 1024:
                raw = gzip.compress(raw, compresslevel=6)
                extra += "Content-Encoding: gzip\r\n"
            await send_response(writer, 200, b"" if method == "HEAD" else raw, content_type, extra_headers=extra)
            writer.close()
            return

        await send_json(writer, 404, {"error": "Sayfa bulunamadı."})
    except ValueError as err:
        try:
            await send_json(writer, 400, {"error": str(err)})
        except Exception:
            pass
    except Exception as exc:
        print(f"[SERVER ERROR] {exc}", file=sys.stderr)
        try:
            await send_json(writer, 500, {"error": f"Sunucu hatası: {exc}"})
        except Exception:
            pass
    finally:
        try:
            writer.close()
            await writer.wait_closed()
        except Exception:
            pass


def start_online_tunnel(port: int) -> dict[str, Any]:
    """
    Starts an instant public HTTPS tunnel via built-in OpenSSH (localhost.run -> *.app.lhr.life)
    with automatic reconnect if the free tunnel session expires.
    """
    cmd = [
        "ssh",
        "-T",
        "-o", "StrictHostKeyChecking=no",
        "-o", "BatchMode=yes",
        "-o", "UserKnownHostsFile=NUL" if os.name == "nt" else "UserKnownHostsFile=/dev/null",
        "-o", "ServerAliveInterval=25",
        "-o", "ServerAliveCountMax=3",
        "-o", "ExitOnForwardFailure=yes",
        "-R", f"80:127.0.0.1:{port}",
        "nokey@localhost.run",
    ]
    url_pattern = re.compile(r"https://[a-z0-9-]+\.(?:app\.)?lhr\.life")
    holder: dict[str, Any] = {"stop": False, "proc": None}

    def _watch_loop() -> None:
        creationflags = 0x08000000 if os.name == "nt" else 0  # CREATE_NO_WINDOW so no black CMD flashes!
        while not holder["stop"]:
            try:
                proc = subprocess.Popen(
                    cmd,
                    stdout=subprocess.PIPE,
                    stderr=subprocess.STDOUT,
                    stdin=subprocess.DEVNULL,
                    text=True,
                    bufsize=1,
                    encoding="utf-8",
                    errors="replace",
                    creationflags=creationflags,
                )
                holder["proc"] = proc
            except FileNotFoundError:
                print("[ONLINE] ssh bulunamadı; sadece yerel modda çalışıyor.", file=sys.stderr)
                return

            found_url = False
            if proc.stdout:
                for line in proc.stdout:
                    if holder["stop"]:
                        break
                    if not found_url:
                        m = url_pattern.search(line)
                        if m:
                            found_url = True
                            PUBLIC_URL_STATE["url"] = m.group(0)
                            print("=" * 60)
                            print(f"  ONLINE LİNK (HER YERDEN) : {PUBLIC_URL_STATE['url']}")
                            print("=" * 60)
                            sys.stdout.flush()
            proc.wait()
            if not holder["stop"]:
                PUBLIC_URL_STATE["url"] = None
                print("[ONLINE] Tünel süresi doldu, 3 saniye içinde yenileniyor...", flush=True)
                time.sleep(3)

    t = threading.Thread(target=_watch_loop, daemon=True)
    t.start()
    return holder


def pick_available_port(preferred: int = 8765) -> int:
    for candidate in [preferred] + list(range(8765, 8810)):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            try:
                s.bind(("0.0.0.0", candidate))
                return candidate
            except OSError:
                continue
    return preferred


def find_chromium_app_runtime() -> str | None:
    """Finds Windows' built-in Microsoft Edge or Google Chrome for a native hardware-GPU Steam-style game window (never Brave!)."""
    candidates: list[str] = []
    if os.name == "nt":
        pf86 = os.environ.get("PROGRAMFILES(X86)", r"C:\Program Files (x86)")
        pf = os.environ.get("PROGRAMFILES", r"C:\Program Files")
        la = os.environ.get("LOCALAPPDATA", "")
        candidates.extend([
            os.path.join(pf86, "Microsoft", "Edge", "Application", "msedge.exe"),
            os.path.join(pf, "Microsoft", "Edge", "Application", "msedge.exe"),
            os.path.join(la, "Microsoft", "Edge", "Application", "msedge.exe"),
            os.path.join(pf, "Google", "Chrome", "Application", "chrome.exe"),
            os.path.join(pf86, "Google", "Chrome", "Application", "chrome.exe"),
            os.path.join(la, "Google", "Chrome", "Application", "chrome.exe"),
        ])
    for c in candidates:
        if c and os.path.isfile(c):
            return c
    return None


def get_game_data_dir() -> Path:
    base = Path(os.environ.get("LOCALAPPDATA") or Path.home()) / "BatuBoard"
    base.mkdir(parents=True, exist_ok=True)
    return base


def _write_clean_game_profile_prefs(profile_dir: Path) -> None:
    """Disables browser Translate popups & first-run nags permanently in the dedicated game profile."""
    try:
        default_dir = profile_dir / "Default"
        default_dir.mkdir(parents=True, exist_ok=True)
        prefs_path = default_dir / "Preferences"
        prefs: dict[str, Any] = {}
        if prefs_path.is_file():
            try:
                prefs = json.loads(prefs_path.read_text(encoding="utf-8"))
            except Exception:
                prefs = {}
        prefs["translate"] = {"enabled": False}
        prefs["translate_blocked_languages"] = ["en", "tr"]
        prefs.setdefault("intl", {})
        prefs["intl"]["accept_languages"] = "en-US,en,tr"
        prefs.setdefault("browser", {})
        prefs["browser"]["check_default_browser"] = False
        prefs_path.write_text(json.dumps(prefs, ensure_ascii=False), encoding="utf-8")
    except Exception:
        pass


def launch_steam_style_window(local_url: str, on_closed_callback: Any | None = None) -> None:
    """
    Launches BATU BOARD as a true standalone Steam-style desktop game window:
      - Uses native --kiosk borderless fullscreen so ZERO browser chrome, ZERO Translate popup,
        and ZERO '127.0.0.1 - Press Esc to exit fullscreen' browser banner ever appear!
      - Forced Direct3D11 Hardware GPU WebGL acceleration
      - Dedicated persistent profile in %LOCALAPPDATA%/BatuBoard/profile (saves Pati Coins & cosmetics)
      - Cleanly exits via the in-game Exit button (POST /api/quit) or Alt+F4!
    """
    time.sleep(0.55)
    runtime_exe = find_chromium_app_runtime()
    if runtime_exe and "--browser" not in sys.argv:
        profile_dir = get_game_data_dir() / "profile"
        profile_dir.mkdir(parents=True, exist_ok=True)
        _write_clean_game_profile_prefs(profile_dir)
        start_windowed = "--windowed" in sys.argv
        is_edge = os.path.basename(runtime_exe).lower() == "msedge.exe"

        cmd = [runtime_exe]
        if start_windowed:
            cmd.extend([f"--app={local_url}", "--start-maximized"])
            APP_WINDOW_STATE["kiosk"] = False
        else:
            # Pure borderless fullscreen kiosk: ZERO 'Press Esc to exit fullscreen' toast & ZERO browser bars!
            cmd.extend(["--kiosk", local_url])
            if is_edge:
                cmd.append("--edge-kiosk-type=fullscreen")
            APP_WINDOW_STATE["kiosk"] = True

        cmd.extend([
            f"--user-data-dir={str(profile_dir)}",
            "--no-first-run",
            "--no-default-browser-check",
            "--disable-translate",
            "--disable-extensions",
            "--disable-default-apps",
            "--disable-sync",
            "--disable-infobars",
            "--disable-features=msEdgeSidebarV2,msUndersideButton,Translate,TranslateUI",
            "--disable-background-timer-throttling",
            "--disable-renderer-backgrounding",
            "--enable-webgl",
            "--ignore-gpu-blocklist",
            "--use-gl=angle",
            "--use-angle=d3d11",
            "--enable-gpu-rasterization",
            "--enable-zero-copy",
        ])
        try:
            started = time.time()
            proc = subprocess.Popen(cmd, stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            APP_WINDOW_STATE["proc"] = proc
            proc.wait()
            APP_WINDOW_STATE["proc"] = None
            if time.time() - started > 2.0 and on_closed_callback:
                on_closed_callback()
            return
        except Exception as exc:
            print(f"[LAUNCHER] Native window launch failed, falling back to browser: {exc}", file=sys.stderr)

    try:
        webbrowser.open(local_url)
    except Exception:
        pass


async def run_server(
    host: str = "0.0.0.0",
    port: int = 8765,
    enable_online: bool = False,
    auto_open: bool = False,
) -> None:
    loop = asyncio.get_running_loop()
    stop_event = asyncio.Event()
    server = await asyncio.start_server(lambda r, w: handle_client(r, w, port), host, port)
    bot_task = asyncio.create_task(bot_and_timer_loop())
    tunnel_holder = start_online_tunnel(port) if enable_online else None
    lan_ips = get_lan_ips()
    local_url = f"http://127.0.0.1:{port}"
    print("=" * 62)
    print(f"  {PLATFORM_NAME.upper()} — Multiplayer Tabletop Game Server")
    print("  Games: Paw Mafia (Pati Mafyası) • HavPoly")
    print("=" * 62)
    print(f"  Local URL   : {local_url}")
    for ip in lan_ips:
        print(f"  Wi-Fi / LAN : http://{ip}:{port}")
    if enable_online:
        print("  Online Link : Opening public HTTPS tunnel for friends...")
    print("=" * 62)
    sys.stdout.flush()

    if auto_open:
        def _request_shutdown() -> None:
            try:
                loop.call_soon_threadsafe(stop_event.set)
            except Exception:
                pass
        APP_WINDOW_STATE["shutdown"] = _request_shutdown
        threading.Thread(
            target=launch_steam_style_window,
            args=(local_url, _request_shutdown),
            daemon=True,
        ).start()

    try:
        async with server:
            serve_task = asyncio.create_task(server.serve_forever())
            wait_stop = asyncio.create_task(stop_event.wait())
            done, pending = await asyncio.wait({serve_task, wait_stop}, return_when=asyncio.FIRST_COMPLETED)
            for p in pending:
                p.cancel()
    finally:
        bot_task.cancel()
        if tunnel_holder:
            tunnel_holder["stop"] = True
            if tunnel_holder.get("proc"):
                tunnel_holder["proc"].terminate()


if __name__ == "__main__":
    # In --noconsole Windows EXE mode, sys.stdout/stderr can be None; route safely to %LOCALAPPDATA%/BatuBoard/game.log
    if IS_FROZEN and (sys.stdout is None or sys.stderr is None):
        try:
            log_path = get_game_data_dir() / "game.log"
            log_file = open(log_path, "a", encoding="utf-8", buffering=1)
            if sys.stdout is None:
                sys.stdout = log_file
            if sys.stderr is None:
                sys.stderr = log_file
        except Exception:
            devnull = open(os.devnull, "w", encoding="utf-8")
            if sys.stdout is None:
                sys.stdout = devnull
            if sys.stderr is None:
                sys.stderr = devnull

    pref_port = int(os.environ.get("PORT", "8765"))
    port = pick_available_port(pref_port) if IS_FROZEN else pref_port
    # Frozen EXE automatically starts online friends tunnel & opens native Steam-style game window (pass --local / --no-open / --browser to override)
    enable_online = (
        "--online" in sys.argv
        or os.environ.get("ONLINE") == "1"
        or (IS_FROZEN and "--local" not in sys.argv)
    )
    auto_open = (IS_FROZEN and "--no-open" not in sys.argv) or "--open" in sys.argv
    try:
        asyncio.run(run_server("0.0.0.0", port, enable_online=enable_online, auto_open=auto_open))
    except KeyboardInterrupt:
        print("\nServer stopped.")
