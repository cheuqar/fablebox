# Kids TV Curator — Backend & MCP Server

Mac 本地後端，整合 FastAPI（供 Google TV App 及家長網頁使用）、定時 YouTube 抓片任務、`yt-dlp` 無廣告串流解析，以及 **MCP Server**（供 Gemini / Claude 等 AI App 直接策展及整理分類）。

## 1. 在 Mac 安裝與啟動

```bash
cd kids-tv-backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```

啟動 FastAPI 伺服器（預設跑喺 `http://0.0.0.0:8000`）：

```bash
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

打開 `http://localhost:8000/docs` 即可見到完整互動式 API 文件。

## 2. 連接 MCP Server（Claude Desktop / Gemini CLI）

在你的 AI App MCP 設定檔加入以下設定（請將 `/path/to/kids-tv-backend` 換成實際路徑）：

```json
{
  "mcpServers": {
    "kids-tv-curator": {
      "command": "/path/to/kids-tv-backend/.venv/bin/python",
      "args": ["-m", "app.mcp_server"],
      "cwd": "/path/to/kids-tv-backend"
    }
  }
}
```

如果要用 HTTP 模式遠端連線：

```bash
python -m app.mcp_server --http
```
