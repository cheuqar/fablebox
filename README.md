<div align="center">

<img src="docs/assets/fablebox-icon.png" alt="FableBox Icon" width="128" />

# FableBox

**A sunlit storybook television for kids — whitelist-only YouTube curated by parents & AI (MCP), with zero ads, zero algorithms, and gentle screen-time guardrails.**

[![License](https://img.shields.io/badge/License-Apache%202.0-F59E0B.svg)](LICENSE)
[![CI](https://github.com/cheuqar/fablebox/actions/workflows/ci.yml/badge.svg)](https://github.com/cheuqar/fablebox/actions/workflows/ci.yml)
[![Android](https://img.shields.io/badge/Android-15%2B%20(API%2035)%20%26%20Google%20TV-EA580C.svg)](android-tv-shell/README.md)
[![MCP](https://img.shields.io/badge/MCP%20Server-v2%20(17%20Tools)-2B2118.svg)](backend/app/mcp_server.py)

<br />

<img src="docs/assets/fablebox-banner.png" alt="FableBox Storybook Playroom Banner" width="760" />

</div>

---

## Why FableBox?

Even with **YouTube Premium**, handing a TV remote or tablet to a 4–6 year old in official YouTube or YouTube Kids means:
- **Runaway Autoplay & Recommendation Walls**: One safe episode ends, and the next click spirals into toy unboxings, hyper-edited vlogs, or AI-generated slop.
- **Clunky Whitelisting**: Approving educational channels (BBC CBeebies, SciShow Kids, documentaries) one-by-one inside YouTube Kids is slow and brittle.
- **No Parent + AI Co-Curation**: Parents want an AI assistant that follows explicit family content rules—not an engagement-maximizing feed.

**FableBox** solves this with a self-hosted, whitelist-only living-room stack:
- **Zero Search Bar, Zero Ads, Zero Autoplay**: Kids only see parent-approved episodes in a warm **Storybook Playroom** UI (`/tv`). When a video finishes, it returns cleanly to the home shelf.
- **Android 15+ (API 35) & Google TV Native Shell**: Runs on Google TV boxes (D-pad remote + Media3 ExoPlayer 1080p playback) **and** Android 15+ phones/tablets (Predictive Back, edge-to-edge cutouts, portrait/landscape, kid-safe long-press server setup).
- **Screen-Time Guard & Bedtime Lock**: Daily minute limits, episode caps, and overnight bedtime schedules (`423 Locked` enforced at the backend stream endpoint) with a calm **Starlight Night** lock screen and Parent PIN time extension.
- **Parent Control Center (`/admin`)**: Paste any YouTube URL to auto-inspect metadata, preview videos ad-free before approving, bulk manage, view 7-day watch stats, and unban/ban channels.
- **AI Curation via MCP v2**: Built-in Model Context Protocol server (`17` tools + `curation://policy` resource) so Claude, Gemini, or any MCP client can search YouTube, filter Shorts & blacklisted channels automatically, and organize categories safely.

> **繁體中文簡介**：專為 **Google TV / Android 15+ 手機與平板** 家庭打造的**全白名單兒童 YouTube 策展播放系統**。無搜尋欄、無廣告、無演算法推薦牆，內建護眼時長與睡眠鎖定，支援家長手機後台（`/admin`）及 AI 透過 **MCP** 自動搜片審核。

---

## Architecture

```mermaid
flowchart LR
    TV["Android 15+ / Google TV Shell<br/>(WebView + Media3 ExoPlayer)"] -->|LAN HTTP :3000| WEB["Next.js 14 Web App<br/>(/tv & /admin + /api Proxy)"]
    PHONE["Parent Phone Browser<br/>(/admin)"] -->|LAN HTTP :3000| WEB
    WEB -->|Rewrite /api/*| API["FastAPI Backend (:8000)<br/>Whitelist + Screen-Time Guard + yt-dlp"]
    API <--> DB[("SQLite WAL<br/>Videos, Rules, WatchLogs, Settings")]
    AI["Gemini / Claude<br/>(MCP Client)"] <-->|stdio / HTTP| MCP["MCP Server v2<br/>17 Tools + curation://policy"]
    MCP <--> DB
```

---

## Quick Start (Mac / Linux)

### 1. Install Backend & Web Dependencies

```bash
# Backend
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env

# Seed 14 verified 4-6yo episodes + 3 blacklist test cases
python scripts/seed_ai_curation_demo.py

# Run backend test suite
pytest -v tests/
```

```bash
# Web UI
cd ../web
cp .env.example .env.local
npm install
```

### 2. Launch Everything in One Command

From the repository root:

```bash
./scripts/dev.sh
```

The launcher detects your Mac's LAN IP automatically and prints the URLs for your TV, phone, and browser:
- **Kids TV Mode**: `http://localhost:3000/tv` (supports arrow keys, `Enter`, and `ESC`)
- **Parent Control Center**: `http://localhost:3000/admin` (default PIN: `1234` — change `ADMIN_PIN` in `backend/.env`)

---

## Android 15+ & Google TV App (`android-tv-shell`)

The native Kotlin shell targets **Android 15 (API 35)** (`minSdk 24`) and works across **Google TV, Android TV, Android phones, and tablets**:

- **Build Debug APK** (requires JDK 17 + Android SDK 35):
  ```bash
  cd android-tv-shell
  ./gradlew assembleDebug
  ```
- **Emulator Testing**: On Android Emulators, FableBox automatically defaults to `http://10.0.2.2:3000/tv`.
- **Server URL Setup on Device**:
  - **TV Remote**: Press `MENU` key (or click **設定伺服器位址** when offline).
  - **Phone / Tablet**: Long-press the discreet top-right settings button.

See [android-tv-shell/README.md](android-tv-shell/README.md) for ADB sideload instructions.

---

## AI Curation with MCP v2

Point your MCP client (Claude Desktop, Gemini CLI, Cursor, etc.) to `backend/app/mcp_server.py`:

```json
{
  "mcpServers": {
    "fablebox": {
      "command": "/path/to/fablebox/backend/.venv/bin/python",
      "args": ["-m", "app.mcp_server"],
      "cwd": "/path/to/fablebox/backend"
    }
  }
}
```

Includes the `curation://policy` resource ([docs/CURATION_POLICY.md](docs/CURATION_POLICY.md)) and 17 tools covering live `search_youtube` (with automatic Shorts & blacklist filtering), `inspect_youtube_url`, batch curation, atomic `merge_categories`, `ban_channel` / `unban_channel`, `get_watch_stats`, and `update_family_settings`.

---

## Documentation & Community

- [Curation Policy (4–6 yrs)](docs/CURATION_POLICY.md)
- [Architecture Decision Records (ADR-001 ~ ADR-004)](docs/adr/)
- [Project Background](docs/BACKGROUND.md) · [Testing & Learnings](docs/LEARNINGS.md)
- [Contributing Guide](CONTRIBUTING.md) · [Code of Conduct](CODE_OF_CONDUCT.md) · [Security Policy](SECURITY.md) · [Changelog](CHANGELOG.md)

## License

Licensed under the [Apache License, Version 2.0](LICENSE).
