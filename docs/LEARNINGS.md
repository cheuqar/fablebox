# Testing & Engineering Learnings (v2 & v3)

This document records real issues discovered and resolved while installing, building, and testing FableBox across Python, Next.js, and Android 15.

---

## 1. v3 Verification Summary (2026-12-11)

| Module | Check | Result | Notes |
| :--- | :--- | :--- | :--- |
| **`backend/`** | `pytest -v tests/` | **12 / 12 passed** | Covers original 7 core/MCP tests + SQLite WAL & migrations, Screen-Time & Bedtime locks, PIN unlock, Admin inspect/preview/bulk/stats, and MCP v2 search & policy resource |
| **`web/` (Next.js)** | `tsc --noEmit` + `next build` | **Passed (0 errors)** | Verifies Storybook Playroom UI, Next.js `/api/*` rewrite proxy, `/icon.png`, and strict TypeScript types |
| **`android-tv-shell/`** | `./gradlew assembleDebug` + Android 15 (API 35) Emulator | **Passed (0 crashes)** | Built `app-debug.apk`, installed and launched on `Pixel 7 Android 15 (API 35)` AVD, verified live `/tv` load via `10.0.2.2:3000/tv` with Predictive Back, Edge-to-Edge, and long-press server setup |

---

## 2. Key Technical Findings & Fixes

1. **`mcp` Python SDK 2.x Class Rename (Fixed)**:
   - `mcp 2.3.0` moved `mcp.server.fastmcp.FastMCP` to `mcp.server.mcpserver.MCPServer`.
   - `app/mcp_server.py` imports `MCPServer` first and keeps `FastMCP` as a fallback for `1.x`.
2. **Pytest Shared `settings` Singleton Across Test Files (Fixed)**:
   - When running multiple test files in one pytest process, `pydantic-settings` caches the first imported `ADMIN_PIN`. Tests read `settings.admin_pin` directly so every test module runs cleanly in isolation or together.
3. **Hardcoded LAN IP in Next.js Client Calls (Resolved in v3)**:
   - Early builds defaulted `NEXT_PUBLIC_API_BASE_URL` to `http://localhost:8000`, which broke phones and Google TV boxes accessing `:3000` over LAN.
   - v3 adds `rewrites()` in `web/next.config.mjs` proxying `/api/:path*` and `/health` to `http://127.0.0.1:8000`, and `web/src/lib/api.ts` defaults to same-origin relative URLs.
4. **React 18 StrictMode Impure State Updater (Fixed in v3)**:
   - Nesting `setFocusCol` inside `setFocusRow`'s updater triggered StrictMode double-invocation quirks; `web/src/app/tv/page.tsx` now uses a single atomic `focus: { row, col }` state.
5. **SQLModel `UTCDateTime` Timezone-Aware Queries (Fixed in v3)**:
   - `sqlmodel 0.0.50` strictly rejects naive `datetime` objects in comparisons against `UTCDateTime()` columns; screen-time and watch-stats queries retain `timezone.utc` tzinfo.
6. **Android `PlayerView` `@null` & Real Elapsed Playback Timing (Fixed in v3)**:
   - `app:controller_layout_id="@null"` in `activity_player.xml` can fail layout inflation in newer Media3 versions; removed and replaced with a fading title overlay, while `PlayerActivity` accumulates actual playing time via `SystemClock.elapsedRealtime()` and reports it via `OnBackPressedDispatcher` + `ActivityResult`.
7. **YouTube Signed URL Expiry & Browser Cookies (Hardened in v3)**:
   - `stream_resolver.py` parses YouTube's `expire=` query parameter (with a 120-second safety margin) so cached stream URLs do not expire mid-session, and supports optional `cookiesfrombrowser` configured in `/admin` or `.env`.
