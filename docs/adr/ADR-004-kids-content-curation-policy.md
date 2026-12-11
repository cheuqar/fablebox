# ADR-004: 建立 4–6 歲內容策展守則與雙重黑名單驗證

- **狀態**：已採納（Accepted）
- **日期**：2026-12-10

## 背景
單靠關鍵字搜尋 *Bluey* 或 *Dinosaurs*，YouTube 搜尋結果會混入大量非官方玩具開箱頻道、AI 生成低質動畫，甚至不適齡的「男女朋友」改編影片。

## 決策
1. 制定 `docs/CURATION_POLICY.md` 作為 AI 透過 MCP 搜片與審查的明確 Prompt 準則，優先收錄 BBC CBeebies、官方頻道與 SciShow Kids 等教學內容。
2. 任何觸犯紅線（玩具推銷、AI 農場、無營養真人片、不適齡感情主題）的影片，在 MCP 審查流程中不只標記 `banned`，亦同步呼叫 `ban_channel` 永久封鎖該來源頻道。
3. 建立自動化測試 `backend/tests/test_ai_mcp_curation_scenario.py`，確保任何被封鎖影片均不會出現在 `/api/tv/home`，且無法透過 `/api/tv/videos/{id}/stream` 取得串流。
