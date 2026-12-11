# Changelog

All notable changes to **FableBox** are documented in this file.

## [3.0.0] - 2026-12-11

### Added
- **Brand Identity & Artwork**: Rebranded project to **FableBox** with custom app icon, SVG emblem, and Android TV Leanback banner, licensed under **Apache 2.0**.
- **Android 15+ (API 35+) Universal Shell**: Added Predictive Back (`OnBackPressedDispatcher`), edge-to-edge display cutout insets, portrait/landscape support on phones & tablets, long-press kid-safe server settings button, scoped `network_security_config.xml`, official Gradle Wrapper, and adaptive launcher icons + TV banner.
- **Storybook Playroom Web UI**: Warm cream/amber `/tv` experience with `HeroSpotlight`, `⭐ Favorites` & `🔁 Watch Again` rows, Starlight Night `SleepyLockOverlay` with PIN keypad, and `TvWebPlayer` watch-time tracking.
- **Zero-Config LAN Proxy**: Next.js `rewrites()` proxies `/api/*` and `/health` to FastAPI so LAN TVs and phones only need port `3000`.
- **Screen-Time Guard & Bedtime Lock**: Daily minute cap, daily episode cap, overnight bedtime schedule, HTTP `423 Locked` backend enforcement, and parent PIN +15/+30m override.
- **Parent Control Center (`/admin`)**: Paste YouTube URL auto-inspect, inline ad-free video preview, search/filter/bulk actions, category reorder/edit/delete, blocked channel unban, 7-day watch insights, and copyable MCP JSON snippet.
- **MCP Server v2**: Added `curation://policy` resource and 7 new tools (`search_youtube`, `inspect_youtube_url`, `list_blocked_channels`, `unban_channel`, `get_watch_stats`, `get_family_settings`, `update_family_settings`).
- **One-Command Launcher**: Added `scripts/dev.sh` with automatic Mac LAN IP detection.

## [2.0.0] - 2026-12-10

### Added
- Initial full-stack release with FastAPI + SQLite + `yt-dlp`, Next.js 14 `/tv` & `/admin`, 10-tool MCP server, Android TV Media3 shell, and ADRs (`ADR-001` through `ADR-004`).
