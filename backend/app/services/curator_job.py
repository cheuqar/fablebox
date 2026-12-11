from typing import Any, Optional
import yt_dlp
from sqlmodel import Session, select
from app.models import CuratorRule, RuleType, VideoStatus, utc_now
from app.services.stream_resolver import get_effective_cookies_browser
from app.services.video_service import add_curated_videos


def _matches_excluded(title: str, exclude_csv: str) -> bool:
    if not exclude_csv:
        return False
    lower_title = title.lower()
    keywords = [kw.strip().lower() for kw in exclude_csv.split(",") if kw.strip()]
    return any(kw in lower_title for kw in keywords)


def run_curator_job(
    session: Session,
    max_per_rule: int = 10,
    rule_id: Optional[int] = None,
) -> dict[str, Any]:
    stmt = select(CuratorRule)
    if rule_id is not None:
        stmt = stmt.where(CuratorRule.id == rule_id)
    else:
        stmt = stmt.where(CuratorRule.is_enabled == True)  # noqa: E712

    rules = session.exec(stmt).all()
    total_added = 0
    rule_reports: list[dict[str, Any]] = []

    ydl_opts: dict[str, Any] = {
        "quiet": True,
        "no_warnings": True,
        "extract_flat": True,
        "playlistend": max_per_rule,
    }
    browser = get_effective_cookies_browser()
    if browser:
        ydl_opts["cookiesfrombrowser"] = (browser,)

    with yt_dlp.YoutubeDL(ydl_opts) as ydl:
        for rule in rules:
            target = rule.target_value.strip()
            if rule.rule_type == RuleType.CHANNEL:
                query_url = (
                    target if target.startswith("http") else f"https://www.youtube.com/{target}/videos"
                )
            else:
                query_url = f"ytsearch{max_per_rule}:{target}"

            try:
                info = ydl.extract_info(query_url, download=False)
                entries = info.get("entries") or []
            except Exception as exc:
                rule_reports.append({"rule_id": rule.id, "target": target, "error": str(exc)})
                continue

            candidates: list[dict[str, Any]] = []
            for entry in entries:
                yt_id = entry.get("id")
                title = entry.get("title") or ""
                duration = int(entry.get("duration") or 0)
                entry_url = entry.get("url") or entry.get("webpage_url") or ""

                if not yt_id or not title:
                    continue
                if "/shorts/" in entry_url or entry.get("ie_key") == "YoutubeShorts":
                    continue
                if entry.get("is_live") or entry.get("live_status") == "is_live":
                    continue
                if duration and duration < rule.min_duration_sec:
                    continue
                if rule.max_duration_sec and duration > rule.max_duration_sec:
                    continue
                if _matches_excluded(title, rule.exclude_keywords):
                    continue

                candidates.append(
                    {
                        "youtube_id": yt_id,
                        "title": title,
                        "channel_id": entry.get("channel_id") or entry.get("uploader_id") or "unknown",
                        "channel_name": entry.get("channel") or entry.get("uploader") or "",
                        "duration_sec": duration,
                        "category_id": rule.category_id,
                        "status": VideoStatus.PENDING.value,
                        "curation_note": f"由規則 #{rule.id} ({target}) 自動抓取",
                        "source_rule_id": rule.id,
                    }
                )

            res = add_curated_videos(session, candidates)
            rule.last_run_at = utc_now()
            total_added += res["added_count"]
            rule_reports.append({"rule_id": rule.id, "target": target, **res})

    session.commit()
    return {
        "rules_processed": len(rules),
        "total_added_pending": total_added,
        "details": rule_reports,
    }
