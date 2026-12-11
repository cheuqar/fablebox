# 專案背景與需求（Project Background）

## 1. 核心痛點
即使家庭已訂閱 **YouTube Premium**（免廣告），直接使用官方 YouTube 或 YouTube Kids 在 Google TV 上給小朋友觀看，仍然存在以下問題：
- **演算法推薦失控**：影片播完後會自動播放（Autoplay）或彈出「相關影片」，小朋友很容易點入農場片、開箱片或「偽兒童內容」。
- **白名單彈性不足**：YouTube Kids 的「家長自行核准內容」流程繁瑣，而且許多優質頻道（例如自然科學、英語教學或非標記為 Made for Kids 的紀錄片）難以靈活加入與分類。
- **缺乏 AI 輔助策展**：家長平時工作繁忙，難以每週手動逐條搜尋、過濾 Shorts 與整理分類。

## 2. 目標方案
打造一套**自架、白名單優先、AI 協作**的家庭 Google TV 系統：
1. **兒童電視端（Google TV App）**：只顯示家長已批准（`approved`）的影片；以大圖示與橫向分類呈現，完全支援遙控器方向鍵（D-pad）操作；播片零廣告、無搜尋欄、無片尾推薦。
2. **定期自動抓取 Job**：根據家長設定的頻道或主題指令（如 *Bluey*、*Numberblocks*），定期抓取新片並自動過濾短片（Shorts）與排除關鍵字，放入待審核（`pending`）清單。
3. **永久黑名單機制**：被 Ban 的影片與頻道會留存資料庫記錄，確保未來的自動任務與 AI 策展永遠不會重複加入。
4. **AI 驅動的家長後台（MCP Server）**：家長可直接透過 Gemini / Claude 等 AI 助理，以自然語言指派 AI 上網搜片、審查內容、批次寫入後台、改寫標題及合併分類。

## 3. 參考開源專案
規劃階段曾調研以下開源專案並吸取其設計優點：
- **Pickwick** (`itcon-pty-au/pickwick`)：純白名單 Google TV 播放器與無演算法理念。
- **FilterTube** (`varshneydevansh/FilterTube`)：Android TV 遙控器優先操作體驗與 PIN 碼鎖設計。
- **brainrotguard** (`GHJJ123/brainrotguard`)：Python FastAPI 自建家長審核後端與頻道白/黑名單邏輯。
- **KidTube** (`SecFathy/KidTube`)：PIN 保護的家長管理介面與兒童友善排版。
