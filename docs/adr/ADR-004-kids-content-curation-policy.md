# ADR-004: Explicit 4–6 Year Old Curation Policy & Dual Blacklist Enforcement

- **Status**: Accepted
- **Date**: 2026-12-10

## Context
Plain keyword searches for *Bluey* or *Dinosaurs* on YouTube frequently return unofficial toy unboxing channels, AI-generated clickbait animations ("AI slop"), and age-inappropriate relationship parodies.

## Decision
1. Maintain `docs/CURATION_POLICY.md` (exposed via MCP as `curation://policy`) as the explicit AI search and review rubric, prioritizing official broadcasters (BBC CBeebies, official Bluey, SciShow Kids).
2. Any video violating red lines (toy commercials, AI slop, low-nutrition vlogs, age-inappropriate themes) is both marked `banned` and escalated via `ban_channel` to permanently block the source channel.
3. Maintain automated end-to-end tests (`backend/tests/test_ai_mcp_curation_scenario.py`) verifying that banned videos never appear in `/api/tv/home` and always return HTTP `403` on `/api/tv/videos/{id}/stream`.
