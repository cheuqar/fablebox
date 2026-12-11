import re
import threading
import time
from typing import Any, Optional
from urllib.parse import parse_qs, urlparse

import yt_dlp
from sqlmodel import Session

from app.config import settings
from app.database import engine
from app.models import FamilySettings

# Thread-safe stream cache: {(youtube_id, mode): (expires_at, payload)}
_STREAM_CACHE: dict[tuple[str, str], tuple[float, dict[str, Any]]] = {}
_CACHE_LOCK = threading.Lock()

_YT_ID_RE = re.compile(r"^[A-Za-z0-9_-]{11}$")


def clear_stream_cache(youtube_id: Optional[str] = None) -> None:
    with _CACHE_LOCK:
        if youtube_id is None:
            _STREAM_CACHE.clear()
        else:
            keys = [k for k in _STREAM_CACHE if k[0] == youtube_id]
            for k in keys:
                _STREAM_CACHE.pop(k, None)


def get_effective_cookies_browser() -> str:
    try:
        with Session(engine) as session:
            fs = session.get(FamilySettings, 1)
            if fs and fs.cookies_from_browser.strip():
                return fs.cookies_from_browser.strip()
    except Exception:
        pass
    return settings.cookies_from_browser.strip()


def _parse_url_expiry(stream_url: str, now: float) -> float:
    """Clamp cache TTL to YouTube's signed URL `expire` query parameter minus 120s safety margin."""
    default_expiry = now + settings.stream_cache_ttl_seconds
    try:
        parsed = urlparse(stream_url)
        expire_vals = parse_qs(parsed.query).get("expire")
        if expire_vals:
            expire_ts = float(expire_vals[0])
            safe_ttl = max(60.0, expire_ts - now - 120.0)
            return min(default_expiry, now + safe_ttl)
    except Exception:
        pass
    return default_expiry


def _apply_cookie_opts(ydl_opts: dict[str, Any]) -> dict[str, Any]:
    browser = get_effective_cookies_browser()
    if browser:
        ydl_opts["cookiesfrombrowser"] = (browser,)
    return ydl_opts


def _extract_stream_payload(youtube_id: str, mode: str) -> dict[str, Any]:
    now = time.time()
    cache_key = (youtube_id, mode)
    with _CACHE_LOCK:
        cached = _STREAM_CACHE.get(cache_key)
        if cached and cached[0] > now:
            return cached[1]

    url = f"https://www.youtube.com/watch?v={youtube_id}"
    if mode == "hd":
        fmt = "bestvideo[height<=1080][ext=mp4][vcodec^=avc1]+bestaudio[ext=m4a]/best[ext=mp4][acodec!=none]/best"
    else:
        fmt = "best[ext=mp4][vcodec^=avc1][acodec!=none]/best[ext=mp4][acodec!=none]/best[acodec!=none]/best"

    ydl_opts = _apply_cookie_opts(
        {
            "quiet": True,
            "no_warnings": True,
            "skip_download": True,
            "format": fmt,
        }
    )

    with yt_dlp.YoutubeDL(ydl_opts) as ydl:
        info = ydl.extract_info(url, download=False)

    stream_url = info.get("url")
    audio_url: Optional[str] = None
    requested_formats = info.get("requested_formats") or []

    if mode == "hd" and len(requested_formats) >= 2:
        video_fmt = next(
            (f for f in requested_formats if f.get("vcodec") not in (None, "none")),
            requested_formats[0],
        )
        audio_fmt = next(
            (
                f
                for f in requested_formats
                if f.get("acodec") not in (None, "none") and f.get("vcodec") in (None, "none")
            ),
            None,
        )
        stream_url = video_fmt.get("url") or stream_url
        audio_url = audio_fmt.get("url") if audio_fmt else None
    elif not stream_url and requested_formats:
        stream_url = requested_formats[0].get("url")

    if not stream_url:
        raise ValueError(f"Could not resolve playable stream for {youtube_id}")

    expires_at = _parse_url_expiry(stream_url, now)
    ext = info.get("ext", "mp4")
    height = info.get("height")
    quality_label = f"{height}p" if height else ("hd" if mode == "hd" else "muxed")

    payload = {
        "youtube_id": youtube_id,
        "title": info.get("title", ""),
        "duration_sec": int(info.get("duration") or 0),
        "stream_url": stream_url,
        "audio_url": audio_url,
        "ext": ext,
        "quality": quality_label,
        "is_hls": ext == "m3u8" or ".m3u8" in stream_url,
        "expires_at": int(expires_at),
    }

    with _CACHE_LOCK:
        _STREAM_CACHE[cache_key] = (expires_at, payload)
    return payload


