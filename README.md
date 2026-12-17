# Virtual White Elephant Parlor

A zero-dependency, real-time multiplayer web app for hosting a virtual White Elephant holiday gift exchange with friends.

## Features

- **Custom Gift Wrapping Station:** Every player wraps their mystery present with a choice of **6 package sizes** (Tiny Box, Small Cube, Medium Box, Large Box, Jumbo Box, Mystery Tube), **8 wrapping paper patterns**, and **6 ribbon/bow colors**, with a live SVG preview.
- **Virtual Holiday Tree:** All wrapped presents pile up under a twinkling Christmas tree in real time. Gift contents and givers stay hidden on the server until unwrapped.
- **Authentic White Elephant Rules:**
  - Random turn-order draw
  - Unwrap from under the tree or steal an open gift
  - Full steal chains (the steal victim immediately acts next)
  - Configurable **Max Steals per Gift** (locks/freezes a gift once reached)
  - Configurable **No Immediate Steal-Back** protection during a turn
  - Optional **Player #1 Final Swap Bonus** at the end of the round
  - End-of-game giver reveals and **Holiday Superlatives**
- **Real-Time Multiplayer:** Live sync via Server-Sent Events (SSE) with automatic smart-polling fallback so it works reliably across desktop, mobile browsers, and tunnels. Includes live floating emoji reactions and optional bot friends for testing or small groups.
- **Zero External Dependencies:** Runs purely on built-in Node.js modules (`node:http`, `node:fs`, `node:crypto`, etc.)—no `npm install` needed.

---

## Requirements

- **Node.js 20 or newer** — check with `node -v` (download at https://nodejs.org if needed).

---

## Quick Start (Local / Same Wi-Fi)

1. **Clone or download this repository** and enter the project folder:
   ```bash
   git clone https://github.com/Jooberz/virual-white-elephant.git
   cd virual-white-elephant
   ```

2. **Start the server:**
   ```bash
   npm start
   ```

3. **Open the app:**
   - On your computer: open `http://localhost:3000`
   - For friends on the **same home Wi-Fi**: share the `Network: http://<your-lan-ip>:3000` URL printed in the terminal.
   - To test solo in multiple tabs, just open multiple tabs of `http://localhost:3000` (each tab keeps its own independent player session).

4. **Stop the server** when you're done by pressing `Ctrl+C` in the terminal.

> **Custom port:** Run `PORT=8080 npm start` (macOS/Linux) or `$env:PORT=8080; npm start` (Windows PowerShell).

---

## Hosting for Remote Friends (Private Ephemeral Tunnel)

The easiest way to play with friends over the internet—without opening router ports or paying for cloud hosting—is a temporary **Cloudflare Quick Tunnel**. The URL only exists while you keep the terminal open and disappears immediately when you press `Ctrl+C`.

### 1. Install `cloudflared` (one-time)
- **macOS (Homebrew):**
  ```bash
  brew install cloudflared
  ```
- **Windows (winget):**
  ```powershell
  winget install --id Cloudflare.cloudflared
  ```
- **Linux / Other:** Download from https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/

### 2. Run the App + Tunnel (two terminals)

**Terminal 1** — start the server bound to localhost only:
```bash
# macOS / Linux
HOST=127.0.0.1 npm start

# Windows PowerShell
$env:HOST="127.0.0.1"; npm start
```

**Terminal 2** (from any directory) — open the HTTPS tunnel:
```bash
cloudflared tunnel --url http://localhost:3000
```

### 3. Invite Friends
1. Copy the temporary `https://something-random.trycloudflare.com` URL printed in Terminal 2.
2. Open it in your browser, create a party room, and click **Copy Link** to send your room's invite URL to your friends' group chat.
3. When the gift exchange is finished, press **`Ctrl+C`** in both terminals to shut down the server and close the tunnel.

---

## Running Tests

```bash
npm test
```

---

## Notes on Privacy & Data

- Active rooms are saved locally to `data/rooms.json` (excluded from Git via `.gitignore`) so a brief server restart won't wipe an in-progress game. Delete `data/rooms.json` anytime to clear past game history.
- This app is designed for private parties among friends (home Wi-Fi or temporary tunnels). It does not include public-internet DoS rate limiting or user accounts—don't leave an unauthenticated tunnel running permanently unattended.
