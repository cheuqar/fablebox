# ADR-003: Built-In MCP Server for AI-Assisted Curation

- **Status**: Accepted
- **Date**: 2026-12-10 (Expanded to MCP v2 on 2026-12-11)

## Context
Keyword- and channel-based cron rules alone cannot evaluate video tone, pacing, or age appropriateness, leaving parents to manually sort messy categories and review noisy candidates.

## Decision
Implement a standard **Model Context Protocol (MCP) Server** (`backend/app/mcp_server.py`) sharing the same `video_service.py` business logic and SQLite database as FastAPI, supporting both `stdio` (Claude Desktop / Gemini CLI / Cursor) and `streamable-http` transports.

MCP v2 exposes the `curation://policy` resource and 17 tools covering live `search_youtube` (auto-filtering Shorts and blacklisted channels), `inspect_youtube_url`, category management (including atomic `merge_categories`), batch video curation with `curation_note` explanations, channel banning/unbanning, watch stats, and family screen-time settings.

## Consequences
- **Pros**: Blacklist enforcement lives inside `video_service.py`, so neither cron jobs, the parent web UI, nor AI MCP tools can bypass permanent bans; drastically reduces weekly parent curation effort.
- **Cons**: Must accommodate `mcp` Python SDK 2.x API changes (`MCPServer` vs `FastMCP`, documented in `docs/LEARNINGS.md`).