def resolve_youtube_stream(youtube_id: str) -> dict[str, Any]:
    """Resolve a single muxed MP4 stream (HTML5 <video> and fallback safe)."""
    return _extract_stream_payload(youtube_id, mode="muxed")


def resolve_youtube_stream_hd(youtube_id: str) -> dict[str, Any]:
    """Resolve up to 1080p stream with optional separate audio URL for Android TV ExoPlayer."""
    return _extract_stream_payload(youtube_id, mode="hd")


def extract_youtube_id(url_or_id: str) -> tuple[str, bool]:
    """Extract a YouTube video ID and flag whether the input is a YouTube Shorts URL."""
    raw = url_or_id.strip()
    if not raw:
        raise ValueError("Empty YouTube URL or ID")

    if _YT_ID_RE.match(raw):
        return raw, False

    parsed = urlparse(raw)
    host = parsed.netloc.lower()
    if host.startswith("www."):
        host = host[4:]
    if host == "m.youtube.com":
        host = "youtube.com"

    if host == "youtu.be":
        vid = parsed.path.strip("/").split("/")[0]
        if vid:
            return vid, False

    if "youtube.com" in host or "youtube-nocookie.com" in host:
        qs = parse_qs(parsed.query)
        if qs.get("v"):
            return qs["v"][0], False
        parts = [p for p in parsed.path.split("/") if p]
        if len(parts) >= 2 and parts[0] in ("shorts", "embed", "live", "v"):
            return parts[1], parts[0] == "shorts"

    raise ValueError(f"Unrecognized YouTube URL or ID: {url_or_id}")


def inspect_youtube_url(url_or_id: str) -> dict[str, Any]:
    """Fetch metadata for a single YouTube video URL/ID without downloading media."""
    yt_id, is_short_url = extract_youtube_id(url_or_id)
    watch_url = f"https://www.youtube.com/watch?v={yt_id}"
    ydl_opts = _apply_cookie_opts(
        {
            "quiet": True,
            "no_warnings": True,
            "skip_download": True,
        }
    )
    with yt_dlp.YoutubeDL(ydl_opts) as ydl:
        info = ydl.extract_info(watch_url, download=False)

    duration_sec = int(info.get("duration") or 0)
    webpage_url = info.get("webpage_url") or ""
    is_short = is_short_url or "/shorts/" in webpage_url or (0 < duration_sec < 61)
    return {
        "youtube_id": info.get("id") or yt_id,
        "title": info.get("title") or "",
        "channel_id": info.get("channel_id") or info.get("uploader_id") or "unknown",
        "channel_name": info.get("channel") or info.get("uploader") or "",
        "duration_sec": duration_sec,
        "thumbnail_url": info.get("thumbnail") or f"https://i.ytimg.com/vi/{yt_id}/hqdefault.jpg",
        "is_short": is_short,
        "description": (info.get("description") or "")[:400],
    }


def search_youtube_candidates(
    query: str,
    max_results: int = 10,
    min_duration_sec: int = 90,
    exclude_keywords: str = "unboxing,reaction,toy review,shorts",
) -> list[dict[str, Any]]:
    """Search YouTube via yt-dlp flat extraction, filtering out Shorts, live streams, and excluded keywords."""
    exclude_list = [kw.strip().lower() for kw in exclude_keywords.split(",") if kw.strip()]
    ydl_opts = _apply_cookie_opts(
        {
            "quiet": True,
            "no_warnings": True,
            "extract_flat": True,
            "skip_download": True,
        }
    )
    with yt_dlp.YoutubeDL(ydl_opts) as ydl:
        info = ydl.extract_info(f"ytsearch{max_results}:{query}", download=False)

    entries = info.get("entries") or []
    results: list[dict[str, Any]] = []
    for entry in entries:
        yt_id = entry.get("id")
        title = (entry.get("title") or "").strip()
        duration = int(entry.get("duration") or 0)
        entry_url = entry.get("url") or entry.get("webpage_url") or ""

        if not yt_id or not title:
            continue
        if "/shorts/" in entry_url or entry.get("ie_key") == "YoutubeShorts":
            continue
        if entry.get("is_live") or entry.get("live_status") == "is_live":
            continue
        if duration and duration < min_duration_sec:
            continue
        lower_title = title.lower()
        if any(kw in lower_title for kw in exclude_list):
            continue

        results.append(
            {
                "youtube_id": yt_id,
                "title": title,
                "channel_id": entry.get("channel_id") or entry.get("uploader_id") or "unknown",
                "channel_name": entry.get("channel") or entry.get("uploader") or "",
                "duration_sec": duration,
                "thumbnail_url": entry.get("thumbnail")
                or f"https://i.ytimg.com/vi/{yt_id}/hqdefault.jpg",
                "url": f"https://www.youtube.com/watch?v={yt_id}",
            }
        )
    return results
