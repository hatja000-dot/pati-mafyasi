"""
Pati Mafyası — Zero-dependency Python 3.11 asyncio Multiplayer Server.
Provides:
  - Static file serving for the web UI
  - REST JSON API for creating/joining rooms and performing game actions
  - Real-time Server-Sent Events (SSE) push stream per player (with strict secret hiding)
  - Automated AI bot runner + shootout auto-advance timer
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
from pathlib import Path
from typing import Any
from urllib.parse import parse_qs, urlparse

from engine.bots import perform_one_bot_action
from engine.game import GameRoom

BASE_DIR = Path(__file__).resolve().parent
STATIC_DIR = BASE_DIR / "static"
ROOM_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
PUBLIC_URL_STATE: dict[str, str | None] = {"url": os.environ.get("PUBLIC_URL") or None}


class RoomManager:
    def __init__(self) -> None:
        self.rooms: dict[str, GameRoom] = {}
        # room_code -> list of (player_id, asyncio.Queue)
        self.subscribers: dict[str, list[tuple[str, asyncio.Queue[str]]]] = {}

    def generate_code(self) -> str:
        for _ in range(50):
            code = "".join(random.choices(ROOM_ALPHABET, k=4))
            if code not in self.rooms:
                return code
        return "".join(random.choices(ROOM_ALPHABET, k=6))

    def create_room(self, host_name: str, host_avatar: str | None = None) -> tuple[GameRoom, str]:
        code = self.generate_code()
        room = GameRoom(code, host_name, host_avatar)
        self.rooms[code] = room
        self.subscribers[code] = []
        return room, room.host_id

    def get_room(self, code: str) -> GameRoom | None:
        return self.rooms.get(code.upper())

    def subscribe(self, code: str, player_id: str) -> asyncio.Queue[str]:
        q: asyncio.Queue[str] = asyncio.Queue(maxsize=32)
        self.subscribers.setdefault(code, []).append((player_id, q))
        room = self.get_room(code)
        if room:
            p = room.get_player(player_id)
            if p:
                p.connected = True
        return q

    def unsubscribe(self, code: str, player_id: str, q: asyncio.Queue[str]) -> None:
        subs = self.subscribers.get(code, [])
        self.subscribers[code] = [(pid, sq) for pid, sq in subs if sq is not q]
        # Mark disconnected only if no remaining SSE streams for this player
        still_here = any(pid == player_id for pid, _ in self.subscribers.get(code, []))
        room = self.get_room(code)
        if room and not still_here:
            p = room.get_player(player_id)
            if p and not p.is_bot:
                p.connected = False

    def broadcast(self, room: GameRoom) -> None:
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


def handle_action(room: GameRoom, player_id: str, action: str, payload: dict[str, Any]) -> None:
    if action == "add_bot":
        room.add_bot(player_id)
    elif action == "remove_player":
        room.remove_player(player_id, str(payload.get("target_id", "")))
    elif action == "update_profile":
        room.update_player_profile(
            player_id,
            name=payload.get("name"),
            avatar_id=payload.get("avatar_id"),
        )
    elif action == "update_settings":
        room.update_settings(player_id, use_powers=payload.get("use_powers"))
    elif action == "start_game":
        room.start_game(player_id)
    elif action == "return_to_lobby":
        room.return_to_lobby(player_id)
    elif action == "hustler_swap":
        room.hustler_swap(
            player_id,
            target_id=payload.get("target_id"),
            give_card=payload.get("give_card"),
            skip=bool(payload.get("skip", False)),
        )
    elif action == "choose_bullet":
        room.choose_bullet(player_id, str(payload.get("card_type", "")))
    elif action == "aim_gun":
        room.aim_gun(player_id, str(payload.get("target_id", "")))
    elif action == "cunning_swap":
        room.cunning_swap(player_id, bool(payload.get("swap", False)))
    elif action == "godfather_command":
        room.godfather_command(
            player_id,
            shooter_id=payload.get("shooter_id"),
            new_target_id=payload.get("new_target_id"),
            skip=bool(payload.get("skip", False)),
        )
    elif action == "choose_courage":
        room.choose_courage(player_id, str(payload.get("choice", "")))
    elif action == "smart_swap":
        room.smart_swap(player_id, bool(payload.get("swap", False)))
    elif action == "confirm_shootout":
        room.confirm_shootout(player_id)
    elif action == "dictator_ban":
        room.dictator_ban(
            player_id,
            category=payload.get("category"),
            skip=bool(payload.get("skip", False)),
        )
    elif action == "pick_loot":
        room.pick_loot(
            player_id,
            loot_ids=payload.get("loot_ids"),
            take_godfather=bool(payload.get("take_godfather", False)),
            use_junk_dealer=bool(payload.get("use_junk_dealer", False)),
        )
    else:
        raise ValueError(f"Bilinmeyen aksiyon: {action}")


async def bot_and_timer_loop() -> None:
    """Drives bot actions with natural pacing and auto-advances shootout reveals."""
    last_bot_tick: dict[str, float] = {}
    cleanup_counter = 0
    while True:
        await asyncio.sleep(0.25)
        now = time.time()
        cleanup_counter += 1
        if cleanup_counter % 240 == 0:
            manager.cleanup_old_rooms()

        for code, room in list(manager.rooms.items()):
            if room.phase in ("LOBBY", "GAME_OVER"):
                continue

            # Auto-advance SHOOTOUT_REVEAL after 7 seconds if humans haven't all clicked
            if room.phase == "SHOOTOUT_REVEAL":
                if now - room.phase_started_at >= 7.0:
                    room.confirm_shootout(force=True)
                    manager.broadcast(room)
                continue

            # Pace bot turns so human players can follow the action
            min_delay = 0.65 if room.phase in ("LOOT_SHARE", "DICTATOR_BAN", "GODFATHER_PRIVILEGE") else 0.45
            if now - last_bot_tick.get(code, 0.0) < min_delay:
                continue

            try:
                acted = perform_one_bot_action(room)
            except Exception as exc:
                print(f"[BOT ERROR in {code}] {exc}", file=sys.stderr)
                acted = False

            if acted:
                last_bot_tick[code] = now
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
    room: GameRoom,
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
                "game": "Pati Mafyası",
                "port": port,
                "lan_ips": get_lan_ips(),
                "public_url": PUBLIC_URL_STATE["url"],
                "active_rooms": len(manager.rooms),
            })
            writer.close()
            return

        if path == "/api/rooms" and method == "POST":
            data = json.loads(body_bytes.decode("utf-8") or "{}")
            name = str(data.get("name", "")).strip()
            avatar_id = data.get("avatar_id")
            room, player_id = manager.create_room(name, avatar_id)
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
                player = room.add_player(name, avatar_id)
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


async def run_server(host: str = "0.0.0.0", port: int = 8765, enable_online: bool = False) -> None:
    server = await asyncio.start_server(lambda r, w: handle_client(r, w, port), host, port)
    bot_task = asyncio.create_task(bot_and_timer_loop())
    tunnel_holder = start_online_tunnel(port) if enable_online else None
    lan_ips = get_lan_ips()
    print("=" * 60)
    print("  PATİ MAFYASI — Ca$h 'n Guns 2. Edisyon Multiplayer Sunucu")
    print("=" * 60)
    print(f"  Yerel Adres : http://localhost:{port}")
    for ip in lan_ips:
        print(f"  Ağ (Wi-Fi)  : http://{ip}:{port}")
    if enable_online:
        print("  İnternet    : Online tünel bağlantısı açılıyor...")
    print("=" * 60)
    sys.stdout.flush()

    try:
        async with server:
            await server.serve_forever()
    finally:
        bot_task.cancel()
        if tunnel_holder:
            tunnel_holder["stop"] = True
            if tunnel_holder.get("proc"):
                tunnel_holder["proc"].terminate()


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "8765"))
    enable_online = "--online" in sys.argv or os.environ.get("ONLINE") == "1"
    try:
        asyncio.run(run_server("0.0.0.0", port, enable_online=enable_online))
    except KeyboardInterrupt:
        print("\nSunucu kapatıldı.")
