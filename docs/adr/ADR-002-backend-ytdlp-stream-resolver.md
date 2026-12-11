# ADR-002: Backend `yt-dlp` Stream Resolution Instead of In-APK Extraction

- **Status**: Accepted
- **Date**: 2026-12-10

## Context
Media3 ExoPlayer plays direct media stream URLs (MP4 / HLS / DASH) rather than `youtube.com/watch?v=...` web pages. Resolving YouTube streams typically involves either bundling an extractor like `NewPipeExtractor` inside the Android APK or running `yt-dlp` on the backend.

## Decision
Place stream resolution on the local Python backend (`backend/app/services/stream_resolver.py`), exposed via `GET /api/tv/videos/{youtube_id}/stream` with thread-safe in-memory caching (clamped to YouTube's `expire=` parameter). The endpoint strictly enforces `VideoStatus.APPROVED` (returning HTTP `403` otherwise) and Screen-Time / Bedtime limits (returning HTTP `423` when locked).

## Consequences
- **Pros**: Whenever YouTube changes anti-bot checks or signature algorithms, parents only need `pip install -U yt-dlp` on the host machine—no APK rebuild or TV re-sideloading required.
- **Cons**: The TV/Android device must be able to reach the local backend over the home network during playback.
