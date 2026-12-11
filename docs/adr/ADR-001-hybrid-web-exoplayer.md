# ADR-001: Hybrid Web UI + Native ExoPlayer Architecture

- **Status**: Accepted
- **Date**: 2026-12-10 (Updated 2026-12-11 for Android 15+)

## Context
Building a kid-safe YouTube app for Google TV and Android devices requires balancing fast UI iteration with an ad-free, recommendation-free playback experience. Embedding YouTube IFrame inside a WebView struggles with YouTube Premium sign-in, and YouTube's `rel=0` behavior still shows same-channel recommendations when paused or finished unless aggressively masked.

## Decision
Adopt a **hybrid architecture**:
1. **Browse & Admin UI (`/tv` and `/admin`)**: Built with Next.js so layout, categories, and parent tools can be updated immediately on the host server without rebuilding or re-sideloading an APK.
2. **Native Android Shell (`android-tv-shell`)**: Minimal Kotlin shell targeting Android 15+ (API 35) and Google TV, wrapping a full-screen WebView and bridging playback via `JavascriptInterface` to a native **AndroidX Media3 ExoPlayer** activity (`PlayerActivity`).

## Consequences
- **Pros**: Eliminates end-screen recommendation walls, autoplay, and ads; delivers responsive hardware/D-pad playback and predictive back support across phones, tablets, and TVs; enables instant web UI updates.
- **Cons**: Requires sideloading or installing the lightweight APK outside Google Play; stream extraction depends on keeping `yt-dlp` updated on the backend.
