# BATU BOARD — Paw Mafia & HavPoly (3D Multiplayer Tabletop)

3D browser-based multiplayer tabletop board games (**Paw Mafia** & **HavPoly**) powered by Three.js + zero-dependency Python asyncio server.

## Quick Play (Windows `.exe`)
1. Download **`dist/BATU_BOARD.exe`** (or run `python server.py --online`).
2. Double-click **`BATU_BOARD.exe`** — it automatically opens the game in your browser and creates:
   - **Local URL:** `http://localhost:8765`
   - **Wi-Fi / LAN URL** for friends on the same network
   - **Public Online HTTPS Link** (`https://*.lhr.life`) shown directly in the console & lobby so friends anywhere in the world can join with one click + the 4-letter Room Code!

## Run From Source (Python 3.11+)
```bash
python server.py --online
```
No pip dependencies required to run from source!

## Controls (Paw Mafia 3D)
- **Click cards / loot / revolver / rival role cards:** Pick up & spin 360° in 3D physics inspect (`ESC` or click outside to put down)
- **`R` (while inspecting revolver):** Swing out 6-chamber cylinder, spin & snap shut (requires both hands intact!)
- **`1`–`6`:** 3D Cat-Paw hand gestures
- **`V`:** Toggle `FPS` / `TABLE` camera
- **Main Menu → `⚙️ Settings`:** Switch language (**English** / **Türkçe**), **High / Max FPS** graphics, and sound
