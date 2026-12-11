import sys
from pathlib import Path
from typing import Any, Optional

try:
    from mcp.server.mcpserver import MCPServer as _MCPServer
except ImportError:  # Fallback for mcp 1.x
    from mcp.server.fastmcp import FastMCP as _MCPServer  # type: ignore

from sqlmodel import Session, select

from app.config import settings
from app.database import engine, init_db
from app.models import BlockedChannel, CuratorRule, RuleType, Video, VideoStatus
from app.services import curator_job, stream_resolver, video_service

init_db()
mcp = _MCPServer("Kids TV Curator")


@mcp.resource("curation://policy")
def get_curation_policy() -> str:
    """讀取《4–6 歲兒童內容策展與審查守則》（docs/CURATION_POLICY.md），供 AI 搜片及審核參考。"""
    candidates = []
    if settings.curation_policy_path:
        candidates.append(Path(settings.curation_policy_path))
    candidates.append(Path(__file__).resolve().parents[2] / "docs" / "CURATION_POLICY.md")
    for p in candidates:
        if p.exists():
            return p.read_text(encoding="utf-8")
    return "Curation policy file not found. Prioritize official kids educational channels; strictly ban toy unboxing, AI slop, and age-inappropriate content."


@mcp.tool()
def list_categories(include_inactive: bool = False) -> list[dict[str, Any]]:
    """列出所有電視分類及每個分類下的已批准 / 待審核影片數量。"""
    with Session(engine) as session:
        return video_service.list_categories(session, include_inactive=include_inactive)


@mcp.tool()
def upsert_category(
    name: str,
    icon_emoji: str = "📺",
    sort_order: int = 0,
    is_active: bool = True,
    category_id: Optional[int] = None,
) -> dict[str, Any]:
    """新增一個電視分類，或更新現有分類的名稱、Emoji 及排序。"""
    with Session(engine) as session:
        cat = video_service.upsert_category(
            session,
            name=name,
            icon_emoji=icon_emoji,
            sort_order=sort_order,
            is_active=is_active,
            category_id=category_id,
        )
        return cat.model_dump()


@mcp.tool()
def merge_categories(source_category_ids: list[int], target_category_id: int) -> dict[str, Any]:
    """將多個舊分類的影片與抓片規則安全轉移至目標分類，並刪除舊分類。"""
    with Session(engine) as session:
        return video_service.merge_categories(session, source_category_ids, target_category_id)


@mcp.tool()
def list_videos(
    status: Optional[str] = None,
    category_id: Optional[int] = None,
    limit: int = 50,
) -> list[dict[str, Any]]:
    """查詢影片庫。status 可填 'pending'、'approved' 或 'banned'。"""
    with Session(engine) as session:
        st = VideoStatus(status) if status else None
        videos = video_service.list_videos(session, status=st, category_id=category_id, limit=limit)
        return [v.model_dump() for v in videos]


@mcp.tool()
def add_curated_videos(videos: list[dict[str, Any]]) -> dict[str, Any]:
    """批量加入 AI 精選的 YouTube 影片。每項需含 youtube_id, title，可選 channel_id, channel_name, duration_sec, category_id, status ('pending'|'approved'), is_favorite, curation_note。後端會自動攔截黑名單影片及頻道。"""
    with Session(engine) as session:
        return video_service.add_curated_videos(session, videos)


@mcp.tool()
def update_videos(updates: list[dict[str, Any]]) -> dict[str, Any]:
    """批量更新影片狀態 (approved/banned)、標題、分類、is_favorite 或 curation_note。每項需含 youtube_id。"""
    with Session(engine) as session:
        return video_service.update_videos(session, updates)


@mcp.tool()
def ban_channel(channel_id: str, channel_name: str = "", reason: str = "") -> dict[str, Any]:
    """將整個 YouTube 頻道加入永久黑名單，並下架該頻道所有現存影片。"""
    with Session(engine) as session:
        return video_service.ban_channel(session, channel_id=channel_id, channel_name=channel_name, reason=reason)


@mcp.tool()
def list_blocked_channels() -> list[dict[str, Any]]:
    """列出所有已被永久封鎖的 YouTube 頻道。"""
    with Session(engine) as session:
        return [c.model_dump() for c in video_service.list_blocked_channels(session)]


@mcp.tool()
def unban_channel(channel_id: str) -> dict[str, Any]:
    """從永久黑名單移除指定頻道（不會自動恢復曾被封鎖的舊影片）。"""
    with Session(engine) as session:
        return video_service.unban_channel(session, channel_id)


