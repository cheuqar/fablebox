# FableBox — Backend & MCP Server v2

Local FastAPI backend powering FableBox (`/tv` kids view, `/admin` parent control center, Android 15+ / Google TV shell), scheduled YouTube rule-based curation, ad-free `yt-dlp` stream resolution, Screen-Time Guard & Bedtime Lock, and an **MCP Server v2** (17 tools + `curation://policy` resource) for AI-assisted curation via Claude, Gemini, or Cursor.

## 1. Install & Run Locally

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env

# Optional: seed 14 verified 4-6yo episodes + 3 blacklist test cases
python scripts/seed_ai_curation_demo.py

# Run all 12 automated tests
pytest -v tests/
```

Start the FastAPI server (listens on `http://0.0.0.0:8000` for LAN devices):

```bash
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

Open `http://localhost:8000/docs` to explore the interactive OpenAPI documentation.

## 2. Connect the MCP Server v2 (Claude Desktop / Gemini CLI)

Add the following configuration to your AI assistant's MCP settings file (replace `/path/to/fablebox` with your local path):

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

To run over Streamable HTTP transport instead of `stdio`:

```bash
python -m app.mcp_server --http
```
