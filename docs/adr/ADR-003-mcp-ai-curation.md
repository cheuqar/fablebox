# ADR-003: 內建 MCP Server 讓 AI 助理直接管理片庫與分類

- **狀態**：已採納（Accepted）
- **日期**：2026-12-10

## 背景
單靠關鍵字與頻道規則的定時抓片任務無法真正理解影片內容品質，家長仍需花時間人工篩選與整理雜亂的分類。

## 決策
在 `backend/app/mcp_server.py` 實作標準 **MCP（Model Context Protocol）Server**，與 FastAPI 共用同一套 `video_service.py` 商業邏輯與 SQLite 資料庫，並支援 `stdio`（本地直連 Claude Desktop / Gemini CLI）與 `streamable-http`（遠端連線）兩種模式。

提供 10 個核心工具涵蓋分類查改併（含原子化 `merge_categories`）、批次加片與更新、頻道拉黑與觸發抓片任務，並在 `videos` 資料表新增 `curation_note` 欄位記錄 AI 的推薦理由。

## 影響與取捨
- **優點**：所有黑名單攔截規則統一收口於 `video_service.py`，無論是自動 Job、家長網頁還是 AI 透過 MCP 操作，都無法繞過永久黑名單；大幅降低家長日常管理成本。
- **缺點**：需注意 `mcp` Python SDK 主版本 API 差異（詳見 `docs/LEARNINGS.md`）。
