# ADR-001: 採用「網頁 UI + 原生 ExoPlayer」混合架構（方案 A2）

- **狀態**：已採納（Accepted）
- **日期**：2026-12-10

## 背景
要在 Google TV Box 上打造兒童專用 App，需要在「開發迭代速度」與「零廣告、零推薦的播放體驗」之間取得平衡。若純用 WebView 內嵌 YouTube IFrame，除了 WebView 難以登入 YouTube Premium 帳號外，YouTube 已更改 `rel=0` 行為，暫停或播完仍會顯示同頻道推薦影片，必須靠前端遮罩補救。

## 決策
採用 **方案 A2（混合架構）**：
1. **瀏覽與分類介面（`/tv`）與家長後台（`/admin`）** 使用 Next.js 網頁開發，在 Mac 上即可快速修改排版，無須每次改動 UI 都重新打包 APK。
2. **Google TV 外殼（`android-tv-shell`）** 以極簡 Kotlin App 包裝全螢幕 WebView，並透過 `JavascriptInterface` 橋接至 **AndroidX Media3 ExoPlayer** 原生全螢幕播放器。

## 影響與取捨
- **優點**：100% 消除片尾推薦、Autoplay 與廣告干擾；遙控器播放控制流暢；UI 可熱更新。
- **缺點**：需維護一個輕量 Android TV 外殼 APK（Sideload 安裝，不經 Google Play）；串流解析層需隨 YouTube 變更偶爾更新。
