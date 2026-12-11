# 實測紀錄與技術筆記（Testing & Learnings — v2 & v3）

本文件持續記錄在實作、安裝、編譯及執行自動化測試過程中所發現的真實問題與解決方案。

---

## 1. v3 全面升級實測總覽（2026-12-11）

| 模組 | 實測項目 | 結果 | 備註 |
| :--- | :--- | :--- | :--- |
| **`backend/`** | `pytest -v tests/` | **12 / 12 通過** | 涵蓋原有 7 項測試 + SQLite WAL/Migration、Screen-Time 鎖定與 PIN 解鎖、Admin 連結預覽/批次/統計、MCP v2 搜片與資源測試 |
| **`web/` (Next.js)** | `tsc --noEmit` + `next build` | **通過（0 錯誤）** | 驗證 Storybook Playroom 介面、Next.js `/api/*` 反向代理、`/icon.png` 與嚴格 TypeScript 檢查 |
| **`android-tv-shell/`** | `./gradlew assembleDebug` + Android 15 (API 35) 模擬器實機測試 | **通過（0 Crash）** | 成功編譯 `app-debug.apk`，並於 `Pixel 7 Android 15 (API 35)` 模擬器安裝啟動，透過 `10.0.2.2:3000/tv` 正常顯示繪本風節目單，支援 Predictive Back、Edge-to-Edge 與長按設定伺服器 |

---

## 2. 關鍵踩坑與修正紀錄

1. **`mcp` Python SDK 2.x 改名（已修復）**：
   - `mcp 2.3.0` 已將 `mcp.server.fastmcp.FastMCP` 改名為 `mcp.server.mcpserver.MCPServer`。
   - `app/mcp_server.py` 已改為優先匯入 `MCPServer` 並保留 `FastMCP` 向下相容。
2. **Pytest 多檔案共用 `settings` 單例問題（已修復）**：
   - 同時跑多個測試檔時，`pydantic-settings` 單例只會讀取第一次匯入時的 `ADMIN_PIN`。所有測試均改為讀取 `settings.admin_pin`。
3. **Next.js LAN IP 寫死問題（v3 已解決）**：
   - 舊版 `web/src/lib/api.ts` 預設為 `http://localhost:8000`，導致手機或 Google TV 在區域網絡開啟 `:3000` 時無法連到 Mac 的 `:8000` 後端。
   - v3 於 `web/next.config.mjs` 加入 `rewrites()` 將 `/api/:path*` 與 `/health` 代理至 `http://127.0.0.1:8000`，前端改用同源相對路徑，手機與電視開箱即用。
4. **React 18 StrictMode 雙重呼叫 State Updater 問題（v3 已修復）**：
   - 舊版 `web/src/app/tv/page.tsx` 在 `setFocusRow` callback 內呼叫 `setFocusCol`，在 StrictMode 下會引發潛在非純函數警告；v3 改為單一原子狀態 `focus: { row, col }`。
5. **Android TV `PlayerView` `@null` 與播放計時（v3 已修復）**：
   - 舊版 `activity_player.xml` 寫入 `app:controller_layout_id="@null"` 在部分 Media3 版本容易觸發資源膨脹錯誤，v3 已移除並補上片名浮層；同時透過 `SystemClock.elapsedRealtime()` 精確累加實際播放秒數並回傳給 `/tv` 紀錄。
6. **YouTube 簽章串流過期時間與 Cookie 支援（v3 已強化）**：
   - `stream_resolver.py` 現會解析 YouTube 串流網址的 `expire=` 參數並保留 120 秒安全餘裕，避免快取過期導致播放 403；並可在 `/admin`「護眼與設定」頁直接選擇本機瀏覽器 Cookie（如 `chrome`）給 `yt-dlp` 使用。