@mcp.tool()
def search_youtube(
    query: str,
    max_results: int = 10,
    min_duration_sec: int = 90,
    exclude_keywords: str = "unboxing,reaction,toy review,shorts",
) -> dict[str, Any]:
    """即時搜尋 YouTube 候選影片，並自動過濾 Shorts、直播、排除關鍵字，以及庫內已封鎖的影片或黑名單頻道。"""
    raw_candidates = stream_resolver.search_youtube_candidates(
        query=query,
        max_results=max_results,
        min_duration_sec=min_duration_sec,
        exclude_keywords=exclude_keywords,
    )
    with Session(engine) as session:
        blocked_channels = set(session.exec(select(BlockedChannel.channel_id)).all())
        banned_videos = set(
            session.exec(
                select(Video.youtube_id).where(Video.status == VideoStatus.BANNED)
            ).all()
        )
        existing_videos = {
            v.youtube_id: v.status.value
            for v in session.exec(select(Video)).all()
        }

    filtered = []
    skipped_blocked = 0
    for c in raw_candidates:
        if c["channel_id"] in blocked_channels or c["youtube_id"] in banned_videos:
            skipped_blocked += 1
            continue
        c["already_in_library"] = c["youtube_id"] in existing_videos
        c["existing_status"] = existing_videos.get(c["youtube_id"])
        filtered.append(c)

    return {
        "query": query,
        "count": len(filtered),
        "skipped_blocked": skipped_blocked,
        "candidates": filtered,
    }


@mcp.tool()
def inspect_youtube_url(url_or_id: str) -> dict[str, Any]:
    """讀取單條 YouTube 網址或影片 ID 的完整 Metadata（標題、頻道、片長、是否為 Short 及黑名單狀態）。"""
    meta = stream_resolver.inspect_youtube_url(url_or_id)
    with Session(engine) as session:
        existing = session.get(Video, meta["youtube_id"])
        blocked = session.get(BlockedChannel, meta["channel_id"])
        meta["already_exists"] = existing is not None
        meta["existing_status"] = existing.status.value if existing else None
        meta["channel_is_blocked"] = blocked is not None
    return meta


@mcp.tool()
def list_curator_rules() -> list[dict[str, Any]]:
    """查看所有定時自動抓片指令。"""
    with Session(engine) as session:
        return [r.model_dump() for r in session.exec(select(CuratorRule)).all()]


@mcp.tool()
def add_curator_rule(
    rule_type: str,
    target_value: str,
    category_id: Optional[int] = None,
    min_duration_sec: int = 90,
    exclude_keywords: str = "unboxing,reaction,toy review,shorts",
) -> dict[str, Any]:
    """新增定時抓片指令。rule_type 為 'channel'（例如 @BlueyOfficialChannel）或 'search_query'。"""
    with Session(engine) as session:
        rule = CuratorRule(
            rule_type=RuleType(rule_type),
            target_value=target_value,
            category_id=category_id,
            min_duration_sec=min_duration_sec,
            exclude_keywords=exclude_keywords,
        )
        session.add(rule)
        session.commit()
        session.refresh(rule)
        return rule.model_dump()


@mcp.tool()
def run_curator_job_now(max_per_rule: int = 10) -> dict[str, Any]:
    """立即執行一次定時抓片任務，將符合條件的新片放入 pending 待審核。"""
    with Session(engine) as session:
        return curator_job.run_curator_job(session, max_per_rule=max_per_rule)


@mcp.tool()
def get_watch_stats(days: int = 7) -> dict[str, Any]:
    """取得最近數天的兒童觀看統計（每日分鐘數、集數、最常看影片與螢幕時間配額）。"""
    with Session(engine) as session:
        return video_service.get_watch_stats(session, days=days)


@mcp.tool()
def get_family_settings() -> dict[str, Any]:
    """讀取家庭護眼設定（小朋友暱稱、每日時長上限、睡眠時間鎖定）及今日剩餘配額。"""
    with Session(engine) as session:
        fs = video_service.get_family_settings(session)
        return {
            "settings": fs.model_dump(),
            "screen_time": video_service.get_screen_time_status(session),
        }


@mcp.tool()
def update_family_settings(
    kid_name: Optional[str] = None,
    daily_limit_minutes: Optional[int] = None,
    max_episodes_per_day: Optional[int] = None,
    bedtime_enabled: Optional[bool] = None,
    bedtime_start: Optional[str] = None,
    bedtime_end: Optional[str] = None,
) -> dict[str, Any]:
    """更新家庭護眼設定（每日觀看分鐘數上限、每日最多集數或睡眠時間鎖定）。"""
    with Session(engine) as session:
        updates = {
            "kid_name": kid_name,
            "daily_limit_minutes": daily_limit_minutes,
            "max_episodes_per_day": max_episodes_per_day,
            "bedtime_enabled": bedtime_enabled,
            "bedtime_start": bedtime_start,
            "bedtime_end": bedtime_end,
        }
        fs = video_service.update_family_settings(session, updates)
        return {
            "settings": fs.model_dump(),
            "screen_time": video_service.get_screen_time_status(session),
        }


if __name__ == "__main__":
    transport = "streamable-http" if "--http" in sys.argv else "stdio"
    mcp.run(transport=transport)
