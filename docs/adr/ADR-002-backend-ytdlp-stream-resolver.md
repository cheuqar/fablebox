# ADR-002: 將 `yt-dlp` 串流解析放於後端而非 Android APK

- **狀態**：已採納（Accepted）
- **日期**：2026-12-10

## 背景
Media3 ExoPlayer 本身只能播放純影音串流網址（MP4 / HLS / DASH），不能直接播放 `youtube.com/watch?v=...` 網頁連結。解析 YouTube 串流通常有兩種做法：將 `NewPipeExtractor` 編譯進 Android APK，或在後端使用 `yt-dlp`。

## 決策
將串流解析邏輯放在 Mac 本地執行的 Python 後端（`app/services/stream_resolver.py`），透過 `GET /api/tv/videos/{youtube_id}/stream` 提供解析結果，並加上記憶體快取（預設 TTL 1 小時）。同時在該端點強制檢查影片狀態必須為 `approved`，未經批准回傳 HTTP 403。

## 影響與取捨
- **優點**：當 YouTube 更新防爬蟲或簽章算法導致播片失敗時，家長只需在 Mac 執行 `pip install -U yt-dlp` 即可修復，完全不必重新編譯與 Sideload Android APK。
- **缺點**：電視端播放影片時必須能連線至區域網絡內的 Mac 後端。
